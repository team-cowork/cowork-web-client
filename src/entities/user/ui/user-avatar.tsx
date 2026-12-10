import { StatusBear } from '@team-cowork/design-system';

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
  loading?: 'eager' | 'lazy';
  className?: string;
}

export function UserAvatar({
  user,
  size = 40,
  ringClassName = 'ring-surface',
  loading,
  className,
}: UserAvatarProps) {
  const status = user ? resolveUserStatus(user) : null;
  const dotSize = Math.max(8, Math.round(size * 0.3));

  // 프로필 사진이 없으면 상태 곰돌이를 기본 프로필로 쓴다. 곰돌이가 상태를 함께 보여 주므로 점은 따로 그리지 않는다.
  if (status && !user?.profile_image_url)
    return (
      <span
        role="img"
        aria-label={`${user?.name ?? ''} ${USER_STATUS_LABEL[status]}`.trim()}
        style={{ width: size, height: size }}
        className={cn('inline-flex shrink-0', className)}
      >
        {/* 스프라이트는 32 그리드라 가까운 32의 배수로 그리고 CSS로 아바타 크기에 맞춘다. */}
        <StatusBear
          status={status}
          size={size >= 64 ? 64 : 32}
          decorative
          className="size-full"
        />
      </span>
    );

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
