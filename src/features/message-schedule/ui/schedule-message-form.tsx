'use client';

import { type SyntheticEvent, useState } from 'react';

import { Button, TextArea, TextField } from '@team-cowork/design-system';

import {
  SCHEDULE_MAX_LEAD_MS,
  SCHEDULE_MIN_LEAD_MS,
} from '@/entities/scheduled-message/model/scheduled-message';
import {
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '@/shared/lib/date-time-local';

export interface ScheduleMessageValues {
  content: string;
  /** 시간대가 붙은 ISO 문자열 */
  scheduledAt: string;
}

export interface ScheduleMessageFormProps {
  initialContent?: string;
  /** ISO 문자열. 없으면 한 시간 뒤에 가장 가까운 정각으로 둔다. */
  initialScheduledAt?: string;
  submitLabel: string;
  pending?: boolean;
  /** 서버가 거절한 이유 */
  error?: string | null;
  onSubmit: (values: ScheduleMessageValues) => void;
  onCancel: () => void;
}

/** 한 시간 뒤에 가장 가까운 정각. 버림이 아니라 반올림이라 지금부터 30분 이상 뒤가 된다. */
function nextHour() {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  date.setMinutes(date.getMinutes() >= 30 ? 60 : 0, 0, 0);
  return date;
}

function tomorrowMorning() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(9, 0, 0, 0);
  return date;
}

const PRESETS = [
  { label: '30분 뒤', at: () => new Date(Date.now() + 30 * 60 * 1000) },
  { label: '1시간 뒤', at: nextHour },
  { label: '내일 오전 9시', at: tomorrowMorning },
];

function validate(content: string, scheduledAt: string | null) {
  if (!content.trim()) return '보낼 내용을 적어 주세요.';
  if (!scheduledAt) return '보낼 시각을 골라 주세요.';

  const lead = new Date(scheduledAt).getTime() - Date.now();
  if (lead < SCHEDULE_MIN_LEAD_MS) return '지금부터 1분 뒤 이후로 골라 주세요.';
  if (lead > SCHEDULE_MAX_LEAD_MS) return '120일 안으로 골라 주세요.';

  return null;
}

/** 예약 메시지의 내용과 보낼 시각을 고른다. 새 예약과 수정에 함께 쓴다. */
export function ScheduleMessageForm({
  initialContent = '',
  initialScheduledAt,
  submitLabel,
  pending = false,
  error,
  onSubmit,
  onCancel,
}: ScheduleMessageFormProps) {
  const [content, setContent] = useState(initialContent);
  const [when, setWhen] = useState(() =>
    toDateTimeLocalValue(
      initialScheduledAt ? new Date(initialScheduledAt) : nextHour(),
    ),
  );
  const [invalid, setInvalid] = useState<string | null>(null);
  // 입력 범위 안내용. 실제 검증은 제출할 때 현재 시각으로 다시 한다.
  const [bounds] = useState(() => {
    const now = Date.now();
    return {
      min: toDateTimeLocalValue(new Date(now + SCHEDULE_MIN_LEAD_MS)),
      max: toDateTimeLocalValue(new Date(now + SCHEDULE_MAX_LEAD_MS)),
    };
  });

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    const scheduledAt = fromDateTimeLocalValue(when);
    const reason = validate(content, scheduledAt);
    setInvalid(reason);
    if (reason || !scheduledAt) return;

    onSubmit({ content: content.trim(), scheduledAt });
  };

  const message = invalid ?? error;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextArea
        label="내용"
        rows={4}
        value={content}
        maxLength={25000}
        onChange={(event) => setContent(event.target.value)}
        disabled={pending}
      />
      <div className="flex flex-col gap-2">
        <TextField
          label="보낼 시각"
          type="datetime-local"
          value={when}
          min={bounds.min}
          max={bounds.max}
          onChange={(event) => setWhen(event.target.value)}
          disabled={pending}
        />
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => (
            <Button
              key={preset.label}
              type="button"
              size="S"
              variant="weak"
              color="neutral"
              disabled={pending}
              onClick={() => setWhen(toDateTimeLocalValue(preset.at()))}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      {message && (
        <p role="alert" className="typography-subtext-medium text-error">
          {message}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={pending}
          onClick={onCancel}
        >
          취소
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? '저장 중…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
