import { type NextRequest } from 'next/server';

import { type LoginFailureReason } from '@/shared/model/login-failure';

export function appUrl(path: string, request: NextRequest) {
  return new URL(path, process.env.APP_ORIGIN ?? request.url);
}

export function authErrorUrl(
  request: NextRequest,
  reason: LoginFailureReason | null,
) {
  const url = appUrl('/auth/error', request);
  if (reason) url.searchParams.set('reason', reason);

  return url;
}
