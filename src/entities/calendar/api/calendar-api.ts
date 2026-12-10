import { instance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';
import {
  type CalendarCategory,
  type CalendarEvent,
  type CalendarEventInput,
  type CalendarOccurrence,
  type CalendarOwner,
  type CalendarRange,
  type RecurrenceScope,
} from '@/entities/calendar/model/calendar';

function eventsPath(owner: CalendarOwner) {
  return owner.kind === 'team'
    ? `/team/teams/${owner.teamId}/calendar/events`
    : `/project/projects/${owner.projectId}/calendar/events`;
}

function categoriesPath(projectId: number) {
  return `/project/projects/${projectId}/calendar/categories`;
}

export interface OccurrenceTarget {
  scope: RecurrenceScope;
  /** THIS·FOLLOWING에서 고른 발생분의 원래 시작 시각 */
  occurrenceStartAt?: string;
}

/** 반복 일정을 기간 안의 발생분으로 펼쳐 시작 시각 순으로 받는다. 기간은 최대 93일이다. */
export async function getCalendarOccurrences(
  owner: CalendarOwner,
  range: CalendarRange,
): Promise<CalendarOccurrence[]> {
  const { data } = await instance.get<ApiResponse<CalendarOccurrence[]>>(
    eventsPath(owner),
    { params: range },
  );

  return data.data ?? [];
}

export async function getCalendarEvent(
  owner: CalendarOwner,
  eventId: number,
): Promise<CalendarEvent> {
  const { data } = await instance.get<ApiResponse<CalendarEvent>>(
    `${eventsPath(owner)}/${eventId}`,
  );

  return data.data;
}

export async function postCalendarEvent(
  owner: CalendarOwner,
  input: CalendarEventInput,
): Promise<CalendarEvent> {
  const { data } = await instance.post<ApiResponse<CalendarEvent>>(
    eventsPath(owner),
    input,
  );

  return data.data;
}

/** THIS는 제목·설명·시각만 바꾼다. 반복하지 않는 일정은 범위와 관계없이 전체를 바꾼다. */
export async function putCalendarEvent(
  owner: CalendarOwner,
  eventId: number,
  input: CalendarEventInput,
  target: OccurrenceTarget,
): Promise<CalendarEvent> {
  const { data } = await instance.put<ApiResponse<CalendarEvent>>(
    `${eventsPath(owner)}/${eventId}`,
    input,
    { params: target },
  );

  return data.data;
}

export async function deleteCalendarEvent(
  owner: CalendarOwner,
  eventId: number,
  target: OccurrenceTarget,
): Promise<void> {
  await instance.delete(`${eventsPath(owner)}/${eventId}`, {
    params: target,
  });
}

export async function getCalendarCategories(
  projectId: number,
): Promise<CalendarCategory[]> {
  const { data } = await instance.get<ApiResponse<CalendarCategory[]>>(
    categoriesPath(projectId),
  );

  return data.data ?? [];
}

export async function postCalendarCategory(
  projectId: number,
  input: Pick<CalendarCategory, 'name' | 'colorHex'>,
): Promise<CalendarCategory> {
  const { data } = await instance.post<ApiResponse<CalendarCategory>>(
    categoriesPath(projectId),
    input,
  );

  return data.data;
}

export async function putCalendarCategory(
  projectId: number,
  categoryId: number,
  input: Pick<CalendarCategory, 'name' | 'colorHex'>,
): Promise<CalendarCategory> {
  const { data } = await instance.put<ApiResponse<CalendarCategory>>(
    `${categoriesPath(projectId)}/${categoryId}`,
    input,
  );

  return data.data;
}

/** 카테고리를 쓰던 일정은 카테고리 없이 남는다. */
export async function deleteCalendarCategory(
  projectId: number,
  categoryId: number,
): Promise<void> {
  await instance.delete(`${categoriesPath(projectId)}/${categoryId}`);
}
