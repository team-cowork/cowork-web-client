'use client';

import { type ReactNode } from 'react';

import { notFound, usePathname, useRouter } from 'next/navigation';

import { useQuery } from '@tanstack/react-query';

import { CloseIcon } from '@team-cowork/design-system';

import { teamQueries } from '@/entities/team/api/team-queries';
import { TeamSettingsNav } from '@/widgets/team-settings-nav/ui/team-settings-nav';
import { useRouteIds } from '@/shared/lib/use-route-ids';
import { teamPath } from '@/shared/model/paths';

const ROLE_DETAIL_PATH = /\/settings\/roles\/\d+$/;

export default function TeamSettingsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { teamId } = useRouteIds();
  const { data: team } = useQuery({
    ...teamQueries.detail(teamId ?? 0),
    enabled: teamId !== null,
  });

  if (teamId === null) notFound();

  const isRoleDetail = ROLE_DETAIL_PATH.test(pathname);

  return (
    <div className="flex min-h-dvh bg-surface-container-low max-md:flex-col">
      {!isRoleDetail && (
        <TeamSettingsNav teamId={teamId} teamName={team?.name ?? ''} />
      )}

      <div className="relative flex-1 overflow-y-auto">
        {isRoleDetail ? (
          children
        ) : (
          <div className="mx-auto w-full max-w-2xl px-10 py-12 max-md:px-4 max-md:py-6">
            {children}
          </div>
        )}

        <button
          type="button"
          aria-label="설정 닫기"
          onClick={() => router.push(teamPath(teamId))}
          className="pixel-frame fixed! top-6 right-6 z-10 flex size-9 cursor-pointer items-center justify-center text-on-surface-variant pixel-face-background hover:text-on-surface hover:pixel-line-outline max-md:top-3 max-md:right-4"
        >
          <CloseIcon size={18} />
        </button>
      </div>
    </div>
  );
}
