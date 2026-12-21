'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Button } from '@team-cowork/design-system';

import { useJoinTeam } from '@/features/team-join/model/use-join-team';
import { getHttpStatus } from '@/shared/api/http-error';
import { HOME_PATH, teamPath } from '@/shared/model/paths';

const JOIN_ERROR_MESSAGES: Record<number, string> = {
  404: '유효하지 않은 초대 링크예요. 링크를 다시 확인해 주세요.',
  409: '이미 참여한 팀이에요.',
  410: '만료된 초대 링크예요. 초대한 사람에게 새 링크를 요청해 주세요.',
};

const DEFAULT_ERROR_MESSAGE =
  '초대 링크로 참여하지 못했어요. 잠시 뒤에 다시 시도해 주세요.';

export interface InviteJoinViewProps {
  inviteCode: string;
}

export function InviteJoinView({ inviteCode }: InviteJoinViewProps) {
  const router = useRouter();
  const joinTeam = useJoinTeam();

  const status = getHttpStatus(joinTeam.error);
  const errorMessage = joinTeam.isError
    ? ((status && JOIN_ERROR_MESSAGES[status]) ?? DEFAULT_ERROR_MESSAGE)
    : null;

  const handleJoin = () =>
    joinTeam.mutate(inviteCode, {
      onSuccess: ({ teamId }) => router.replace(teamPath(teamId)),
    });

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="flex w-full max-w-[460px] flex-col items-center gap-6 bg-surface px-12 pt-12 pb-10 text-center pixel-notch">
        <div className="flex flex-col items-center gap-2">
          <h1 className="typography-title-large text-on-surface">
            팀에 초대받았어요
          </h1>
          <p className="typography-subtext-medium text-on-surface-variant">
            아래 버튼을 누르면 팀에 참여해요.
          </p>
        </div>

        {errorMessage && (
          <p className="typography-subtext-medium text-error">{errorMessage}</p>
        )}

        <div className="flex w-full flex-col items-center gap-3">
          <Button
            size="L"
            color="brand"
            className="w-full"
            disabled={joinTeam.isPending || joinTeam.isSuccess}
            onClick={handleJoin}
          >
            {joinTeam.isPending || joinTeam.isSuccess
              ? '참여하는 중…'
              : '팀에 참여하기'}
          </Button>
          <Link
            href={HOME_PATH}
            className="typography-label-x-small text-on-surface-variant"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}
