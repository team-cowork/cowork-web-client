import { queryOptions } from '@tanstack/react-query';

import {
  getAgentTokens,
  getOAuthConsentRequest,
  getOAuthConsents,
} from '@/entities/agent-access/api/agent-access-api';

export const agentAccessQueries = {
  all: () => ['agent-access'] as const,
  tokens: () =>
    queryOptions({
      queryKey: [...agentAccessQueries.all(), 'tokens'],
      queryFn: getAgentTokens,
    }),
  consents: () =>
    queryOptions({
      queryKey: [...agentAccessQueries.all(), 'consents'],
      queryFn: getOAuthConsents,
    }),
  consentRequest: (requestId: string) =>
    queryOptions({
      queryKey: [...agentAccessQueries.all(), 'consent-request', requestId],
      queryFn: () => getOAuthConsentRequest(requestId),
      // 한 번 승인·거부하면 다시 조회할 수 없으므로 화면에 머무는 동안 다시 받지 않는다.
      staleTime: Infinity,
      retry: false,
    }),
} as const;
