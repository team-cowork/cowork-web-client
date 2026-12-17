import { type ReactNode } from 'react';

import { CloseIcon } from '@team-cowork/design-system';

import { cn } from '@/shared/lib/cn';
import { getFileKind } from '@/shared/lib/file-kind';
import { FileTypeIcon } from '@/shared/ui/icons/file-type-icon';

export interface AttachmentCardProps {
  name: string;
  meta?: string;
  icon?: ReactNode;
  onRemove?: () => void;
  className?: string;
}

export function AttachmentCard({
  name,
  meta,
  icon,
  onRemove,
  className,
}: AttachmentCardProps) {
  return (
    <div
      className={cn(
        'pixel-frame flex items-center gap-[14px] p-[14px] pixel-face-surface',
        className,
      )}
    >
      <span className="flex size-12 shrink-0 items-center justify-center bg-secondary-container text-on-secondary-container pixel-notch [&_svg]:size-6">
        {icon ?? <FileTypeIcon kind={getFileKind(name)} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate typography-label-small text-on-surface">
          {name}
        </p>
        {meta && (
          <p className="typography-subtext-medium text-on-surface-variant">
            {meta}
          </p>
        )}
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="첨부 삭제"
          className="shrink-0 cursor-pointer p-1 text-on-surface-variant pixel-notch hover:bg-surface-variant hover:text-on-surface"
        >
          <CloseIcon className="size-4" />
        </button>
      )}
    </div>
  );
}
