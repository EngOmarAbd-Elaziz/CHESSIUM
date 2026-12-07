export const EMAIL_COLORS = {
  bgOuter: '#0B1626',
  bgCard: '#122033',
  bgSurfaceLight: '#FFFDF8',
  bgSurfaceMuted: '#FAF7F0',
  bgDarkBox: '#0D1726',
  gold: '#C59B43',
  goldLight: '#D4AF61',
  emerald: '#355E4B',
  crimson: '#B84A39',
  textLight: '#FAF7F0',
  textMutedLight: '#CBD3DC',
  textDark: '#1C221E',
  textMutedDark: '#5A635D',
  borderDark: '#1E2E44',
  borderLight: '#E2DCCF',
} as const;

export const EMAIL_FONTS = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", Cambria, serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
} as const;

export function escapeHtml(value: unknown): string {
  const str = typeof value === 'string' ? value : String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getAppOrigin(): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '');
  const trimmed = configured.trim().replace(/\/+$/, '');
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return 'http://localhost:3000';
}

export function resolveSafeAppUrl(pathOrUrl?: string): string {
  const origin = getAppOrigin();
  if (!pathOrUrl) return origin;
  const trimmed = pathOrUrl.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `${origin}${trimmed}`;
  }
  return origin;
}
