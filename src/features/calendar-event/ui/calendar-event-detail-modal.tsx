'use client';

import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
  Badge,
  Button,
  Dialog,
  LoadingPane,
  Modal,
  SegmentedControl,
} from '@team-cowork/design-system';

import {
  useDeleteCalendarEvent,
  useUpdateCalendarEvent,
} from '@/features/calendar-event/model/use-calendar-event-mutations';
import {
  CalendarEventForm,
  type CalendarEventFormInitial,
} from '@/features/calendar-event/ui/calendar-event-form';
import { calendarQueries } from '@/entities/calendar/api/calendar-queries';
import { formatOccurrenceTime } from '@/entities/calendar/lib/month-grid';
import {
  type CalendarEvent,
  type CalendarOccurrence,
  type CalendarOwner,
  RECURRENCE_SCOPE_LABEL,
  REMINDER_LABEL,
  type RecurrenceScope,
  occurrenceOwner,
} from '@/entities/calendar/model/calendar';
import { userQueries } from '@/entities/user/api/user-queries';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDate } from '@/shared/lib/format-date';

const SCOPES: RecurrenceScope[] = ['THIS', 'FOLLOWING', 'ALL'];

function AttendeeName({ userId }: { userId: number }) {
  const { data: user } = useQuery(userQueries.detail(userId));
  return <>{user ? (user.nickname ?? user.name) : `#${userId}`}</>;
}

function ScopePicker({
  value,
  onChange,
}: {
  value: RecurrenceScope;
  onChange: (scope: RecurrenceScope) => void;
}) {
  return (
    <SegmentedControl
      options={SCOPES.map((scope) => ({
        label: RECURRENCE_SCOPE_LABEL[scope],
        value: scope,
      }))}
      value={value}
      onChange={onChange}
    />
  );
}

/** 수정 폼의 처음 값. 전체를 바꿀 때만 첫 발생분의 시각을 쓴다. */
function formInitial(
  occurrence: CalendarOccurrence,
  event: CalendarEvent | undefined,
  scope: RecurrenceScope,
): CalendarEventFormInitial {
  const useOriginalTime = scope === 'ALL' && event;

  return {
    title: occurrence.title,
    description: occurrence.description ?? '',
    allDay: occurrence.allDay,
    startAt: useOriginalTime ? event.startAt : occurrence.startAt,
    endAt: useOriginalTime ? event.endAt : occurrence.endAt,
    categoryId: (event?.category ?? occurrence.category)?.id ?? null,
    attendeeUserIds: event?.attendeeUserIds ?? occurrence.attendeeUserIds,
    reminderMinutes: event?.reminderMinutes ?? occurrence.reminderMinutes,
    recurrence: event?.recurrence ?? null,
  };
}

export interface CalendarEventDetailModalProps {
  /** 캘린더 화면의 주인. 팀 캘린더의 프로젝트 일정은 프로젝트로 바꿔 저장한다. */
  owner: CalendarOwner;
  teamId: number;
  occurrence: CalendarOccurrence | null;
  onClose: () => void;
}

