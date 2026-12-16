const pad = (value: number) => String(value).padStart(2, '0');

/** `<input type="datetime-local">` 값(`2026-04-01T09:30`)을 로컬 시각 기준으로 만든다. */
export function toDateTimeLocalValue(date: Date): string {
  return `${toDateValue(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** `<input type="date">` 값(`2026-04-01`)을 로컬 날짜 기준으로 만든다. */
export function toDateValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * `datetime-local` 값을 시간대가 붙은 ISO 문자열로 바꾼다.
 * 입력값은 시간대가 없어 브라우저의 로컬 시각으로 해석한다. 잘못된 값이면 null.
 */
export function fromDateTimeLocalValue(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** 4월 1일 (수) 오후 9:30 형태 */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('ko-KR', {
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}
