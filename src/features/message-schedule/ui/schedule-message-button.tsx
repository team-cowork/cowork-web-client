'use client';

import { useState } from 'react';

import {
  HistoryIcon,
  IconButton,
  Modal,
  useToast,
} from '@team-cowork/design-system';

import {
  newClientMessageId,
  useCreateScheduledMessage,
} from '@/features/message-schedule/model/use-scheduled-message-mutations';
import { ScheduleMessageForm } from '@/features/message-schedule/ui/schedule-message-form';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDateTime } from '@/shared/lib/date-time-local';
import { SUCCESS_TOAST } from '@/shared/ui/toast-presets';

export interface ScheduleMessageButtonProps {
  channelId: number;
  /** 지금 입력란에 적힌 글. 예약 폼의 처음 내용으로 쓴다. */
  draft: string;
  /** 예약에 성공하면 입력란을 비운다. */
  onScheduled: () => void;
  disabled?: boolean;
  /** 예약할 수 없는 이유 */
  disabledReason?: string;
}

/** 입력한 메시지를 바로 보내지 않고 정한 시각에 보내도록 예약한다. */
export function ScheduleMessageButton({
  channelId,
  draft,
  onScheduled,
  disabled = false,
  disabledReason,
}: ScheduleMessageButtonProps) {
  const [open, setOpen] = useState(false);
  const [clientMessageId, setClientMessageId] = useState(newClientMessageId);
  const create = useCreateScheduledMessage(channelId);
  const { toast } = useToast();

  const close = () => {
    setOpen(false);
    create.reset();
  };

  return (
    <>
      <IconButton
        size="M"
        variant="clear"
        aria-label={
          disabledReason ? `예약 전송 (${disabledReason})` : '예약 전송'
        }
        title={disabledReason ?? '예약 전송'}
        disabled={disabled}
        onClick={() => {
          setClientMessageId(newClientMessageId());
          setOpen(true);
        }}
        className="shrink-0 text-on-surface-variant hover:text-on-surface"
      >
        <HistoryIcon />
      </IconButton>

      <Modal
        open={open}
        onClose={close}
        title="메시지 예약"
        className="w-[480px]"
      >
        {open && (
          <ScheduleMessageForm
            initialContent={draft}
            submitLabel="예약하기"
            pending={create.isPending}
            error={
              create.error &&
              getHttpErrorMessage(create.error, '예약하지 못했어요.')
            }
            onCancel={close}
            onSubmit={(values) =>
              create.mutate(
                { ...values, clientMessageId },
                {
                  onSuccess: (scheduled) => {
                    close();
                    onScheduled();
                    toast(
                      `${formatDateTime(scheduled.scheduledAt)}에 보내도록 예약했어요.`,
                      SUCCESS_TOAST,
                    );
                  },
                },
              )
            }
          />
        )}
      </Modal>
    </>
  );
}
