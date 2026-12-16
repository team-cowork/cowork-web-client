'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteCalendarCategory,
  postCalendarCategory,
  putCalendarCategory,
} from '@/entities/calendar/api/calendar-api';
import { calendarQueries } from '@/entities/calendar/api/calendar-queries';
import { type CalendarCategory } from '@/entities/calendar/model/calendar';

type CategoryInput = Pick<CalendarCategory, 'name' | 'colorHex'>;

/** 카테고리 색과 이름은 일정 목록에도 실려 오므로 캘린더 전체를 다시 받는다. */
function useInvalidate() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: calendarQueries.all() });
}

export function useCalendarCategoryMutations(projectId: number) {
  const invalidate = useInvalidate();

  const create = useMutation({
    mutationFn: (input: CategoryInput) =>
      postCalendarCategory(projectId, input),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...input }: CategoryInput & { id: number }) =>
      putCalendarCategory(projectId, id, input),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (categoryId: number) =>
      deleteCalendarCategory(projectId, categoryId),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}
