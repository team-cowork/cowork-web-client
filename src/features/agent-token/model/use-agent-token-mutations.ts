'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteAgentToken,
  postAgentToken,
} from '@/entities/agent-access/api/agent-access-api';
import { agentAccessQueries } from '@/entities/agent-access/api/agent-access-queries';

function useRefetchTokens() {
  const queryClient = useQueryClient();

  return () =>
    queryClient.invalidateQueries({
      queryKey: agentAccessQueries.tokens().queryKey,
    });
}

export function useCreateAgentToken() {
  const refetch = useRefetchTokens();

  return useMutation({ mutationFn: postAgentToken, onSuccess: refetch });
}

export function useRevokeAgentToken() {
  const refetch = useRefetchTokens();

  return useMutation({ mutationFn: deleteAgentToken, onSuccess: refetch });
}
