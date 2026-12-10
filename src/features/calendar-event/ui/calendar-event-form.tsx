'use client';

import { type ReactNode, type SyntheticEvent, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
  Button,
  SettingRow,
  Switch,
  TextArea,
  TextField,
} from '@team-cowork/design-system';

import { calendarQueries } from '@/entities/calendar/api/calendar-queries';
import {
  type CalendarEventInput,
  type CalendarOwner,
  MAX_REMINDERS,
  RECURRENCE_FREQUENCIES,
  RECURRENCE_FREQUENCY_LABEL,
  REMINDER_LABEL,
  REMINDER_MINUTES,
  type Recurrence,
  type RecurrenceFrequency,
  WEEKDAYS,
  WEEKDAY_LABEL,
  type Weekday,
  browserTimeZone,
} from '@/entities/calendar/model/calendar';
import { projectQueries } from '@/entities/project/api/project-queries';
import { teamQueries } from '@/entities/team/api/team-queries';
import { userQueries } from '@/entities/user/api/user-queries';
import { cn } from '@/shared/lib/cn';
import {
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
  toDateValue,
} from '@/shared/lib/date-time-local';
import { SelectField } from '@/shared/ui/select-field';

export interface CalendarEventFormInitial {
  title: string;
  description: string;
  allDay: boolean;
  startAt: string;
  endAt: string;
  categoryId: number | null;
  attendeeUserIds: number[];
  reminderMinutes: number[];
  recurrence: Recurrence | null;
}

export interface CalendarEventFormProps {
  /** 일정을 저장할 곳. 카테고리와 참석자 후보가 여기에 따라 달라진다. */
  owner: CalendarOwner;
  /** 팀 일정의 참석자 후보를 받을 팀 */
  teamId: number;
  initial: CalendarEventFormInitial;
  /** 반복 일정의 한 발생분만 바꿀 때. 서버가 제목·설명·시각만 바꾸므로 나머지는 잠근다. */
  limited?: boolean;
  submitLabel: string;
  pending?: boolean;
  error?: string | null;
  onSubmit: (input: CalendarEventInput) => void;
  onCancel: () => void;
}

type RecurrenceEnd = 'never' | 'count' | 'until';

/** `date` 입력값은 시간대 없이 해석하면 UTC 자정이 되므로 로컬 자정으로 만든다. */
function fromDateValue(value: string, endOfDay = false): string | null {
  if (!value) return null;
  return fromDateTimeLocalValue(`${value}T${endOfDay ? '23:59' : '00:00'}`);
}

export function newEventInitial(day: Date): CalendarEventFormInitial {
  const start = new Date(day);
  const now = new Date();
  // 오늘이면 다음 정각, 다른 날이면 오전 9시에 시작한다.
  if (start.toDateString() === now.toDateString()) {
    start.setHours(now.getHours() + 1, 0, 0, 0);
  } else {
    start.setHours(9, 0, 0, 0);
  }
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  return {
    title: '',
    description: '',
    allDay: false,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    categoryId: null,
    attendeeUserIds: [],
    reminderMinutes: [10],
    recurrence: null,
  };
}

function ToggleChip({
  selected,
  disabled,
  onClick,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'h-8 cursor-pointer px-3 typography-label-x-small transition-colors pixel-notch disabled:cursor-not-allowed disabled:opacity-40',
        selected
          ? 'bg-secondary-container text-on-secondary-container'
          : 'bg-surface-container text-on-surface-variant hover:text-on-surface',
      )}
    >
      {children}
    </button>
  );
}

