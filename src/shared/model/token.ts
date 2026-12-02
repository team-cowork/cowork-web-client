export interface TokenPairResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

export const REFRESH_TOKEN_COOKIE = 'refresh_token';
export const ACCESS_TOKEN_STORAGE_KEY = 'access_token';

export const LOGIN_SESSION_COOKIE = 'oauth_login_session';
export const LOGIN_NEXT_COOKIE = 'login_next';
