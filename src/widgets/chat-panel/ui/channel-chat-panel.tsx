'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { type FallbackProps } from 'react-error-boundary';

import {
  Button,
  CloseIcon,
  ErrorState,
  IconButton,
  LoadingPane,
} from '@team-cowork/design-system';

import { isHttpStatus } from '@/shared/api/http-error';
import { messageQueries } from '@/entities/message/api/message-queries';
import {
  findInPages,
  toMentionedMessage,
} from '@/entities/message/lib/message-pages';
import { type Message } from '@/entities/message/model/message';
import { useChannelMessageEvents } from '@/entities/message/model/use-channel-message-events';
import { MessageQuote } from '@/entities/message/ui/message-quote';
import { useMarkChannelRead } from '@/features/channel-read/model/use-mark-channel-read';
import { useAttachmentUploads } from '@/features/message-attachment/model/use-attachment-uploads';
import { AttachmentDrafts } from '@/features/message-attachment/ui/attachment-drafts';
import { useSlashCommand } from '@/features/message-command/model/use-slash-command';
import { ScheduleMessageButton } from '@/features/message-schedule/ui/schedule-message-button';
import { useSendMessage } from '@/features/message-send/model/use-send-message';
import { useTyping } from '@/features/typing-indicator/model/use-typing';
import { TypingIndicator } from '@/features/typing-indicator/ui/typing-indicator';
import { ChatPanel } from '@/widgets/chat-panel/ui/chat-panel';
import { cn } from '@/shared/lib/cn';
import { QueryBoundary } from '@/shared/ui/query-boundary';

export interface ChannelMessageListSlotProps {
  messages: Message[];
  onSelectMessage?: (message: Message) => void;
  onRetryMessage: (message: Message) => void;
  onReplyMessage: (message: Message) => void;
  hasOlder: boolean;
  isLoadingOlder: boolean;
  onLoadOlder: () => void;
}

export interface ChannelChatPanelProps {
  renderMessageList: (props: ChannelMessageListSlotProps) => ReactNode;
  channelId: number;
  /** 프로젝트 채널이면 `/issue 제목`으로 GitHub 이슈를 만들 수 있다 */
  projectId?: number | null;
  placeholder?: string;
  onSelectMessage?: (message: Message) => void;
  className?: string;
}

function ChannelChatError({ error, resetErrorBoundary }: FallbackProps) {
  const isForbidden = isHttpStatus(error, 403);

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <ErrorState
        title={
          isForbidden
            ? '이 대화를 볼 권한이 없습니다'
            : '메시지를 불러오지 못했습니다'
        }
        description={
          isForbidden
            ? '채널 멤버만 메시지를 볼 수 있어요'
            : '잠시 후 다시 시도해 주세요'
        }
        action={
          !isForbidden && (
            <Button size="S" variant="weak" onClick={resetErrorBoundary}>
              다시 시도
            </Button>
          )
        }
      />
    </div>
  );
}

/**
 * 채널(DM 포함)의 메시지를 불러오고 실시간 이벤트를 구독하는 채팅 본문.
 */
export function ChannelChatPanel({
  channelId,
  ...props
}: ChannelChatPanelProps) {
  useChannelMessageEvents(channelId);

  return (
    <QueryBoundary
      loadingFallback={
        <div className="flex flex-1 items-center justify-center p-6">
          <LoadingPane label="메시지를 불러오는 중…" />
        </div>
      }
      errorFallback={ChannelChatError}
      resetKeys={[channelId]}
    >
      <ChannelChatBody key={channelId} channelId={channelId} {...props} />
    </QueryBoundary>
  );
}

const COMMAND_STATUS_TEXT = {
  pending: 'GitHub 이슈 생성을 요청하는 중…',
  success: 'GitHub 이슈 생성을 요청했어요. 결과는 채널 메시지로 알려드려요.',
  error:
    'GitHub 이슈를 만들지 못했어요. 프로젝트에 저장소가 연결돼 있는지 확인해 주세요.',
} as const;

const UPLOADING_HINT =
  '파일을 올리는 중이에요. 업로드가 끝나면 보낼 수 있어요.';

const COMMAND_PROBLEM_TEXT = {
  noProject: '/issue는 프로젝트에 속한 채널에서만 쓸 수 있어요.',
  noTitle: '/issue 뒤에 이슈 제목을 적어 주세요.',
} as const;