function MemberChip({
  userId,
  selected,
  disabled,
  onToggle,
}: {
  userId: number;
  selected: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  const { data: user } = useQuery(userQueries.detail(userId));

  return (
    <ToggleChip selected={selected} disabled={disabled} onClick={onToggle}>
      {user ? (user.nickname ?? user.name) : `#${userId}`}
    </ToggleChip>
  );
}

function useAttendeeCandidates(owner: CalendarOwner, teamId: number) {
  const team = useQuery({
    ...teamQueries.members(teamId),
    enabled: owner.kind === 'team',
  });
  const project = useQuery({
    ...projectQueries.members(owner.kind === 'project' ? owner.projectId : 0),
    enabled: owner.kind === 'project',
  });

  return (owner.kind === 'team' ? team.data : project.data)?.map(
    (member) => member.userId,
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="typography-label-x-small text-on-surface-variant">
        {label}
      </p>
      {children}
    </div>
  );
}

/** 일정 만들기·수정 폼. 시각은 브라우저 시간대로 입력받아 시간대가 붙은 ISO로 보낸다. */
export function CalendarEventForm({
  owner,
  teamId,
  initial,
  limited = false,
  submitLabel,
  pending = false,
  error,
  onSubmit,
  onCancel,
}: CalendarEventFormProps) {
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [allDay, setAllDay] = useState(initial.allDay);
  const [start, setStart] = useState(() => new Date(initial.startAt));
  const [end, setEnd] = useState(() => new Date(initial.endAt));
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [attendees, setAttendees] = useState(initial.attendeeUserIds);
  const [reminders, setReminders] = useState(initial.reminderMinutes);
  const [frequency, setFrequency] = useState<RecurrenceFrequency | ''>(
    initial.recurrence?.frequency ?? '',
  );
  const [interval, setRepeatInterval] = useState(
    initial.recurrence?.interval ?? 1,
  );
  const [byDay, setByDay] = useState<Weekday[]>(
    initial.recurrence?.byDay ?? [],
  );
  const [recurrenceEnd, setRecurrenceEnd] = useState<RecurrenceEnd>(
    initial.recurrence?.count
      ? 'count'
      : initial.recurrence?.until
        ? 'until'
        : 'never',
  );
  const [count, setCount] = useState(initial.recurrence?.count ?? 10);
  const [until, setUntil] = useState(() =>
    initial.recurrence?.until ? new Date(initial.recurrence.until) : null,
  );
  const [invalid, setInvalid] = useState<string | null>(null);

  const { data: categories } = useQuery({
    ...calendarQueries.categories(
      owner.kind === 'project' ? owner.projectId : 0,
    ),
    enabled: owner.kind === 'project',
  });
  const candidates = useAttendeeCandidates(owner, teamId);
  // 후보 목록에 없어도 이미 참석자인 사람은 보여 줘야 뺄 수 있다.
  const memberIds = [
    ...new Set([...(candidates ?? []), ...initial.attendeeUserIds]),
  ];

  const setTime = (
    value: string,
    setter: (date: Date) => void,
    endOfDay = false,
  ) => {
    const iso = allDay
      ? fromDateValue(value, endOfDay)
      : fromDateTimeLocalValue(value);
    if (iso) setter(new Date(iso));
  };

  const buildRecurrence = (): Recurrence | null => {
    if (!frequency) return null;
    return {
      frequency,
      interval,
      byDay: frequency === 'WEEKLY' ? byDay : [],
      count: recurrenceEnd === 'count' ? count : null,
      until: recurrenceEnd === 'until' && until ? until.toISOString() : null,
    };
  };

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();

    let startAt = start;
    let endAt = end;
    if (allDay) {
      startAt = new Date(start);
      startAt.setHours(0, 0, 0, 0);
      endAt = new Date(end);
      endAt.setHours(23, 59, 0, 0);
    }

    const reason = !title.trim()
      ? '제목을 적어 주세요.'
      : endAt < startAt
        ? '끝나는 시각이 시작보다 앞설 수 없어요.'
        : frequency && (interval < 1 || interval > 99)
          ? '반복 간격은 1에서 99 사이로 정해 주세요.'
          : frequency &&
              recurrenceEnd === 'count' &&
              (count < 1 || count > 1000)
            ? '반복 횟수는 1에서 1000 사이로 정해 주세요.'
            : frequency && recurrenceEnd === 'until' && !until
              ? '반복을 끝낼 날을 골라 주세요.'
              : null;
    setInvalid(reason);
    if (reason) return;

    onSubmit({
      title: title.trim(),
      description: description.trim() || null,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      allDay,
      timeZone: browserTimeZone(),
      ...(owner.kind === 'project' && { categoryId }),
      attendeeUserIds: attendees,
      reminderMinutes: reminders,
      recurrence: buildRecurrence(),
    });
  };

  const message = invalid ?? error;
  const locked = pending || limited;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        label="제목"
        value={title}
        maxLength={200}
        onChange={(event) => setTitle(event.target.value)}
        disabled={pending}
      />
      <TextArea
        label="설명"
        rows={3}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        disabled={pending}
      />

      <SettingRow label="종일">
        <Switch
          aria-label="종일"
          checked={allDay}
          disabled={locked}
          onCheckedChange={setAllDay}
        />
      </SettingRow>

      <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        <TextField
          label="시작"
          type={allDay ? 'date' : 'datetime-local'}
          value={allDay ? toDateValue(start) : toDateTimeLocalValue(start)}
          onChange={(event) => setTime(event.target.value, setStart)}
          disabled={pending}
        />
        <TextField
          label="끝"
          type={allDay ? 'date' : 'datetime-local'}
          value={allDay ? toDateValue(end) : toDateTimeLocalValue(end)}
          onChange={(event) => setTime(event.target.value, setEnd, true)}
          disabled={pending}
        />
      </div>

      {owner.kind === 'project' && (
        <SelectField
          label="카테고리"
          value={categoryId ?? ''}
          disabled={locked}
          onChange={(event) =>
            setCategoryId(
              event.target.value ? Number(event.target.value) : null,
            )
          }
        >
          <option value="">없음</option>
          {categories?.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
      )}

      <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        <SelectField
          label="반복"
          value={frequency}
          disabled={locked}
          onChange={(event) =>
            setFrequency(event.target.value as RecurrenceFrequency | '')
          }
        >
          <option value="">반복 안 함</option>
          {RECURRENCE_FREQUENCIES.map((value) => (
            <option key={value} value={value}>
              {RECURRENCE_FREQUENCY_LABEL[value]}
            </option>
          ))}
        </SelectField>
        {frequency && (
          <TextField
            label="간격"
            type="number"
            min={1}
            max={99}
            value={interval}
            onChange={(event) => setRepeatInterval(Number(event.target.value))}
            disabled={locked}
          />
        )}
      </div>

      {frequency === 'WEEKLY' && (
        <Field label="반복할 요일 (고르지 않으면 시작 요일)">
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((day) => (
              <ToggleChip
                key={day}
                selected={byDay.includes(day)}
                disabled={locked}
                onClick={() =>
                  setByDay((prev) =>
                    prev.includes(day)
                      ? prev.filter((value) => value !== day)
                      : [...prev, day],
                  )
                }
              >
                {WEEKDAY_LABEL[day]}
              </ToggleChip>
            ))}
          </div>
        </Field>
      )}

      {frequency && (
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <SelectField
            label="반복 끝"
            value={recurrenceEnd}
            disabled={locked}
            onChange={(event) =>
              setRecurrenceEnd(event.target.value as RecurrenceEnd)
            }
          >
            <option value="never">끝나지 않음</option>
            <option value="count">횟수</option>
            <option value="until">날짜</option>
          </SelectField>
          {recurrenceEnd === 'count' && (
            <TextField
              label="횟수"
              type="number"
              min={1}
              max={1000}
              value={count}
              onChange={(event) => setCount(Number(event.target.value))}
              disabled={locked}
            />
          )}
          {recurrenceEnd === 'until' && (
            <TextField
              label="마지막 날"
              type="date"
              value={until ? toDateValue(until) : ''}
              onChange={(event) => {
                const iso = fromDateValue(event.target.value, true);
                setUntil(iso ? new Date(iso) : null);
              }}
              disabled={locked}
            />
          )}
        </div>
      )}

      <Field label={`알림 (최대 ${MAX_REMINDERS}개)`}>
        <div className="flex flex-wrap gap-1.5">
          {REMINDER_MINUTES.map((minutes) => {
            const selected = reminders.includes(minutes);
            return (
              <ToggleChip
                key={minutes}
                selected={selected}
                disabled={
                  locked || (!selected && reminders.length >= MAX_REMINDERS)
                }
                onClick={() =>
                  setReminders((prev) =>
                    selected
                      ? prev.filter((value) => value !== minutes)
                      : [...prev, minutes],
                  )
                }
              >
                {REMINDER_LABEL[minutes]}
              </ToggleChip>
            );
          })}
        </div>
      </Field>

      {memberIds.length > 0 && (
        <Field label="참석자">
          <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
            {memberIds.map((userId) => (
              <MemberChip
                key={userId}
                userId={userId}
                selected={attendees.includes(userId)}
                disabled={locked}
                onToggle={() =>
                  setAttendees((prev) =>
                    prev.includes(userId)
                      ? prev.filter((value) => value !== userId)
                      : [...prev, userId],
                  )
                }
              />
            ))}
          </div>
        </Field>
      )}

      {limited && (
        <p className="typography-subtext-small text-on-surface-variant">
          이 일정만 바꿀 때는 제목, 설명, 시각만 바꿀 수 있어요.
        </p>
      )}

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
