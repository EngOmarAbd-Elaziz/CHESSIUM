import { NextRequest, NextResponse } from 'next/server';
import { getServerModelRegistry } from '@/lib/aiGateway';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';

export async function GET() {
  const models = getServerModelRegistry();
  const available = models.filter((m) => m.configured);
  return NextResponse.json({
    available,
    allProvidersCount: models.length,
    configuredCount: available.length,
    requiredEnvVars: [
      'GEMINI_API_KEY',
      'GROQ_API_KEY',
      'CLOUDFLARE_AI_TOKEN + CLOUDFLARE_ACCOUNT_ID',
      'OPENROUTER_API_KEY',
    ],
  });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: 'Sign in required.', code: 'UNAUTHENTICATED' }, { status: 401 });
  try {
    const body = (await req.json()) as {
      modelId?: string;
      mode?: string;
      fen?: string;
      messages?: { role: 'user' | 'assistant'; content: string }[];
    };

    const models = getServerModelRegistry().filter((m) => m.configured);
    if (models.length === 0) {
      return NextResponse.json(
        {
          error:
            'No external AI provider API keys are configured on the server. Add GEMINI_API_KEY or GROQ_API_KEY in .env.local to enable live Personal AI responses.',
          code: 'NO_PROVIDER_CONFIGURED',
        },
        { status: 503 }
      );
    }

    const chosen =
      models.find((m) => m.id === body.modelId) ?? models[0];
    const history = Array.isArray(body.messages) ? body.messages : [];
    const systemPrompt = `You are CHESSIUM Personal Chess AI in ${body.mode ?? 'chat'} mode. Be accurate, educational, and grounded in chess rules.${
      body.fen ? ` Current board FEN: ${body.fen}` : ''
    }`;

    if (chosen.provider === 'gemini' && process.env.GEMINI_API_KEY) {
      const contents = history.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          process.env.GEMINI_API_KEY
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
          }),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        return NextResponse.json(
          {
            error: `Gemini provider returned ${res.status}. ${errText.slice(0, 180)}`,
            code: res.status === 429 ? 'RATE_LIMITED' : 'PROVIDER_ERROR',
          },
          { status: res.status === 429 ? 429 : 502 }
        );
      }

      const data = await res.json();
      const reply =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ??
        'No response text returned.';
      return NextResponse.json({ reply, modelId: chosen.id });
    }

    if (chosen.provider === 'groq' && process.env.GROQ_API_KEY) {
      const res = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [{ role: 'system', content: systemPrompt }, ...history],
          }),
        }
      );

      if (!res.ok) {
        return NextResponse.json(
          {
            error: `Groq provider returned ${res.status}.`,
            code: res.status === 429 ? 'RATE_LIMITED' : 'PROVIDER_ERROR',
          },
          { status: res.status === 429 ? 429 : 502 }
        );
      }

      const data = await res.json();
      const reply =
        data?.choices?.[0]?.message?.content ?? 'No response text returned.';
      return NextResponse.json({ reply, modelId: chosen.id });
    }

    return NextResponse.json(
      {
        error: `Provider ${chosen.provider} is not yet wired for live HTTP execution.`,
        code: 'PROVIDER_UNIMPLEMENTED',
      },
      { status: 501 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Invalid request to AI Gateway.', code: 'BAD_REQUEST' },
      { status: 400 }
    );
  }
}
