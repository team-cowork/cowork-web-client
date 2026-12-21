'use client';

import { useState } from 'react';

import { useQuery, useSuspenseQuery } from '@tanstack/react-query';

import {
  Badge,
  Button,
  Dialog,
  EmptyState,
  Modal,
} from '@team-cowork/design-system';

import {
  useDeleteScheduledMessage,
  useUpdateScheduledMessage,
} from '@/features/message-schedule/model/use-scheduled-message-mutations';
import { ScheduleMessageForm } from '@/features/message-schedule/ui/schedule-message-form';
import { channelQueries } from '@/entities/channel/api/channel-queries';
import { scheduledMessageQueries } from '@/entities/scheduled-message/api/scheduled-message-queries';
import {
  SCHEDULED_MESSAGE_FAILURE_LABEL,
  SCHEDULED_MESSAGE_STATUS_LABEL,
  type ScheduledMessage,
  isEditableScheduledMessage,
} from '@/entities/scheduled-message/model/scheduled-message';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDateTime } from '@/shared/lib/date-time-local';

function ChannelName({ channelId }: { channelId: number }) {
  const { data: channel } = useQuery(channelQueries.detail(channelId));
  if (!channel) return <>채널 #{channelId}</>;

  return <>{channel.type === 'DM' ? 'DM' : `# ${channel.name}`}</>;
}

function ScheduledMessageRow({
  message,
  fetchedAt,
  onEdit,
  onDelete,
}: {
  message: ScheduledMessage;
  /** 목록을 받은 시각. 보낼 시각이 지났는지 이 시각으로 판단한다. */
  fetchedAt: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const failed = message.status === 'FAILED';
  // 서버가 발송을 처리하기 직전이라 아직 PENDING으로 온 예약은 곧 목록에서 빠진다.
  const due =
    message.status === 'PENDING' &&
    new Date(message.scheduledAt).getTime() <= fetchedAt;
  const editable = isEditableScheduledMessage(message) && !due;

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center gap-2 typography-subtext-medium text-on-surface-variant">
        <Badge color={failed ? 'red' : due ? 'amber' : 'neutral'}>
          {due
            ? SCHEDULED_MESSAGE_STATUS_LABEL.DISPATCHING
            : SCHEDULED_MESSAGE_STATUS_LABEL[message.status]}
        </Badge>
        <span>{formatDateTime(message.scheduledAt)}</span>
        <span aria-hidden>·</span>
        <span className="truncate">
          <ChannelName channelId={message.channelId} />
        </span>
      </div>
      <p className="line-clamp-3 typography-subtext-large whitespace-pre-wrap text-on-surface">
        {message.content}
      </p>
      {message.attachments.length > 0 && (
        <p className="typography-subtext-small text-on-surface-variant">
          첨부 {message.attachments.length}개
        </p>
      )}
      {failed && message.failureReason && (
        <p className="typography-subtext-medium text-error">
          {SCHEDULED_MESSAGE_FAILURE_LABEL[message.failureReason]}
        </p>
      )}
      <div className="flex gap-1.5">
        {editable && (
          <Button
            type="button"
            size="S"
            variant="weak"
            color="neutral"
            onClick={onEdit}
          >
            수정
          </Button>
        )}
        {(editable || failed) && (
          <Button
            type="button"
            size="S"
            variant="weak"
            color={failed ? 'neutral' : 'danger'}
            onClick={onDelete}
          >
            {failed ? '목록에서 지우기' : '예약 취소'}
          </Button>
        )}
      </div>
    </li>
  );
}

/** 내가 예약한 메시지. 대기 중인 예약과 최근 30일 안에 실패한 예약을 보여준다. */
export function ScheduledMessageList() {
  const { data: messages, dataUpdatedAt } = useSuspenseQuery(
    scheduledMessageQueries.mine(),
  );
  const [editing, setEditing] = useState<ScheduledMessage | null>(null);
  const [deleting, setDeleting] = useState<ScheduledMessage | null>(null);
  const update = useUpdateScheduledMessage();
  const remove = useDeleteScheduledMessage();

  const closeEdit = () => {
    setEditing(null);
    update.reset();
  };
  const closeDelete = () => {
    setDeleting(null);
    remove.reset();
  };

  if (messages.length === 0) {
    return (
      <EmptyState
        title="예약한 메시지가 없어요"
        description="메시지 입력란의 시계 버튼으로 보낼 시각을 정할 수 있어요."
      />
    );
  }

  return (
    <>
      <ul className="flex flex-col divide-y divide-outline-variant">
        {messages.map((message) => (
          <ScheduledMessageRow
            key={message.id}
            message={message}
            fetchedAt={dataUpdatedAt}
            onEdit={() => setEditing(message)}
            onDelete={() => setDeleting(message)}
          />
        ))}
      </ul>

      <Modal
        open={editing !== null}
        onClose={closeEdit}
        title="예약 메시지 수정"
        className="w-[480px]"
      >
        {editing && (
          <ScheduleMessageForm
            initialContent={editing.content}
            initialScheduledAt={editing.scheduledAt}
            submitLabel="저장"
            pending={update.isPending}
            error={
              update.error &&
              getHttpErrorMessage(update.error, '저장하지 못했어요.')
            }
            onCancel={closeEdit}
            onSubmit={(values) =>
              update.mutate(
                { id: editing.id, ...values },
                { onSuccess: closeEdit },
              )
            }
          />
        )}
      </Modal>

      <Dialog
        open={deleting !== null}
        onClose={closeDelete}
        tone={deleting?.status === 'FAILED' ? 'default' : 'danger'}
        title={
          deleting?.status === 'FAILED'
            ? '실패한 예약을 목록에서 지울까요?'
            : '예약을 취소할까요?'
        }
        description={
          remove.error
            ? getHttpErrorMessage(remove.error, '처리하지 못했어요.')
            : '취소한 예약은 되돌릴 수 없어요.'
        }
      >
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={remove.isPending}
          onClick={closeDelete}
        >
          닫기
        </Button>
        <Button
          type="button"
          color="danger"
          disabled={remove.isPending}
          onClick={() =>
            deleting && remove.mutate(deleting.id, { onSuccess: closeDelete })
          }
        >
          {deleting?.status === 'FAILED' ? '지우기' : '예약 취소'}
        </Button>
      </Dialog>
    </>
  );
}
