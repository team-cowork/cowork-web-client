import { instance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';
import {
  type AgentToken,
  type CreateAgentTokenRequest,
  type IssuedAgentToken,
  type OAuthConsent,
  type OAuthConsentRequest,
} from '@/entities/agent-access/model/agent-access';

/** 내가 발급한 토큰(폐기한 것 포함)을 최근 발급 순으로 받는다. 원문은 없다. */
export async function getAgentTokens(): Promise<AgentToken[]> {
  const { data } = await instance.get<ApiResponse<AgentToken[]>>(
    '/authorization/auth/agent-tokens',
  );

  return data.data;
}

export async function postAgentToken(
  request: CreateAgentTokenRequest,
): Promise<IssuedAgentToken> {
  const { data } = await instance.post<ApiResponse<IssuedAgentToken>>(
    '/authorization/auth/agent-tokens',
    request,
  );

  return data.data;
}

/** 폐기해도 이미 교환한 액세스 토큰은 만료될 때까지 쓸 수 있다. */
export async function deleteAgentToken(tokenId: number): Promise<void> {
  await instance.delete(`/authorization/auth/agent-tokens/${tokenId}`);
}

/** 폐기하지 않은 동의를 최근 동의 순으로 받는다. */
export async function getOAuthConsents(): Promise<OAuthConsent[]> {
  const { data } = await instance.get<ApiResponse<OAuthConsent[]>>(
    '/authorization/oauth/consents',
  );

  return data.data;
}

/** 동의와 갱신 토큰을 모두 폐기한다. */
export async function deleteOAuthConsent(consentId: number): Promise<void> {
  await instance.delete(`/authorization/oauth/consents/${consentId}`);
}

export async function getOAuthConsentRequest(
  requestId: string,
): Promise<OAuthConsentRequest> {
  const { data } = await instance.get<ApiResponse<OAuthConsentRequest>>(
    `/authorization/oauth/consent-requests/${encodeURIComponent(requestId)}`,
  );

  return data.data;
}

/** 승인하든 거부하든 클라이언트에게 돌아갈 주소를 받는다. 브라우저로 그 주소를 연다. */
export async function postOAuthConsentDecision(
  requestId: string,
  decision: 'approve' | 'deny',
): Promise<string> {
  const { data } = await instance.post<ApiResponse<{ redirect_url: string }>>(
    `/authorization/oauth/consent-requests/${encodeURIComponent(requestId)}/${decision}`,
  );

  return data.data.redirect_url;
}
