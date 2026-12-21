'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteOAuthConsent,
  postOAuthConsentDecision,
} from '@/entities/agent-access/api/agent-access-api';
import { agentAccessQueries } from '@/entities/agent-access/api/agent-access-queries';

export function useDisconnectApp() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteOAuthConsent,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: agentAccessQueries.consents().queryKey,
      }),
  });
}

/**
 * 동의 요청을 승인하거나 거부한다.
 * 서버가 돌려준 주소(인가 코드 또는 거부 사유가 붙은 클라이언트 주소)로 브라우저를 옮긴다.
 */
export function useDecideConsent(requestId: string) {
  return useMutation({
    mutationFn: (decision: 'approve' | 'deny') =>
      postOAuthConsentDecision(requestId, decision),
    onSuccess: (redirectUrl) => {
      window.location.assign(redirectUrl);
    },
  });
}
