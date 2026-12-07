import { NextRequest, NextResponse } from 'next/server';
import {
  getEmbeddingModelConfig,
  getServerModelRegistry,
  type AiModelInfo,
} from '@/lib/aiGateway';
import { getAuthenticatedSupabase } from '@/lib/supabase/require-user';

async function callCloudflareModel(
  model: AiModelInfo,
  systemPrompt: string,
  history: { role: 'user' | 'assistant'; content: string }[]
): Promise<{ ok: true; reply: string } | { ok: false; status: number; error: string }> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_AI_TOKEN;
  if (!accountId || !token) {
    return { ok: false, status: 503, error: 'Cloudflare Workers AI is not configured.' };
  }

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
      accountId
    )}/ai/run/${model.apiModel}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'system', content: systemPrompt }, ...history],
      }),
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      status: res.status === 429 ? 429 : 502,
      error: `Cloudflare Workers AI returned ${res.status}.`,
    };
  }

  const data = await res.json();
  const reply =
    data?.result?.response ??
    data?.result?.choices?.[0]?.message?.content ??
    'No response text returned.';
  return { ok: true, reply: String(reply) };
}

async function callGeminiModel(
  model: AiModelInfo,
  systemPrompt: string,
  history: { role: 'user' | 'assistant'; content: string }[]
): Promise<{ ok: true; reply: string } | { ok: false; status: number; error: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { ok: false, status: 503, error: 'Gemini API is not configured.' };
  }

  const contents = history.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model.apiModel
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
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
    return {
      ok: false,
      status: res.status === 429 ? 429 : 502,
      error: `Gemini provider returned ${res.status}.`,
    };
  }

  const data = await res.json();
  const reply =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ??
    'No response text returned.';
  return { ok: true, reply: String(reply) };
}

export async function GET() {
  const models = getServerModelRegistry();
  const available = models.filter((m) => m.configured);
  const embedding = getEmbeddingModelConfig();
  return NextResponse.json({
    available,
    embedding,
    allProvidersCount: models.length,
    configuredCount: available.length,
    requiredEnvVars: [
      'CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_AI_TOKEN',
      'GEMINI_API_KEY',
    ],
  });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) {
    return NextResponse.json(
      { error: 'Sign in required.', code: 'UNAUTHENTICATED' },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      modelId?: string;
      mode?: string;
      fen?: string;
      messages?: { role: 'user' | 'assistant'; content: string }[];
    };

    const configuredModels = getServerModelRegistry().filter((m) => m.configured);
    if (configuredModels.length === 0) {
      return NextResponse.json(
        {
          error:
            'No external AI provider API keys are configured on the server. Add CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_AI_TOKEN or GEMINI_API_KEY in .env.local to enable live Personal AI responses.',
          code: 'NO_PROVIDER_CONFIGURED',
        },
        { status: 503 }
      );
    }

    const primary =
      configuredModels.find((m) => m.id === body.modelId) ?? configuredModels[0];
    const history = Array.isArray(body.messages) ? body.messages : [];
    const systemPrompt = `You are CHESSIUM Personal Chess AI in ${body.mode ?? 'chat'} mode. Be accurate, educational, and grounded in chess rules. Never fabricate centipawn engine evaluations; only explain verified analysis results when provided.${
      body.fen ? ` Current board FEN: ${body.fen}` : ''
    }`;

    const candidates: AiModelInfo[] = [
      primary,
      ...configuredModels.filter((m) => m.id !== primary.id),
    ];

    let lastFailure: { status: number; error: string } = {
      status: 502,
      error: 'Unable to reach configured AI providers.',
    };

    for (const candidate of candidates) {
      const outcome =
        candidate.provider === 'cloudflare'
          ? await callCloudflareModel(candidate, systemPrompt, history)
          : await callGeminiModel(candidate, systemPrompt, history);

      if (outcome.ok) {
        return NextResponse.json({ reply: outcome.reply, modelId: candidate.id });
      }
      lastFailure = { status: outcome.status, error: outcome.error };
    }

    return NextResponse.json(
      {
        error: lastFailure.error,
        code: lastFailure.status === 429 ? 'RATE_LIMITED' : 'PROVIDER_ERROR',
      },
      { status: lastFailure.status }
    );
  } catch {
    return NextResponse.json(
      { error: 'Invalid request to AI Gateway.', code: 'BAD_REQUEST' },
      { status: 400 }
    );
  }
}
