'use client';

import { useQuery, useSuspenseQuery } from '@tanstack/react-query';

import { Button, EmptyState } from '@team-cowork/design-system';

import { useUnblock } from '@/features/dm-manage/model/use-unblock';
import { dmQueries } from '@/entities/dm/api/dm-queries';
import { userQueries } from '@/entities/user/api/user-queries';
import { UserAvatar } from '@/entities/user/ui/user-avatar';

function BlockedUserRow({
  userId,
  pending,
  onUnblock,
}: {
  userId: number;
  pending: boolean;
  onUnblock: () => void;
}) {
  const { data: user, isError } = useQuery(userQueries.detail(userId));
  const name = user
    ? (user.nickname ?? user.name)
    : isError
      ? `알 수 없는 사용자 (#${userId})`
      : '불러오는 중…';

  return (
    <li className="flex items-center gap-3 py-2.5">
      <UserAvatar user={user} size={32} />
      <div className="min-w-0 flex-1">
        <p className="truncate typography-label-small text-on-surface">
          {name}
        </p>
        {user?.nickname && (
          <p className="truncate typography-subtext-small text-on-surface-variant">
            {user.name}
          </p>
        )}
      </div>
      <Button
        type="button"
        size="S"
        variant="weak"
        color="neutral"
        disabled={pending}
        onClick={onUnblock}
      >
        차단 해제
      </Button>
    </li>
  );
}

/** 내가 차단한 사용자 목록. 차단한 사람의 DM은 받지 않는다. */
export function BlockedUserList() {
  const { data: blocked } = useSuspenseQuery(dmQueries.blocked());
  const unblock = useUnblock();

  if (blocked.length === 0) {
    return (
      <EmptyState
        title="차단한 사용자가 없어요"
        description="DM 대화 메뉴에서 사용자를 차단할 수 있어요."
      />
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-outline-variant">
      {blocked.map((userId) => (
        <BlockedUserRow
          key={userId}
          userId={userId}
          pending={unblock.isPending && unblock.variables === userId}
          onUnblock={() => unblock.mutate(userId)}
        />
      ))}
    </ul>
  );
}
