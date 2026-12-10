import {
  USER_STATUS_DOT_CLASS,
  USER_STATUS_LABEL,
  resolveUserStatus,
  type User,
} from '@/entities/user/model/user';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';

export interface UserAvatarProps {
  user?: User;
  size?: number;
  ringClassName?: string;
  /** 모서리 상태 점. 상태별로 묶인 목록처럼 상태가 이미 드러나는 곳에서는 끈다. */
  showStatus?: boolean;
  loading?: 'eager' | 'lazy';
  className?: string;
}

/**
 * 아바타 모서리에는 언제나 색 점으로 상태를 보인다.
 * 상태 곰돌이는 상태 이름과 함께 UserStatusLabel로만 쓴다.
 */
export function UserAvatar({
  user,
  size = 40,
  ringClassName = 'ring-surface',
  showStatus = true,
  loading,
  className,
}: UserAvatarProps) {
  const status = showStatus && user ? resolveUserStatus(user) : null;
  const dotSize = Math.max(8, Math.round(size * 0.3));

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <Avatar
        src={user?.profile_image_url ?? undefined}
        name={user?.name}
        size={size}
        loading={loading}
      />
      {status && (
        <span
          role="img"
          aria-label={USER_STATUS_LABEL[status]}
          style={{ width: dotSize, height: dotSize }}
          className={cn(
            'pointer-events-none absolute right-0 bottom-0 ring-2',
            USER_STATUS_DOT_CLASS[status],
            ringClassName,
          )}
        />
      )}
    </span>
  );
}
