'use client';

import {
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { IconButton, SendIcon } from '@team-cowork/design-system';

import { cn } from '@/shared/lib/cn';

export interface MessageComposerProps {
  value: string;
  onChange: (value: string) => void;
  textareaRef?: Ref<HTMLTextAreaElement>;
  onSend: () => void;
  placeholder?: string;
  leading?: ReactNode;
  /** 전송 버튼 앞에 둘 버튼(예: 예약 전송) */
  actions?: ReactNode;
  /** 입력란 위, 박스 안에 보여줄 전송 전 첨부 */
  attachments?: ReactNode;
  onPasteFiles?: (files: File[]) => void;
  /** 입력이 비어 있어도 전송할 수 있는지(예: 첨부만 보내기) */
  canSendEmpty?: boolean;
  /** 첨부 업로드 중처럼 잠시 전송을 막아야 할 때 */
  sendDisabled?: boolean;
  /** 전송을 막은 이유. 전송 버튼에 마우스를 올리거나 스크린 리더로 읽을 때 알려준다. */
  sendDisabledReason?: string;
  className?: string;
}

export function MessageComposer({
  value,
  onChange,
  textareaRef,
  onSend,
  placeholder = '메시지를 입력하세요. Markdown 지원',
  leading,
  actions,
  attachments,
  onPasteFiles,
  canSendEmpty = false,
  sendDisabled = false,
  sendDisabledReason,
  className,
}: MessageComposerProps) {
  const canSend = !sendDisabled && (canSendEmpty || value.trim().length > 0);
  const reason = sendDisabled ? sendDisabledReason : undefined;

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      if (e.nativeEvent.isComposing) return;
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onPasteFiles || e.clipboardData.getData('text/plain')) return;
    const pastedAt = Date.now();
    const files = Array.from(e.clipboardData.files)
      .filter((file) => file.size > 0)
      .map((file, i) =>
        file.name === 'image.png'
          ? new File([file], `붙여넣은 이미지 ${pastedAt}-${i}.png`, {
              type: file.type,
            })
          : file,
      );
    if (files.length === 0) return;
    e.preventDefault();
    onPasteFiles(files);
  };

  return (
    <div
      className={cn(
        'pixel-frame flex flex-col gap-3 p-4 pixel-face-surface focus-within:pixel-line-primary',
        className,
      )}
    >
      {attachments}
      <div className="flex items-center gap-3">
        {leading && <span className="shrink-0">{leading}</span>}
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={placeholder}
          className="max-h-32 min-w-0 flex-1 resize-none bg-transparent py-2.5 typography-subtext-large text-on-surface placeholder:text-on-surface-variant focus:outline-none"
        />
        {actions}
        <IconButton
          size="M"
          variant="fill"
          aria-label={reason ? `전송 (${reason})` : '전송'}
          title={reason}
          disabled={!canSend}
          onClick={onSend}
          className="shrink-0 pixel-notch"
        >
          <SendIcon />
        </IconButton>
      </div>
    </div>
  );
}
