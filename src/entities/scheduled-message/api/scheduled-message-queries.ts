import { queryOptions } from '@tanstack/react-query';

import { getScheduledMessages } from '@/entities/scheduled-message/api/scheduled-message-api';
import { type ScheduledMessage } from '@/entities/scheduled-message/model/scheduled-message';

const DUE_REFETCH_MS = 5 * 1000;
const WAITING_REFETCH_MS = 30 * 1000;

/**
 * 보낸 예약은 서버 목록에서 빠지므로, 기다리는 예약이 있는 동안 목록을 다시 받아 상태를 맞춘다.
 * 보낼 시각이 지난 예약이 있으면 곧 바뀌므로 더 자주 받는다.
 */
function refetchInterval(messages: ScheduledMessage[] | undefined) {
  const waiting = messages?.filter(
    (message) =>
      message.status === 'PENDING' || message.status === 'DISPATCHING',
  );
  if (!waiting?.length) return false;

  const due = waiting.some(
    (message) => new Date(message.scheduledAt).getTime() <= Date.now(),
  );
  return due ? DUE_REFETCH_MS : WAITING_REFETCH_MS;
}

export const scheduledMessageQueries = {
  all: () => ['scheduled-message'] as const,
  mine: () =>
    queryOptions({
      queryKey: [...scheduledMessageQueries.all(), 'mine'],
      queryFn: getScheduledMessages,
      staleTime: 0,
      refetchInterval: (query) => refetchInterval(query.state.data),
    }),
} as const;
