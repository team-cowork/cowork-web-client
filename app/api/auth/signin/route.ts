import { type NextRequest, NextResponse } from 'next/server';

import { appUrl, authErrorUrl } from '@/shared/lib/app-url';
import {
  setLoginNextCookie,
  setLoginSessionCookie,
} from '@/shared/lib/cookies';
import { safeNextPath } from '@/shared/lib/next-path';
import { startLogin } from '@/shared/lib/token';

export async function GET(request: NextRequest) {
  const redirectUri = appUrl('/api/auth/callback', request).toString();
  const login = await startLogin(redirectUri);
  if (login.type === 'failure') {
    return NextResponse.redirect(authErrorUrl(request, login.reason));
  }

  const response = NextResponse.redirect(login.authorizationUrl);
  setLoginSessionCookie(response, login.session);
  const next = safeNextPath(request.nextUrl.searchParams.get('next'));
  if (next) setLoginNextCookie(response, next);
  return response;
}
