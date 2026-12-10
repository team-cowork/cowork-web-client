import { queryOptions } from '@tanstack/react-query';

import {
  getCalendarCategories,
  getCalendarEvent,
  getCalendarOccurrences,
} from '@/entities/calendar/api/calendar-api';
import {
  type CalendarOwner,
  type CalendarRange,
  calendarOwnerKey,
} from '@/entities/calendar/model/calendar';

export const calendarQueries = {
  /** 팀 캘린더에 프로젝트 일정도 섞이므로 일정을 바꾸면 이 키 아래를 모두 다시 받는다. */
  all: () => ['calendar'] as const,
  occurrences: (owner: CalendarOwner, range: CalendarRange) =>
    queryOptions({
      queryKey: [
        ...calendarQueries.all(),
        'occurrences',
        ...calendarOwnerKey(owner),
        range.from,
        range.to,
      ],
      queryFn: () => getCalendarOccurrences(owner, range),
    }),
  event: (owner: CalendarOwner, eventId: number) =>
    queryOptions({
      queryKey: [
        ...calendarQueries.all(),
        'event',
        ...calendarOwnerKey(owner),
        eventId,
      ],
      queryFn: () => getCalendarEvent(owner, eventId),
    }),
  categories: (projectId: number) =>
    queryOptions({
      queryKey: [...calendarQueries.all(), 'categories', projectId],
      queryFn: () => getCalendarCategories(projectId),
    }),
} as const;
