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

/**
 * 상태 곰돌이 배지 크기. 스프라이트가 32 그리드라 픽셀이 뭉개지지 않는 크기만 쓴다.
 * 아바타가 32보다 작으면 곰돌이를 알아볼 수 없어 null을 돌려주고 색 점으로 대신한다.
 */
function statusBadgeSize(size: number): number | null {
  if (size >= 64) return 32;
  if (size >= 48) return 24;
  if (size >= 32) return 16;
  return null;
}

export function UserAvatar({
  user,
  size = 40,
  ringClassName = 'ring-surface',
  loading,
  className,
}: UserAvatarProps) {
  const status = user ? resolveUserStatus(user) : null;
  const badgeSize = statusBadgeSize(size);
  const dotSize = Math.max(8, Math.round(size * 0.3));

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <Avatar
        src={user?.profile_image_url ?? undefined}
        name={user?.name}
        size={size}
        loading={loading}
      />
      {status &&
        (badgeSize ? (
          <span
            role="img"
            aria-label={USER_STATUS_LABEL[status]}
            style={{ width: badgeSize, height: badgeSize }}
            className={cn(
              'pointer-events-none absolute -right-0.5 -bottom-0.5 inline-flex ring-2',
              ringClassName,
            )}
          >
            {/* SVG라 배지 크기에 맞춰 줄어든다. 작은 배지에서 숨쉬기 루프는 시선을 흩뜨려 끈다. */}
            <StatusBear
              status={status}
              size={32}
              animated={false}
              decorative
              className="size-full"
            />
          </span>
        ) : (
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
        ))}
    </span>
  );
}
