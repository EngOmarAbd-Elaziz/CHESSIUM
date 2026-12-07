export type AiProviderId = 'cloudflare' | 'gemini';

export interface AiModelInfo {
  id: string;
  apiModel: string;
  provider: AiProviderId;
  label: string;
  tier: 'free';
  configured: boolean;
}

export interface EmbeddingModelConfig {
  id: '@cf/google/embeddinggemma-2';
  provider: 'cloudflare';
  dimensions: 768;
  configured: boolean;
}

export function getEmbeddingModelConfig(): EmbeddingModelConfig {
  return {
    id: '@cf/google/embeddinggemma-2',
    provider: 'cloudflare',
    dimensions: 768,
    configured: Boolean(
      process.env.CLOUDFLARE_AI_TOKEN && process.env.CLOUDFLARE_ACCOUNT_ID
    ),
  };
}

export function getServerModelRegistry(): AiModelInfo[] {
  const cfConfigured = Boolean(
    process.env.CLOUDFLARE_AI_TOKEN && process.env.CLOUDFLARE_ACCOUNT_ID
  );
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);

  return [
    // Primary provider: Cloudflare Workers AI (exact 5 approved chat models)
    {
      id: '@cf/openai/gpt-oss-20b',
      apiModel: '@cf/openai/gpt-oss-20b',
      provider: 'cloudflare',
      label: 'Cloudflare Workers AI · GPT-OSS 20B',
      tier: 'free',
      configured: cfConfigured,
    },
    {
      id: '@cf/zai-org/glm-4.7-flash',
      apiModel: '@cf/zai-org/glm-4.7-flash',
      provider: 'cloudflare',
      label: 'Cloudflare Workers AI · GLM-4.7 Flash',
      tier: 'free',
      configured: cfConfigured,
    },
    {
      id: '@cf/ibm-granite/granite-4.0-h-micro',
      apiModel: '@cf/ibm-granite/granite-4.0-h-micro',
      provider: 'cloudflare',
      label: 'Cloudflare Workers AI · Granite 4.0 H Micro',
      tier: 'free',
      configured: cfConfigured,
    },
    {
      id: '@cf/meta/llama-4-scout-17b-16e-instruct',
      apiModel: '@cf/meta/llama-4-scout-17b-16e-instruct',
      provider: 'cloudflare',
      label: 'Cloudflare Workers AI · Llama 4 Scout 17B',
      tier: 'free',
      configured: cfConfigured,
    },
    {
      id: '@cf/mistralai/mistral-small-3.1-24b-instruct',
      apiModel: '@cf/mistralai/mistral-small-3.1-24b-instruct',
      provider: 'cloudflare',
      label: 'Cloudflare Workers AI · Mistral Small 3.1 24B',
      tier: 'free',
      configured: cfConfigured,
    },
    // Secondary / Approved Gemini integration
    {
      id: 'gemini-3.5-flash-lite',
      apiModel: 'gemini-3.5-flash-lite',
      provider: 'gemini',
      label: 'Google Gemini 3.5 Flash Lite',
      tier: 'free',
      configured: geminiConfigured,
    },
  ];
}
