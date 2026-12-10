'use client';

import { type ReactNode, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { MenuBackdrop, Modal, SettingsIcon } from '@team-cowork/design-system';

import { UserStatusPopover } from '@/features/user-status/ui/user-status-popover';
import { userQueries } from '@/entities/user/api/user-queries';
import {
  USER_STATUS_LABEL,
  resolveUserStatus,
} from '@/entities/user/model/user';
import { UserAvatar } from '@/entities/user/ui/user-avatar';
import { UserStatusLabel } from '@/entities/user/ui/user-status-label';
import { cn } from '@/shared/lib/cn';
import { useEscapeToClose } from '@/shared/lib/use-escape-to-close';

export interface UserFooterProps {
  /** 프로필 모달 내용. 편집을 누르면 onEdit으로 설정 모달로 넘어간다. */
  renderProfile: (onEdit: () => void) => ReactNode;
  /** 설정 모달 내용 */
  settings: ReactNode;
  className?: string;
}

export function UserFooter({
  renderProfile,
  settings,
  className,
}: UserFooterProps) {
  const { data: user } = useQuery(userQueries.me());
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEscapeToClose(open, () => setOpen(false));

  // 접속 여부(status)만 보면 방해 금지 · 자리 비움이 온라인으로 보인다.
  const status = user ? resolveUserStatus(user) : null;
  const statusLabel = status ? USER_STATUS_LABEL[status] : '';

  const handleEdit = () => {
    setProfileOpen(false);
    setSettingsOpen(true);
  };

  return (
    <div className={cn('relative', className)}>
      {open && user && (
        <>
          <MenuBackdrop onClick={() => setOpen(false)} />
          <div className="absolute bottom-full left-2 z-50 mb-2">
            <UserStatusPopover
              user={user}
              onAvatarClick={() => {
                setOpen(false);
                setProfileOpen(true);
              }}
            />
          </div>
        </>
      )}
      <div className="flex h-16 w-full items-center gap-2 bg-surface-container px-2">
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={`${user?.name ?? ''} ${statusLabel}`.trim()}
          onClick={() => setOpen((prev) => !prev)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-1 py-1 text-left pixel-notch hover:bg-surface-container-high"
        >
          <UserAvatar
            user={user}
            size={32}
            ringClassName="ring-surface-container"
            showStatus={false}
            loading="eager"
          />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[0.875rem] leading-tight font-semibold text-on-surface">
              {user?.name ?? ''}
            </span>
            {status && (
              <UserStatusLabel
                status={status}
                className="-ml-1 typography-subtext-small leading-normal text-on-surface-variant"
              />
            )}
          </span>
        </button>
        <button
          type="button"
          aria-label="설정"
          onClick={() => setSettingsOpen(true)}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center pixel-notch hover:bg-surface-container-high"
        >
          <SettingsIcon size={20} className="text-on-surface-variant" />
        </button>
      </div>

      <Modal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="프로필"
        className="w-[800px]"
      >
        {renderProfile(handleEdit)}
      </Modal>

      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="설정 · 프로필"
        className="w-[760px]"
      >
        {settings}
      </Modal>
    </div>
  );
}
