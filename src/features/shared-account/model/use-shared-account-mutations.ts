'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteSharedAccount,
  getSharedAccountOAuthUrl,
  patchSharedAccount,
  postCopySharedCredential,
  postSharedAccount,
  sharedAccountQueries,
} from '@/entities/shared-account/api/shared-account-api';
import {
  type CreateSharedAccountRequest,
  type UpdateSharedAccountRequest,
} from '@/entities/shared-account/model/shared-account';

export function useSharedAccountMutations(channelId: number) {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: sharedAccountQueries.byChannel(channelId).queryKey,
    });

  const create = useMutation({
    mutationFn: (request: CreateSharedAccountRequest) =>
      postSharedAccount(channelId, request),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({
      accountId,
      ...request
    }: UpdateSharedAccountRequest & { accountId: number }) =>
      patchSharedAccount(channelId, accountId, request),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (accountId: number) =>
      deleteSharedAccount(channelId, accountId),
    onSuccess: invalidate,
  });
  // 복사할 때마다 서버가 접근 기록을 남기므로 캐시하지 않고 매번 요청한다.
  const copy = useMutation({
    mutationFn: async (accountId: number) => {
      const credential = await postCopySharedCredential(channelId, accountId);
      await navigator.clipboard.writeText(credential);
    },
  });
  const connectOAuth = useMutation({
    mutationFn: (provider: string) =>
      getSharedAccountOAuthUrl(channelId, provider, window.location.origin),
    onSuccess: (url) => window.location.assign(url),
  });

  return { create, update, remove, copy, connectOAuth };
}
