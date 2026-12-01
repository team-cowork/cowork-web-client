import { isAxiosError } from 'axios';

import { serverInstance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';
import { type LoginFailureReason } from '@/shared/model/login-failure';
import { type TokenPairResponse } from '@/shared/model/token';

// 서버는 로그인 시도마다 state로 이름을 정한 쿠키(`__Host-cowork_oauth_{state 해시}`)를 내려 준다.
// 콜백 때 같은 이름으로 돌려보내야 하므로 이름과 값을 `name=value` 그대로 보관한다.
const SERVER_LOGIN_SESSION_COOKIE_PREFIX = '__Host-cowork_oauth_';

export type LoginFailure = {
  type: 'failure';
  reason: LoginFailureReason | null;
};

export type LoginStart =
  { type: 'started'; authorizationUrl: string; session: string } | LoginFailure;

export type LoginCompletion =
  | { type: 'tokens'; tokens: TokenPairResponse }
  | { type: 'continue'; authorizationUrl: string; session: string }
  | LoginFailure;

// 서버 `loginError`가 상태 코드로 나눠 주는 실패 중 사용자가 할 일이 다른 것만 이유로 남긴다.
function failureOf(error?: unknown): LoginFailure {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  if (status === 409) return { type: 'failure', reason: 'conflict' };
  if (status === 429) return { type: 'failure', reason: 'rate-limited' };
  if (status === 503) return { type: 'failure', reason: 'unavailable' };

  return { type: 'failure', reason: null };
}

// 서버는 콜백에서 쓴 시도의 쿠키를 지우는 값(`Max-Age=0`, 빈 값)을 먼저 내리고, 이어갈 시도의 쿠키를 그 뒤에 내린다.
// 그래서 지우는 쿠키는 건너뛰고 값이 있는 첫 쿠키를 고른다.
function getLoginSession(setCookies: string[] | undefined): string | null {
  for (const entry of setCookies ?? []) {
    const cookie = entry.split(';')[0].trim();
    if (!cookie.startsWith(SERVER_LOGIN_SESSION_COOKIE_PREFIX)) continue;
    if (/;\s*max-age=0\s*(;|$)/i.test(entry)) continue;

    const separator = cookie.indexOf('=');
    if (separator <= SERVER_LOGIN_SESSION_COOKIE_PREFIX.length) continue;
    if (separator === cookie.length - 1) continue;

    return cookie;
  }

  return null;
}

export async function startLogin(redirectUri: string): Promise<LoginStart> {
  try {
    const response = await serverInstance.post<
      ApiResponse<{ authorization_url: string }>
    >('/authorization/auth/authorize', {
      redirect_uri: redirectUri,
      provider: 'GITHUB',
    });
    const authorizationUrl = response.data.data?.authorization_url;
    const session = getLoginSession(response.headers['set-cookie']);
    if (!authorizationUrl || !session) return failureOf();

    return { type: 'started', authorizationUrl, session };
  } catch (error) {
    return failureOf(error);
  }
}

export async function completeLogin(input: {
  state: string;
  code?: string;
  error?: string;
  session: string;
}): Promise<LoginCompletion> {
  try {
    const response = await serverInstance.post<
      ApiResponse<TokenPairResponse | { authorization_url: string }>
    >(
      '/authorization/auth/callback',
      {
        state: input.state,
        ...(input.error !== undefined
          ? { error: input.error }
          : { code: input.code }),
      },
      {
        headers: { Cookie: input.session },
      },
    );
    const data = response.data.data;
    if (!data) return failureOf();

    // 학교 이메일이 확인된 GitHub 로그인은 토큰 대신 202와 DataGSM 인증 주소를 준다.
    if (response.status === 202 && 'authorization_url' in data) {
      const session = getLoginSession(response.headers['set-cookie']);
      if (!data.authorization_url || !session) return failureOf();

      return {
        type: 'continue',
        authorizationUrl: data.authorization_url,
        session,
      };
    }

    if (!('access_token' in data) || !data.access_token) return failureOf();
    if (!data.refresh_token) return failureOf();

    return { type: 'tokens', tokens: data };
  } catch (error) {
    return failureOf(error);
  }
}

export async function refreshTokens(
  refreshToken: string,
): Promise<TokenPairResponse | null> {
  try {
    const response = await serverInstance.post<ApiResponse<TokenPairResponse>>(
      '/authorization/auth/refresh',
      {
        refresh_token: refreshToken,
      },
    );
    const data = response.data.data;
    if (!data?.access_token || !data.refresh_token) return null;

    return data;
  } catch {
    return null;
  }
}

export async function revokeTokens(input: {
  accessToken: string;
  refreshToken: string;
}): Promise<void> {
  try {
    await serverInstance.post(
      '/authorization/auth/signout',
      { refresh_token: input.refreshToken },
      { headers: { Authorization: `Bearer ${input.accessToken}` } },
    );
  } catch {
    return;
  }
}
