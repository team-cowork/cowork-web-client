import { type CalendarOccurrence } from '@/entities/calendar/model/calendar';

export function startOfDay(date: Date): Date {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** 그 달 1일이 있는 주의 일요일부터 6주(42일). 달력 칸이 매달 같은 크기로 보인다. */
export function monthGridDays(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const start = addDays(first, -first.getDay());

  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

/** 그 날에 걸치는 발생분. 끝 시각이 그 날 0시 정각이면 전날까지로 본다. */
export function occurrencesOnDay(
  occurrences: CalendarOccurrence[],
  day: Date,
): CalendarOccurrence[] {
  const dayStart = startOfDay(day).getTime();
  // DST 전환일은 23·25시간이라 다음 날 로컬 자정을 경계로 쓴다.
  const dayEnd = addDays(startOfDay(day), 1).getTime();

  return occurrences.filter((occurrence) => {
    const start = new Date(occurrence.startAt).getTime();
    const end = new Date(occurrence.endAt).getTime();
    // 길이가 0인 일정도 시작한 날에는 보인다.
    return start < dayEnd && (end > dayStart || start >= dayStart);
  });
}

/** 같은 발생분을 구분하는 키. 반복 일정은 eventId가 같다. */
export const occurrenceKey = (occurrence: CalendarOccurrence) =>
  `${occurrence.source ?? ''}-${occurrence.projectId ?? ''}-${occurrence.eventId}-${occurrence.originalStartAt}`;

/** 시각 부분. 종일 일정이면 `종일` */
export function formatOccurrenceTime(occurrence: CalendarOccurrence): string {
  if (occurrence.allDay) return '종일';

  const format = (iso: string) =>
    new Date(iso).toLocaleTimeString('ko-KR', {
      hour: 'numeric',
      minute: '2-digit',
    });

  return `${format(occurrence.startAt)} – ${format(occurrence.endAt)}`;
}
