'use client';

import { type ReactNode } from 'react';

import { MoreIcon, PinIcon, SearchIcon } from '@team-cowork/design-system';

import {
  USER_STATUS_LABEL,
  resolveUserStatus,
  type User,
} from '@/entities/user/model/user';
import { UserAvatar } from '@/entities/user/ui/user-avatar';
import { UserStatusLabel } from '@/entities/user/ui/user-status-label';
import { cn } from '@/shared/lib/cn';
import { MobileNavButton } from '@/shared/ui/mobile-nav-button';

export interface DmHeaderProps {
  user?: User;
  /** 오른쪽 끝 대화 설정 메뉴. 없으면 비활성 버튼을 보여준다. */
  menu?: ReactNode;
  onTogglePins?: () => void;
  className?: string;
}

export function DmHeader({
  user,
  menu,
  onTogglePins,
  className,
}: DmHeaderProps) {
  const status = user ? resolveUserStatus(user) : null;

  return (
    <header
      className={cn('flex h-12 shrink-0 items-center gap-2 px-4', className)}
    >
      <MobileNavButton />
      {/* 좁은 화면에서는 상태 곰돌이를 숨기므로 그때만 아바타 점으로 상태를 보인다. */}
      <UserAvatar
        user={user}
        size={24}
        ringClassName="ring-background"
        className="md:hidden"
      />
      <UserAvatar
        user={user}
        size={24}
        showStatus={false}
        className="max-md:hidden"
      />
      <h1 className="min-w-0 truncate typography-label-small text-on-surface">
        {user ? (user.nickname ?? user.name) : ''}
      </h1>

      {status && (
        <>
          <span
            aria-hidden
            className="h-5 w-px shrink-0 bg-outline-variant max-md:hidden"
          />
          <UserStatusLabel
            status={status}
            className="flex-1 typography-subtext-medium text-on-surface-variant max-md:hidden"
          >
            {user?.status_message
              ? `${USER_STATUS_LABEL[status]} · ${user.status_message}`
              : USER_STATUS_LABEL[status]}
          </UserStatusLabel>
        </>
      )}

      <div className="ml-auto flex shrink-0 items-center gap-4 pl-4">
        {onTogglePins && (
          <button
            type="button"
            aria-label="고정된 메시지"
            onClick={onTogglePins}
            className="cursor-pointer text-on-surface-variant hover:text-on-surface"
          >
            <PinIcon size={20} />
          </button>
        )}
        <button
          type="button"
          aria-label="메시지 검색"
          disabled
          className="text-on-surface-variant disabled:cursor-not-allowed disabled:opacity-50"
        >
          <SearchIcon size={20} />
        </button>
        {menu ?? (
          <button
            type="button"
            aria-label="대화 설정"
            disabled
            className="text-on-surface-variant disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MoreIcon size={20} />
          </button>
        )}
      </div>
    </header>
  );
}
