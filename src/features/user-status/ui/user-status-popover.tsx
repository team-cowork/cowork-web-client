'use client';

import { type SyntheticEvent, useState } from 'react';

import { CheckIcon, StatusBear } from '@team-cowork/design-system';

import { useUpdateStatus } from '@/features/user-status/model/use-update-status';
import {
  USER_STATUS_LABEL,
  USER_STATUSES,
  resolveUserStatus,
  toCustomStatus,
  toUserStatus,
  type User,
  type UserStatus,
} from '@/entities/user/model/user';
import { ProfileBanner } from '@/entities/user/ui/profile-banner';
import { UserAvatar } from '@/entities/user/ui/user-avatar';
import { cn } from '@/shared/lib/cn';

export interface UserStatusPopoverProps {
  user: User;
  className?: string;
  onAvatarClick?: () => void;
}

export function UserStatusPopover({
  user,
  className,
  onAvatarClick,
}: UserStatusPopoverProps) {
  const currentStatus =
    toUserStatus(user.custom_status) ?? resolveUserStatus(user);
  const [message, setMessage] = useState(user.status_message ?? '');
  const updateStatus = useUpdateStatus();

  const handleSelect = (status: UserStatus) => {
    if (status === currentStatus) return;
    updateStatus.mutate({
      custom_status: toCustomStatus(status),
      message: message || null,
    });
  };

  const handleSubmitMessage = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!currentStatus) return;
    updateStatus.mutate({
      custom_status: toCustomStatus(currentStatus),
      message: message || null,
    });
  };

  return (
    <div className={cn('w-[280px] pixel-shadow', className)}>
      <div className="pixel-frame overflow-hidden p-px pixel-face-surface-container-low">
        <ProfileBanner color={user.banner_color} className="h-14" />
        <div className="flex flex-col gap-3 px-3 pt-0 pb-3">
          <button
            type="button"
            aria-label="내 프로필 보기"
            onClick={onAvatarClick}
            disabled={!onAvatarClick}
            className="-mt-7 w-fit cursor-pointer bg-surface-container-low p-1 transition-[filter] pixel-notch hover:brightness-90 disabled:cursor-default disabled:hover:brightness-100"
          >
            <UserAvatar
              user={user}
              size={56}
              ringClassName="ring-surface-container-low"
              loading="eager"
            />
          </button>
          <div className="flex min-w-0 flex-col">
            <p className="truncate text-[1rem] font-bold text-on-surface">
              {user.name}
            </p>
            {user.nickname && (
              <p className="truncate typography-subtext-medium leading-normal text-on-surface-variant">
                @{user.nickname}
              </p>
            )}
          </div>
          <form onSubmit={handleSubmitMessage}>
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="무슨 생각 중이세요?"
              aria-label="상태 메시지"
              disabled={!currentStatus}
              className="h-9 w-full bg-surface-container px-3 typography-subtext-medium leading-normal text-on-surface pixel-notch placeholder:text-on-surface-variant focus:shadow-[inset_0_0_0_2px_var(--cowork-semantic-primary)] focus:outline-none disabled:opacity-50"
            />
          </form>
        </div>
        <div className="h-px bg-outline-variant" />
        <div className="flex flex-col p-1.5">
          {USER_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => handleSelect(status)}
              className="flex w-full cursor-pointer items-center gap-2.5 px-1.5 py-1 text-left typography-label-small leading-normal font-normal text-on-surface pixel-notch-xs hover:bg-surface-container"
            >
              <StatusBear status={status} size={32} decorative />
              <span className="flex-1 truncate">
                {USER_STATUS_LABEL[status]}
              </span>
              {status === currentStatus && (
                <CheckIcon
                  size={16}
                  className="shrink-0 text-on-surface-variant"
                />
              )}
            </button>
          ))}
        </div>
        <p
          className="h-5 px-3 pb-2 typography-subtext-medium leading-normal text-error"
          role="alert"
        >
          {updateStatus.isError ? '상태를 바꾸지 못했어요.' : ''}
        </p>
      </div>
    </div>
  );
}
