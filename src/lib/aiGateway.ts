export interface AiModelInfo {
  id: string;
  provider: 'gemini' | 'groq' | 'cloudflare' | 'openrouter';
  label: string;
  tier: 'free';
  configured: boolean;
}

export function getServerModelRegistry(): AiModelInfo[] {
  return [
    {
      id: 'gemini-2.5-flash',
      provider: 'gemini',
      label: 'Google Gemini 2.5 Flash (Free Tier)',
      tier: 'free',
      configured: Boolean(process.env.GEMINI_API_KEY),
    },
    {
      id: 'llama-3.3-70b-versatile',
      provider: 'groq',
      label: 'Groq Llama 3.3 70B (Free Tier)',
      tier: 'free',
      configured: Boolean(process.env.GROQ_API_KEY),
    },
    {
      id: 'cf-llama-3.1-8b',
      provider: 'cloudflare',
      label: 'Cloudflare Workers AI Llama 3.1 8B (Free Tier)',
      tier: 'free',
      configured: Boolean(
        process.env.CLOUDFLARE_AI_TOKEN && process.env.CLOUDFLARE_ACCOUNT_ID
      ),
    },
    {
      id: 'openrouter-free',
      provider: 'openrouter',
      label: 'OpenRouter Free Router',
      tier: 'free',
      configured: Boolean(process.env.OPENROUTER_API_KEY),
    },
  ];
}
