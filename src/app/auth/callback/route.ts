import { NextRequest, NextResponse } from 'next/server';
import { safeAuthRedirect } from '@/lib/auth/redirect';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const destination = safeAuthRedirect(request.nextUrl.searchParams.get('next'));
  const providerError = request.nextUrl.searchParams.get('error');
  if (providerError) {
    const login = new URL('/login', request.url);
    login.searchParams.set('authError', 'callback');
    return NextResponse.redirect(login);
  }
  if (code) {
    const supabase = await getSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const login = new URL('/login', request.url);
      login.searchParams.set('authError', 'callback');
      return NextResponse.redirect(login);
    }
  } else {
    const login = new URL('/login', request.url);
    login.searchParams.set('authError', 'callback');
    return NextResponse.redirect(login);
  }
  return NextResponse.redirect(new URL(destination, request.url));
}
