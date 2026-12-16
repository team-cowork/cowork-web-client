'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteScheduledMessage,
  patchScheduledMessage,
  postScheduledMessage,
} from '@/entities/scheduled-message/api/scheduled-message-api';
import { scheduledMessageQueries } from '@/entities/scheduled-message/api/scheduled-message-queries';
import { type UpdateScheduledMessageRequest } from '@/entities/scheduled-message/model/scheduled-message';
import { createUuid } from '@/shared/lib/create-uuid';

function useInvalidateMine() {
  const queryClient = useQueryClient();

  return () =>
    queryClient.invalidateQueries({
      queryKey: scheduledMessageQueries.all(),
    });
}

/** 지금 입력한 글을 정한 시각에 보내도록 예약한다. */
export function useCreateScheduledMessage(channelId: number) {
  const invalidate = useInvalidateMine();

  return useMutation({
    mutationFn: ({
      content,
      scheduledAt,
      clientMessageId,
    }: {
      content: string;
      scheduledAt: string;
      /** 재시도해도 예약이 두 번 생기지 않도록 폼을 열 때 정한 키 */
      clientMessageId: string;
    }) =>
      postScheduledMessage(channelId, {
        content,
        type: 'TEXT',
        scheduledAt,
        clientMessageId,
      }),
    onSuccess: invalidate,
  });
}

export function useUpdateScheduledMessage() {
  const invalidate = useInvalidateMine();

  return useMutation({
    mutationFn: ({
      id,
      ...request
    }: UpdateScheduledMessageRequest & { id: string }) =>
      patchScheduledMessage(id, request),
    onSuccess: invalidate,
  });
}

export function useDeleteScheduledMessage() {
  const invalidate = useInvalidateMine();

  return useMutation({
    mutationFn: deleteScheduledMessage,
    onSuccess: invalidate,
  });
}

export const newClientMessageId = createUuid;
