'use client';

import { useEffect, useState } from 'react';

import { CopyIcon, useToast } from '@team-cowork/design-system';

import { cn } from '@/shared/lib/cn';
import { SUCCESS_TOAST } from '@/shared/ui/toast-presets';

export interface CopyFieldProps {
  value: string;
  /** 복사 버튼의 스크린 리더 이름. 예: `토큰 복사` */
  label: string;
  /** 복사한 뒤 띄울 안내 */
  copiedMessage?: string;
  /** 토큰처럼 긴 값은 줄바꿈해 모두 보여준다. */
  wrap?: boolean;
  className?: string;
}

/** 한 번만 보여주는 토큰·주소를 복사할 수 있게 보여준다. */
export function CopyField({
  value,
  label,
  copiedMessage = '복사했어요.',
  wrap = false,
  className,
}: CopyFieldProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast(copiedMessage, SUCCESS_TOAST);
    } catch {
      toast('복사하지 못했어요. 직접 선택해 복사해 주세요.');
    }
  };

  return (
    <div
      className={cn(
        'flex items-center gap-2 bg-surface-container px-3 py-2.5 pixel-notch',
        className,
      )}
    >
      <code
        className={cn(
          'min-w-0 flex-1 typography-subtext-medium font-mono text-on-surface select-all',
          wrap ? 'break-all' : 'truncate',
        )}
      >
        {value}
      </code>
      <button
        type="button"
        aria-label={label}
        onClick={() => void handleCopy()}
        className="flex shrink-0 cursor-pointer items-center gap-1 text-on-surface-variant hover:text-on-surface"
      >
        <CopyIcon size={16} />
        <span className="typography-subtext-medium">
          {copied ? '복사됨' : '복사'}
        </span>
      </button>
    </div>
  );
}
