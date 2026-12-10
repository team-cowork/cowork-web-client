import { type ReactNode } from 'react';

import { StatusBear } from '@team-cowork/design-system';

import { USER_STATUS_LABEL, type UserStatus } from '@/entities/user/model/user';
import { cn } from '@/shared/lib/cn';

export interface UserStatusLabelProps {
  status: UserStatus;
  /** 상태 이름 대신 보일 글. 상태 메시지나 인원 수를 붙일 때 쓴다. */
  children?: ReactNode;
  /** 글이 길면 말줄임 대신 여러 줄로 보인다. */
  wrap?: boolean;
  className?: string;
}

/**
 * 상태 이름 앞에 상태 곰돌이를 붙인다.
 * 곰돌이는 디자인 시스템의 목록 크기인 32px로만 쓰고, 언제나 상태 이름과 함께 나온다.
 * 곰돌이가 상태를 보여 주므로 함께 놓는 아바타는 showStatus={false}로 점을 끈다.
 */
export function UserStatusLabel({
  status,
  children,
  wrap = false,
  className,
}: UserStatusLabelProps) {
  return (
    <span
      className={cn(
        'flex min-w-0 gap-2',
        wrap ? 'items-start' : 'items-center',
        className,
      )}
    >
      <StatusBear status={status} size={32} decorative className="shrink-0" />
      <span
        className={cn('min-w-0', wrap ? 'self-center break-words' : 'truncate')}
      >
        {children ?? USER_STATUS_LABEL[status]}
      </span>
    </span>
  );
}