export function CalendarEventDetailModal({
  owner,
  teamId,
  occurrence,
  onClose,
}: CalendarEventDetailModalProps) {
  return (
    <Modal
      open={occurrence !== null}
      onClose={onClose}
      title={occurrence?.title ?? '일정'}
      className="w-[560px]"
    >
      {occurrence && (
        <EventDetail
          key={`${occurrence.eventId}-${occurrence.originalStartAt}`}
          owner={occurrenceOwner(owner, occurrence)}
          teamId={teamId}
          occurrence={occurrence}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}

function EventDetail({
  owner,
  teamId,
  occurrence,
  onClose,
}: {
  owner: CalendarOwner;
  teamId: number;
  occurrence: CalendarOccurrence;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [scope, setScope] = useState<RecurrenceScope>('THIS');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { data: event, isLoading } = useQuery({
    ...calendarQueries.event(owner, occurrence.eventId),
    enabled: mode === 'edit',
  });
  const update = useUpdateCalendarEvent(owner, occurrence.eventId);
  const remove = useDeleteCalendarEvent(owner, occurrence.eventId);

  const target = (picked: RecurrenceScope) => ({
    scope: occurrence.recurring ? picked : 'ALL',
    ...(occurrence.recurring &&
      picked !== 'ALL' && { occurrenceStartAt: occurrence.originalStartAt }),
  });

  if (mode === 'edit') {
    return (
      <div className="flex flex-col gap-4">
        {occurrence.recurring && (
          <ScopePicker value={scope} onChange={setScope} />
        )}
        {isLoading ? (
          <LoadingPane label="일정을 불러오는 중" />
        ) : (
          <CalendarEventForm
            key={scope}
            owner={owner}
            teamId={teamId}
            initial={formInitial(occurrence, event, scope)}
            limited={occurrence.recurring && scope === 'THIS'}
            submitLabel="저장"
            pending={update.isPending}
            error={
              update.error &&
              getHttpErrorMessage(update.error, '저장하지 못했어요.')
            }
            onCancel={() => {
              setMode('view');
              update.reset();
            }}
            onSubmit={(input) =>
              update.mutate(
                { input, target: target(scope) },
                { onSuccess: onClose },
              )
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="typography-subtext-large text-on-surface">
          {formatDate(occurrence.startAt)} · {formatOccurrenceTime(occurrence)}
        </span>
        {occurrence.recurring && <Badge color="neutral">반복</Badge>}
        {occurrence.source === 'PROJECT' && (
          <Badge color="bear">프로젝트 일정</Badge>
        )}
        {occurrence.category && (
          <span className="inline-flex items-center gap-1.5 typography-subtext-medium text-on-surface-variant">
            <span
              aria-hidden
              className="size-2.5 pixel-notch-xs"
              style={{ backgroundColor: occurrence.category.colorHex }}
            />
            {occurrence.category.name}
          </span>
        )}
      </div>

      {occurrence.description && (
        <p className="typography-subtext-large whitespace-pre-wrap text-on-surface">
          {occurrence.description}
        </p>
      )}

      {occurrence.attendeeUserIds.length > 0 && (
        <p className="typography-subtext-medium text-on-surface-variant">
          참석자{' '}
          {occurrence.attendeeUserIds.map((userId, index) => (
            <span key={userId}>
              {index > 0 && ', '}
              <AttendeeName userId={userId} />
            </span>
          ))}
        </p>
      )}

      {occurrence.reminderMinutes.length > 0 && (
        <p className="typography-subtext-medium text-on-surface-variant">
          알림{' '}
          {occurrence.reminderMinutes
            .map(
              (minutes) =>
                REMINDER_LABEL[minutes as keyof typeof REMINDER_LABEL] ??
                `${minutes}분 전`,
            )
            .join(', ')}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="weak"
          color="danger"
          onClick={() => setDeleteOpen(true)}
        >
          삭제
        </Button>
        <Button type="button" onClick={() => setMode('edit')}>
          수정
        </Button>
      </div>

      <Dialog
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          remove.reset();
        }}
        tone="danger"
        title="일정을 삭제할까요?"
        description={
          remove.error
            ? getHttpErrorMessage(remove.error, '삭제하지 못했어요.')
            : '삭제한 일정은 되돌릴 수 없어요.'
        }
      >
        <div className="flex w-full flex-col gap-3">
          {occurrence.recurring && (
            <ScopePicker value={scope} onChange={setScope} />
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="weak"
              color="neutral"
              disabled={remove.isPending}
              onClick={() => setDeleteOpen(false)}
            >
              취소
            </Button>
            <Button
              type="button"
              color="danger"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutate(target(scope), { onSuccess: onClose })
              }
            >
              삭제
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
