'use client';

import { type ReactNode, useState } from 'react';

import { usePathname } from 'next/navigation';

import { useQuery } from '@tanstack/react-query';

import { MenuBackdrop, Modal, SettingsIcon } from '@team-cowork/design-system';

import { UserStatusPopover } from '@/features/user-status/ui/user-status-popover';
import { userQueries } from '@/entities/user/api/user-queries';
import {
  USER_STATUS_LABEL,
  resolveUserStatus,
} from '@/entities/user/model/user';
import { UserAvatar } from '@/entities/user/ui/user-avatar';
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
  // 설정 안의 링크(예: 운영 도구)로 다른 화면에 가면 모달을 닫는다.
  const pathname = usePathname();
  const [settingsOpenedAt, setSettingsOpenedAt] = useState<string | null>(null);
  // 다른 화면으로 가면 연 기록을 지워 같은 경로로 돌아와도 다시 열리지 않게 한다.
  if (settingsOpenedAt !== null && settingsOpenedAt !== pathname) {
    setSettingsOpenedAt(null);
  }
  const settingsOpen = settingsOpenedAt === pathname;
  const setSettingsOpen = (next: boolean) =>
    setSettingsOpenedAt(next ? pathname : null);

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
      <div className="flex h-14 w-full items-center gap-2 bg-surface-container px-2">
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen((prev) => !prev)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-1 py-1 text-left pixel-notch hover:bg-surface-container-high"
        >
          <UserAvatar
            user={user}
            size={32}
            ringClassName="ring-surface-container"
            loading="eager"
          />
          <span className="flex min-w-0 flex-1 flex-col gap-px">
            <span className="truncate text-[0.875rem] font-semibold text-on-surface">
              {user?.name ?? ''}
            </span>
            <span className="truncate typography-subtext-small leading-normal text-on-surface-variant">
              {statusLabel}
            </span>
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
