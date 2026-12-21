'use client';

import { type ReactNode, type Ref, useRef } from 'react';

import { useFileDrop } from '@/features/message-composer/model/use-file-drop';
import { useMessageDraft } from '@/features/message-composer/model/use-message-draft';
import { AttachButton } from '@/features/message-composer/ui/attach-button';
import { FileDropOverlay } from '@/features/message-composer/ui/file-drop-overlay';
import { MessageComposer } from '@/features/message-composer/ui/message-composer';
import { cn } from '@/shared/lib/cn';

export interface ChatPanelProps {
  messageList: ReactNode;
  /** `false`를 돌려주면 입력값을 비우지 않는다 */
  onSendMessage: (content: string) => boolean | void;
  /** 입력값이 바뀔 때마다 불린다(예: 입력 중 알림) */
  onDraftChange?: (value: string) => void;
  placeholder?: string;
  /** 없으면 첨부 버튼을 비활성화한다 */
  onAttachFiles?: (files: Iterable<File>) => void;
  /** 컴포저 위에 보여줄 상태(예: 입력 중 표시, 커맨드 안내) */
  composerStatus?: ReactNode;
  /** 컴포저 안, 입력란 위에 보여줄 전송 전 첨부 */
  attachmentDrafts?: ReactNode;
  /** 첨부만으로도 보낼 수 있는지 */
  canSendEmpty?: boolean;
  /** 첨부 업로드 중처럼 잠시 전송을 막아야 할 때 */
  sendDisabled?: boolean;
  /** 전송을 막은 이유. 전송 버튼에서 알려준다. */
  sendDisabledReason?: string;
  composerRef?: Ref<HTMLTextAreaElement>;
  /** 전송 버튼 앞에 둘 버튼. 지금 입력값과 입력값을 비우는 함수를 받는다(예: 예약 전송). */
  renderComposerActions?: (draft: {
    value: string;
    clear: () => void;
  }) => ReactNode;
  className?: string;
}

/**
 * 메시지 목록과 컴포저를 묶은 채팅 본문.
 * 채널·DM·스레드 등 대화가 필요한 화면이라면 어디서든 그대로 사용한다.
 */
export function ChatPanel({
  messageList,
  onSendMessage,
  onDraftChange,
  placeholder,
  onAttachFiles,
  composerStatus,
  attachmentDrafts,
  canSendEmpty = false,
  sendDisabled = false,
  sendDisabledReason,
  composerRef,
  renderComposerActions,
  className,
}: ChatPanelProps) {
  const draft = useMessageDraft({
    onSubmit: onSendMessage,
    allowEmpty: canSendEmpty,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { dragging, dropHandlers } = useFileDrop(onAttachFiles);

  return (
    <div
      className={cn('relative flex min-h-0 flex-1 flex-col', className)}
      {...dropHandlers}
    >
      {messageList}

      <div className="flex shrink-0 flex-col gap-2 px-4 pb-6">
        {composerStatus}
        <MessageComposer
          value={draft.value}
          textareaRef={composerRef}
          onChange={(value) => {
            draft.onChange(value);
            onDraftChange?.(value);
          }}
          onSend={draft.onSend}
          placeholder={placeholder}
          attachments={attachmentDrafts}
          onPasteFiles={onAttachFiles}
          canSendEmpty={canSendEmpty}
          sendDisabled={sendDisabled}
          sendDisabledReason={sendDisabledReason}
          actions={renderComposerActions?.({
            value: draft.value,
            clear: () => {
              draft.onChange('');
              onDraftChange?.('');
            },
          })}
          leading={
            <AttachButton
              onClick={onAttachFiles && (() => fileInputRef.current?.click())}
            />
          }
        />
        {onAttachFiles && (
          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            onChange={(event) => {
              if (event.target.files?.length) {
                onAttachFiles(event.target.files);
              }
              // 같은 파일을 다시 골라도 change가 일어나도록 비운다.
              event.target.value = '';
            }}
          />
        )}
      </div>

      {dragging && <FileDropOverlay />}
    </div>
  );
}
