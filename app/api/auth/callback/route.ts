import { type NextRequest, NextResponse } from 'next/server';

import { type LoginFailureReason } from '@/shared/model/login-failure';
import { LOGIN_NEXT_COOKIE, LOGIN_SESSION_COOKIE } from '@/shared/model/token';
import { appUrl, authErrorUrl } from '@/shared/lib/app-url';
import { safeNextPath } from '@/shared/lib/next-path';
import { completeLogin } from '@/shared/lib/token';
import {
  clearLoginNextCookie,
  clearLoginSessionCookie,
  setLoginSessionCookie,
  setRefreshTokenCookie,
} from '@/shared/lib/cookies';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');
  const session = request.cookies.get(LOGIN_SESSION_COOKIE)?.value;

  const failure = (reason: LoginFailureReason | null = null) => {
    const response = NextResponse.redirect(authErrorUrl(request, reason));
    clearLoginSessionCookie(response);
    clearLoginNextCookie(response);
    return response;
  };

  if (!state || !session) return failure();

  if (error !== null) {
    const completion = await completeLogin({ state, error, session });
    return failure(completion.type === 'failure' ? completion.reason : null);
  }

  if (!code) return failure();

  const completion = await completeLogin({ state, code, session });
  if (completion.type === 'failure') return failure(completion.reason);

  if (completion.type === 'continue') {
    const response = NextResponse.redirect(completion.authorizationUrl);
    setLoginSessionCookie(response, completion.session);
    return response;
  }

  const next = safeNextPath(request.cookies.get(LOGIN_NEXT_COOKIE)?.value);
  const response = NextResponse.redirect(appUrl(next ?? '/', request));
  setRefreshTokenCookie(response, completion.tokens);
  clearLoginSessionCookie(response);
  clearLoginNextCookie(response);
  return response;
}
