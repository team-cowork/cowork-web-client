'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteBlock } from '@/entities/dm/api/delete-block';
import { dmQueries } from '@/entities/dm/api/dm-queries';

/** 차단 목록에서 사용자를 지운다. 성공하면 목록 캐시에서 바로 뺀다. */
export function useUnblock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteBlock,
    onSuccess: (_data, userId) => {
      queryClient.setQueryData<number[]>(dmQueries.blocked().queryKey, (ids) =>
        ids?.filter((id) => id !== userId),
      );
    },
  });
}
