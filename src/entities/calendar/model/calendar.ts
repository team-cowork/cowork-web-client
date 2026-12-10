/** 일정을 가진 곳. 팀 캘린더는 팀 일정과 읽을 수 있는 프로젝트 일정을 함께 보여준다. */
export type CalendarOwner =
  { kind: 'team'; teamId: number } | { kind: 'project'; projectId: number };

export const calendarOwnerKey = (owner: CalendarOwner) =>
  owner.kind === 'team'
    ? (['team', owner.teamId] as const)
    : (['project', owner.projectId] as const);

export interface CalendarCategory {
  id: number;
  name: string;
  /** `#RRGGBB` */
  colorHex: string;
  createdBy?: number;
}

export const RECURRENCE_FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY'] as const;
export type RecurrenceFrequency = (typeof RECURRENCE_FREQUENCIES)[number];

export const RECURRENCE_FREQUENCY_LABEL: Record<RecurrenceFrequency, string> = {
  DAILY: '매일',
  WEEKLY: '매주',
  MONTHLY: '매월',
};

/** 일요일부터. `Date.getDay()` 순서와 같다. */
export const WEEKDAYS = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const WEEKDAY_LABEL: Record<Weekday, string> = {
  SUNDAY: '일',
  MONDAY: '월',
  TUESDAY: '화',
  WEDNESDAY: '수',
  THURSDAY: '목',
  FRIDAY: '금',
  SATURDAY: '토',
};

export interface Recurrence {
  frequency: RecurrenceFrequency;
  /** 1~99 */
  interval?: number;
  /** WEEKLY에서 반복할 요일. 비우면 시작 요일 */
  byDay: Weekday[];
  /** count와 함께 쓸 수 없다. */
  until?: string | null;
  /** 1~1000. until과 함께 쓸 수 없다. */
  count?: number | null;
}

/** 서버가 받는 알림 시점(분 전). 최대 2개 */
export const REMINDER_MINUTES = [0, 10, 30, 60, 1440] as const;
export const MAX_REMINDERS = 2;

export const REMINDER_LABEL: Record<(typeof REMINDER_MINUTES)[number], string> =
  {
    0: '시작할 때',
    10: '10분 전',
    30: '30분 전',
    60: '1시간 전',
    1440: '하루 전',
  };

/** 기간 조회 결과. 반복 일정은 발생분마다 하나씩 온다. */
export interface CalendarOccurrence {
  /** 팀 캘린더에서만 온다. 없으면 조회한 곳의 일정이다. */
  source?: 'TEAM' | 'PROJECT';
  eventId: number;
  /** 팀 캘린더의 프로젝트 일정이면 프로젝트 ID */
  projectId?: number | null;
  /** 이 발생분만 수정·삭제할 때 쓰는 원래 시작 시각 */
  originalStartAt: string;
  startAt: string;
  endAt: string;
  title: string;
  description?: string | null;
  allDay: boolean;
  timeZone: string;
  recurring: boolean;
  createdBy: number;
  category?: CalendarCategory | null;
  attendeeUserIds: number[];
  reminderMinutes: number[];
}

/** 일정 원본. 반복 일정이면 첫 발생분의 시각과 반복 규칙을 담는다. */
export interface CalendarEvent {
  id: number;
  teamId?: number;
  projectId?: number;
  createdBy: number;
  title: string;
  description?: string | null;
  startAt: string;
  endAt: string;
  allDay: boolean;
  timeZone: string;
  category?: CalendarCategory | null;
  attendeeUserIds: number[];
  reminderMinutes: number[];
  recurrence?: Recurrence | null;
}

export interface CalendarEventInput {
  title: string;
  description?: string | null;
  startAt: string;
  endAt: string;
  allDay: boolean;
  /** IANA 시간대. 반복은 이 시간대의 현지 시각으로 계산한다. */
  timeZone: string;
  /** 프로젝트 일정만 */
  categoryId?: number | null;
  attendeeUserIds: number[];
  reminderMinutes: number[];
  recurrence?: Recurrence | null;
}

/** 반복 일정의 수정·삭제 범위 */
export type RecurrenceScope = 'THIS' | 'FOLLOWING' | 'ALL';

export const RECURRENCE_SCOPE_LABEL: Record<RecurrenceScope, string> = {
  THIS: '이 일정만',
  FOLLOWING: '이후 일정',
  ALL: '모든 일정',
};

export interface CalendarRange {
  from: string;
  to: string;
}

/** 서버가 한 번에 돌려주는 최대 기간(일) */
export const MAX_RANGE_DAYS = 93;

/** 발생분이 실제로 속한 곳. 팀 캘린더의 프로젝트 일정은 그 프로젝트 API로 바꾼다. */
export function occurrenceOwner(
  owner: CalendarOwner,
  occurrence: CalendarOccurrence,
): CalendarOwner {
  if (occurrence.source === 'PROJECT' && occurrence.projectId) {
    return { kind: 'project', projectId: occurrence.projectId };
  }
  return owner;
}

export const CATEGORY_COLORS = [
  '#E5484D',
  '#F76B15',
  '#FFC53D',
  '#30A46C',
  '#12A594',
  '#0090FF',
  '#8E4EC6',
  '#8D8D8D',
] as const;

export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
