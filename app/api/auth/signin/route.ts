import { type NextRequest, NextResponse } from 'next/server';

import { appUrl } from '@/shared/lib/app-url';
import { setLoginSessionCookie } from '@/shared/lib/cookies';
import { type LoginProvider, startLogin } from '@/shared/lib/token';

const PROVIDERS: Record<string, LoginProvider> = {
  github: 'GITHUB',
  datagsm: 'DATAGSM',
};

export async function GET(request: NextRequest) {
  const provider =
    PROVIDERS[request.nextUrl.searchParams.get('provider') ?? ''];
  if (!provider) {
    return NextResponse.redirect(appUrl('/auth/error', request));
  }

  const redirectUri = appUrl('/api/auth/callback', request).toString();
  const login = await startLogin(redirectUri, provider);
  if (!login) {
    return NextResponse.redirect(appUrl('/auth/error', request));
  }

  const response = NextResponse.redirect(login.authorizationUrl);
  setLoginSessionCookie(response, login.session);
  return response;
}