function ChannelChatBody({
  channelId,
  projectId = null,
  placeholder,
  renderMessageList,
  onSelectMessage,
  className,
}: ChannelChatPanelProps) {
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useSuspenseInfiniteQuery(messageQueries.byChannel(channelId));
  const { send, retry } = useSendMessage(channelId);
  const attachments = useAttachmentUploads(channelId);
  const command = useSlashCommand(channelId, projectId);
  const typing = useTyping(channelId);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const [replyTarget, setReplyTarget] = useState<{ messageId: string }>();
  const replyTo = replyTarget && findInPages(data, replyTarget.messageId);

  useEffect(() => {
    if (replyTarget) composerRef.current?.focus();
  }, [replyTarget]);

  // 페이지와 페이지 안의 메시지 모두 최신순이라 뒤집어 오래된 순으로 그린다.
  const messages = data.pages.flat().reverse();

  // 전송 중인 내 메시지는 서버 ID가 없으므로 확정된 마지막 메시지까지 읽음 처리한다.
  useMarkChannelRead(
    channelId,
    messages.findLast((message) => message.sendStatus === undefined)?._id,
  );

  return (
    <ChatPanel
      messageList={renderMessageList({
        messages,
        onSelectMessage,
        onRetryMessage: retry,
        onReplyMessage: (message) => setReplyTarget({ messageId: message._id }),
        hasOlder: hasNextPage,
        isLoadingOlder: isFetchingNextPage,
        onLoadOlder: () => void fetchNextPage(),
      })}
      onDraftChange={(value) => {
        if (value.trim().length > 0) typing.notify();
        else typing.stop();
      }}
      onSendMessage={(content) => {
        typing.stop();
        if (attachments.confirmedFiles.length === 0) {
          const result = command.run(content);
          // 보낼 수 없는 커맨드는 일반 메시지로 보내지 않고 입력을 남겨 고칠 수 있게 한다.
          if (result === 'invalid') return false;
          if (result === 'sent') {
            setReplyTarget(undefined);
            return;
          }
        }

        command.reset();
        send(content, attachments.confirmedFiles, { replyTo });
        setReplyTarget(undefined);
        // 실패한 첨부는 조용히 버리지 않고 이유와 함께 남겨 다시 올리거나 지울 수 있게 한다
        attachments.clearSent();
      }}
      onAttachFiles={attachments.add}
      composerRef={composerRef}
      renderComposerActions={(draft) => (
        <ScheduleMessageButton
          channelId={channelId}
          draft={draft.value}
          onScheduled={draft.clear}
          // 첨부·답장은 예약 API가 받지 않거나 화면 상태라 일반 전송으로만 보낸다.
          disabled={attachments.confirmedFiles.length > 0 || !!replyTo}
          disabledReason={
            attachments.confirmedFiles.length > 0
              ? '첨부가 있는 메시지는 예약할 수 없어요'
              : replyTo
                ? '답장은 예약할 수 없어요'
                : undefined
          }
        />
      )}
      composerStatus={
        <>
          <TypingIndicator userIds={typing.typingUserIds} />
          {replyTo && (
            <div className="flex items-center gap-2 px-1">
              <span className="shrink-0 typography-label-x-small text-primary">
                답장
              </span>
              <MessageQuote
                mentioned={toMentionedMessage(replyTo)}
                className="flex-1"
              />
              <IconButton
                aria-label="답장 취소"
                size="S"
                variant="clear"
                onClick={() => setReplyTarget(undefined)}
              >
                <CloseIcon />
              </IconButton>
            </div>
          )}
          {command.problem && (
            <p
              role="status"
              className="px-1 typography-subtext-medium text-error"
            >
              {COMMAND_PROBLEM_TEXT[command.problem]}
            </p>
          )}
          {command.status !== 'idle' && (
            <p
              role="status"
              className={cn(
                'px-1 typography-subtext-medium',
                command.status === 'error'
                  ? 'text-error'
                  : 'text-on-surface-variant',
              )}
            >
              {COMMAND_STATUS_TEXT[command.status]}
            </p>
          )}
        </>
      }
      attachmentDrafts={
        <AttachmentDrafts
          uploads={attachments.uploads}
          onRemove={attachments.remove}
          onRetry={attachments.retry}
          onToggleSpoiler={attachments.toggleSpoiler}
        />
      }
      canSendEmpty={attachments.confirmedFiles.length > 0}
      sendDisabled={attachments.isUploading}
      sendDisabledReason={UPLOADING_HINT}
      placeholder={placeholder}
      className={className}
    />
  );
}
