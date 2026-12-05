const DEFAULT_AUTH_REDIRECT = '/';

export function safeAuthRedirect(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return DEFAULT_AUTH_REDIRECT;
  }
  try {
    const parsed = new URL(value, 'https://chessium.invalid');
    if (parsed.origin !== 'https://chessium.invalid') return DEFAULT_AUTH_REDIRECT;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return DEFAULT_AUTH_REDIRECT;
  }
}
