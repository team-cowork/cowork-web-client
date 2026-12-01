import { serverInstance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';
import { type TokenPairResponse } from '@/shared/model/token';

// 서버는 로그인 시도마다 state로 이름을 정한 쿠키(`__Host-cowork_oauth_{state 해시}`)를 내려 준다.
// 콜백 때 같은 이름으로 돌려보내야 하므로 이름과 값을 `name=value` 그대로 보관한다.
const SERVER_LOGIN_SESSION_COOKIE_PREFIX = '__Host-cowork_oauth_';

export type LoginCompletion =
  | { type: 'tokens'; tokens: TokenPairResponse }
  | { type: 'continue'; authorizationUrl: string; session: string };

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

export async function startLogin(
  redirectUri: string,
): Promise<{ authorizationUrl: string; session: string } | null> {
  try {
    const response = await serverInstance.post<
      ApiResponse<{ authorization_url: string }>
    >('/authorization/auth/authorize', {
      redirect_uri: redirectUri,
      provider: 'GITHUB',
    });
    const authorizationUrl = response.data.data?.authorization_url;
    const session = getLoginSession(response.headers['set-cookie']);
    if (!authorizationUrl || !session) return null;

    return { authorizationUrl, session };
  } catch {
    return null;
  }
}

export async function completeLogin(input: {
  state: string;
  code?: string;
  error?: string;
  session: string;
}): Promise<LoginCompletion | null> {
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
    if (!data) return null;

    // 학교 이메일이 확인된 GitHub 로그인은 토큰 대신 202와 DataGSM 인증 주소를 준다.
    if (response.status === 202 && 'authorization_url' in data) {
      const session = getLoginSession(response.headers['set-cookie']);
      if (!data.authorization_url || !session) return null;

      return {
        type: 'continue',
        authorizationUrl: data.authorization_url,
        session,
      };
    }

    if (!('access_token' in data) || !data.access_token) return null;
    if (!data.refresh_token) return null;

    return { type: 'tokens', tokens: data };
  } catch {
    return null;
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
