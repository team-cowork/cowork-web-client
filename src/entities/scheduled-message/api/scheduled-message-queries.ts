import { queryOptions } from '@tanstack/react-query';

import { getScheduledMessages } from '@/entities/scheduled-message/api/scheduled-message-api';

export const scheduledMessageQueries = {
  all: () => ['scheduled-message'] as const,
  mine: () =>
    queryOptions({
      queryKey: [...scheduledMessageQueries.all(), 'mine'],
      queryFn: getScheduledMessages,
    }),
} as const;
