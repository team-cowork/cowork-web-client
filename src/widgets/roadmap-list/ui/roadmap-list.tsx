'use client';

import { useState } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useQuery } from '@tanstack/react-query';

import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingPane,
  Modal,
  PlusIcon,
  SegmentedControl,
} from '@team-cowork/design-system';

import { AssignmentList } from '@/features/roadmap-assignment/ui/assignment-list';
import { useCreateRoadmap } from '@/features/roadmap-edit/model/use-roadmap-mutations';
import { RoadmapForm } from '@/features/roadmap-edit/ui/roadmap-form';
import { roadmapQueries } from '@/entities/roadmap/api/roadmap-queries';
import {
  ROADMAP_SCOPE_LABEL,
  type Roadmap,
  type RoadmapListParams,
} from '@/entities/roadmap/model/roadmap';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDate } from '@/shared/lib/format-date';
import { teamRoadmapPath } from '@/shared/model/paths';
import { MobileNavButton } from '@/shared/ui/mobile-nav-button';

type Tab = 'team' | 'global' | 'mine';

function RoadmapCards({
  teamId,
  params,
}: {
  teamId: number;
  params: RoadmapListParams;
}) {
  const {
    data: roadmaps,
    isLoading,
    error,
    refetch,
  } = useQuery(roadmapQueries.list(params));

  if (isLoading) return <LoadingPane label="로드맵을 불러오는 중" />;
  if (error) {
    return (
      <ErrorState
        title="로드맵을 불러오지 못했어요"
        description={getHttpErrorMessage(error, '잠시 후 다시 시도해 주세요.')}
        action={
          <Button
            size="S"
            variant="weak"
            color="neutral"
            onClick={() => void refetch()}
          >
            다시 시도
          </Button>
        }
      />
    );
  }
  if (!roadmaps?.length) {
    return <EmptyState title="로드맵이 없어요" />;
  }

  return (
    <ul className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
      {roadmaps.map((roadmap) => (
        <li key={roadmap.id}>
          <Link
            href={teamRoadmapPath(teamId, roadmap.id)}
            className="flex h-full flex-col gap-2 bg-surface p-4 transition-colors pixel-notch hover:bg-surface-container"
          >
            <div className="flex items-center gap-2">
              <Badge color="neutral">{roadmap.category}</Badge>
              <Badge color={roadmap.scope === 'GLOBAL' ? 'bear' : 'green'}>
                {ROADMAP_SCOPE_LABEL[roadmap.scope]}
              </Badge>
            </div>
            <h3 className="typography-label-large text-on-surface">
              {roadmap.title}
            </h3>
            {roadmap.description && (
              <p className="line-clamp-2 typography-subtext-medium text-on-surface-variant">
                {roadmap.description}
              </p>
            )}
            <p className="mt-auto typography-subtext-small text-on-surface-variant">
              {formatDate(roadmap.updatedAt)} 수정
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function RoadmapName({ roadmapId }: { roadmapId: number }) {
  const { data } = useQuery(roadmapQueries.detail(roadmapId));
  return <>{data?.title ?? `로드맵 #${roadmapId}`}</>;
}

function MyAssignments({ teamId }: { teamId: number }) {
  const {
    data: assignments,
    isLoading,
    error,
  } = useQuery(roadmapQueries.myAssignments());

  if (isLoading) return <LoadingPane label="과제를 불러오는 중" />;
  if (error) {
    return (
      <ErrorState
        title="과제를 불러오지 못했어요"
        description={getHttpErrorMessage(error, '잠시 후 다시 시도해 주세요.')}
      />
    );
  }

  return (
    <AssignmentList
      assignments={assignments ?? []}
      showAssignee={false}
      emptyTitle="받은 과제가 없어요"
      renderTarget={(assignment) => (
        <Link
          href={teamRoadmapPath(
            assignment.teamId ?? teamId,
            assignment.roadmapId,
          )}
          className="text-primary hover:underline"
        >
          <RoadmapName roadmapId={assignment.roadmapId} />
          {assignment.nodeId ? ' 일부' : ' 전체'}
        </Link>
      )}
    />
  );
}

/** 팀 로드맵과 전체 공개 로드맵, 내가 받은 과제를 탭으로 보여준다. */
export function RoadmapList({ teamId }: { teamId: number }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('team');
  const [createOpen, setCreateOpen] = useState(false);
  const create = useCreateRoadmap();

  const close = () => {
    setCreateOpen(false);
    create.reset();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-8 py-10 max-md:px-4 max-md:py-6">
        <header className="flex flex-wrap items-center gap-3">
          <MobileNavButton />
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="typography-title-medium text-on-surface">로드맵</h1>
            <p className="typography-subtext-medium text-on-surface-variant">
              학습 순서를 정리하고 팀원에게 과제로 낼 수 있어요.
            </p>
          </div>
          <Button type="button" size="S" onClick={() => setCreateOpen(true)}>
            <PlusIcon />팀 로드맵 만들기
          </Button>
        </header>

        <SegmentedControl
          options={[
            { label: '팀 로드맵', value: 'team' },
            { label: '전체 공개', value: 'global' },
            { label: '내 과제', value: 'mine' },
          ]}
          value={tab}
          onChange={setTab}
          className="self-start"
        />

        {tab === 'team' && (
          <RoadmapCards teamId={teamId} params={{ scope: 'TEAM', teamId }} />
        )}
        {tab === 'global' && (
          <RoadmapCards teamId={teamId} params={{ scope: 'GLOBAL' }} />
        )}
        {tab === 'mine' && <MyAssignments teamId={teamId} />}
      </div>

      <Modal
        open={createOpen}
        onClose={close}
        title="팀 로드맵 만들기"
        className="w-[480px]"
      >
        {createOpen && (
          <RoadmapForm
            submitLabel="만들기"
            pending={create.isPending}
            error={
              create.error &&
              getHttpErrorMessage(create.error, '로드맵을 만들지 못했어요.')
            }
            onCancel={close}
            onSubmit={(values) =>
              create.mutate(
                { ...values, scope: 'TEAM', ownerTeamId: teamId },
                {
                  onSuccess: (roadmap: Roadmap) =>
                    router.push(teamRoadmapPath(teamId, roadmap.id)),
                },
              )
            }
          />
        )}
      </Modal>
    </div>
  );
}
