'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  type OccurrenceTarget,
  deleteCalendarEvent,
  postCalendarEvent,
  putCalendarEvent,
} from '@/entities/calendar/api/calendar-api';
import { calendarQueries } from '@/entities/calendar/api/calendar-queries';
import {
  type CalendarEventInput,
  type CalendarOwner,
} from '@/entities/calendar/model/calendar';

/** 팀 캘린더에는 프로젝트 일정도 보이므로 일정이 바뀌면 캘린더 전체를 다시 받는다. */
function useInvalidateCalendar() {
  const queryClient = useQueryClient();

  return () =>
    queryClient.invalidateQueries({ queryKey: calendarQueries.all() });
}

export function useCreateCalendarEvent(owner: CalendarOwner) {
  const invalidate = useInvalidateCalendar();

  return useMutation({
    mutationFn: (input: CalendarEventInput) => postCalendarEvent(owner, input),
    onSuccess: invalidate,
  });
}

export function useUpdateCalendarEvent(owner: CalendarOwner, eventId: number) {
  const invalidate = useInvalidateCalendar();

  return useMutation({
    mutationFn: ({
      input,
      target,
    }: {
      input: CalendarEventInput;
      target: OccurrenceTarget;
    }) => putCalendarEvent(owner, eventId, input, target),
    onSuccess: invalidate,
  });
}

export function useDeleteCalendarEvent(owner: CalendarOwner, eventId: number) {
  const invalidate = useInvalidateCalendar();

  return useMutation({
    mutationFn: (target: OccurrenceTarget) =>
      deleteCalendarEvent(owner, eventId, target),
    onSuccess: invalidate,
  });
}
