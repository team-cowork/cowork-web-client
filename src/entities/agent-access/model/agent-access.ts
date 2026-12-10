/** 에이전트 토큰과 MCP 클라이언트가 받을 수 있는 권한 */
export const AGENT_SCOPES = [
  'workspace:read',
  'chat:read',
  'chat:write',
] as const;

export type AgentScope = (typeof AGENT_SCOPES)[number];

export const AGENT_SCOPE_LABEL: Record<AgentScope, string> = {
  'workspace:read': '워크스페이스 보기',
  'chat:read': '메시지 읽기',
  'chat:write': '메시지 보내기',
};

export const AGENT_SCOPE_DESCRIPTION: Record<AgentScope, string> = {
  'workspace:read': '내 팀과 팀의 채널, 채널의 스레드 목록을 볼 수 있어요.',
  'chat:read': '채널 메시지를 읽을 수 있어요.',
  'chat:write': '스레드에 메시지를 보낼 수 있어요.',
};

export interface AgentToken {
  id: number;
  name: string;
  scopes: AgentScope[];
  created_at: string;
  expires_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

/** 발급 응답에만 토큰 원문이 들어 있다. 다시 조회할 수 없다. */
export interface IssuedAgentToken extends AgentToken {
  token: string;
}

export interface CreateAgentTokenRequest {
  /** 최대 100자 */
  name: string;
  scopes: AgentScope[];
  /** 1~365일 */
  expires_in_days: number;
}

export const AGENT_TOKEN_NAME_MAX_LENGTH = 100;
export const AGENT_TOKEN_EXPIRY_OPTIONS = [7, 30, 90, 365] as const;

/** MCP 클라이언트에 준 동의(연결된 앱) */
export interface OAuthConsent {
  id: number;
  client_id: string;
  client_name: string;
  scopes: AgentScope[];
  consented_at: string;
  last_used_at: string | null;
}

/** 동의 화면에 보여줄 인가 요청 */
export interface OAuthConsentRequest {
  request_id: string;
  client_id: string;
  client_name: string;
  /** 인가 뒤 이동할 호스트와 포트 */
  redirect_uri_host: string;
  resource: string;
  scopes: AgentScope[];
  expires_at: string;
}

export type AgentTokenState = 'active' | 'expired' | 'revoked';

export function agentTokenState(
  token: AgentToken,
  now: number,
): AgentTokenState {
  if (token.revoked_at) return 'revoked';
  return new Date(token.expires_at).getTime() <= now ? 'expired' : 'active';
}
