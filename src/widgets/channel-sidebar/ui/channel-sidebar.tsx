'use client';

import { useState } from 'react';

import { usePathname } from 'next/navigation';

import { DragDropContext, type DropResult } from '@hello-pangea/dnd';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { type FallbackProps } from 'react-error-boundary';

import {
  AlertIcon,
  Button,
  CalendarIcon,
  ChatIcon,
  EmptyState,
  ErrorState,
  GitPullRequestIcon,
  KanbanIcon,
  PlusIcon,
  SearchIcon,
  UserPlusIcon,
} from '@team-cowork/design-system';

import {
  buildChannelMove,
  buildReorderedChannelIds,
} from '@/features/channel-reorder/lib/reorder-channels';
import { useMoveChannel } from '@/features/channel-reorder/model/use-move-channel';
import { useReorderChannels } from '@/features/channel-reorder/model/use-reorder-channels';
import { ChannelSearchModal } from '@/features/channel-search/ui/channel-search-modal';
import { CreateChannelModal } from '@/features/channel-create/ui/create-channel-modal';
import { CreateProjectModal } from '@/features/project-create/ui/create-project-modal';
import { TeamInviteLinkSection } from '@/features/team-invite/ui/team-invite-link-section';
import { InviteTeamMembersModal } from '@/features/team-members/ui/invite-team-members-modal';
import { useTeamEvents } from '@/features/team-realtime/model/use-team-events';
import { channelQueries } from '@/entities/channel/api/channel-queries';
import { ChannelListItem } from '@/entities/channel/ui/channel-list-item';
import { projectQueries } from '@/entities/project/api/project-queries';
import { teamQueries } from '@/entities/team/api/team-queries';
import { groupChannelsByProject } from '@/widgets/channel-sidebar/lib/group-channels-by-project';
import { ChannelGroup } from '@/widgets/channel-sidebar/ui/channel-group';
import { TeamMenu } from '@/widgets/channel-sidebar/ui/team-menu';
import { cn } from '@/shared/lib/cn';
import { useRouteIds } from '@/shared/lib/use-route-ids';
import {
  issuesPath,
  pullsPath,
  teamCalendarPath,
  teamRoadmapsPath,
} from '@/shared/model/paths';
import { QueryBoundary } from '@/shared/ui/query-boundary';

export interface ChannelSidebarProps {
  teamId: number;
  className?: string;
}

function ChannelSidebarError({ resetErrorBoundary }: FallbackProps) {
  return (
    <ErrorState
      title="채널을 불러오지 못했습니다"
      action={
        <Button size="S" variant="weak" onClick={resetErrorBoundary}>
          다시 시도
        </Button>
      }
    />
  );
}

const CHANNEL_LIST_SKELETON = (
  <ul className="flex flex-col gap-1">
    {Array.from({ length: 5 }, (_, index) => (
      <li key={index}>
        <span className="block h-13 animate-pulse bg-surface-container pixel-notch" />
      </li>
    ))}
  </ul>
);

export function ChannelSidebar({ teamId, className }: ChannelSidebarProps) {
  const { channelId: currentChannelId } = useRouteIds();
  const pathname = usePathname();
  const { data: team } = useQuery(teamQueries.detail(teamId));
  useTeamEvents(teamId);
  // 채널을 만들 그룹. `undefined`면 모달이 닫혀 있고 `null`이면 프로젝트 미소속이다.
  const [createProjectId, setCreateProjectId] = useState<
    number | null | undefined
  >(undefined);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', className)}>
      <div className="flex h-12 shrink-0 items-center gap-2 px-4">
        <h2 className="min-w-0 flex-1 truncate typography-label-small text-on-surface">
          {team?.name ?? ''}
        </h2>

        <button
          type="button"
          aria-label="채널 찾기"
          aria-haspopup="dialog"
          onClick={() => setSearchOpen(true)}
          className="shrink-0 cursor-pointer text-on-surface-variant hover:text-on-surface"
        >
          <SearchIcon size={18} />
        </button>
        <button
          type="button"
          aria-label="팀원 초대"
          aria-haspopup="dialog"
          onClick={() => setInviteOpen(true)}
          className="shrink-0 cursor-pointer text-on-surface-variant hover:text-on-surface"
        >
          <UserPlusIcon size={18} />
        </button>
        <TeamMenu teamId={teamId} />
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-3">
        {/* TODO(임시): 발표용 칸반·PR 보드 진입점. 칸반을 지울 때 같이 지운다. */}
        <div className="mb-3 flex flex-col gap-0.5">
          <ChannelListItem
            name="이슈"
            href={issuesPath(teamId)}
            active={pathname === issuesPath(teamId)}
            prefix={<AlertIcon size={18} />}
          />
          <ChannelListItem
            name="PR 보드"
            href={pullsPath(teamId)}
            active={pathname === pullsPath(teamId)}
            prefix={<GitPullRequestIcon size={18} />}
          />
          <ChannelListItem
            name="일정"
            href={teamCalendarPath(teamId)}
            active={pathname === teamCalendarPath(teamId)}
            prefix={<CalendarIcon size={18} />}
          />
          <ChannelListItem
            name="로드맵"
            href={teamRoadmapsPath(teamId)}
            active={pathname.startsWith(teamRoadmapsPath(teamId))}
            prefix={<KanbanIcon size={18} />}
          />
        </div>

        <QueryBoundary
          loadingFallback={CHANNEL_LIST_SKELETON}
          errorFallback={ChannelSidebarError}
          resetKeys={[teamId]}
        >
          <ChannelList
            teamId={teamId}
            currentChannelId={currentChannelId}
            onCreateChannel={setCreateProjectId}
          />
        </QueryBoundary>

        <button
          type="button"
          onClick={() => setCreateProjectOpen(true)}
          className="mt-3 flex h-8 w-full cursor-pointer items-center gap-2 px-2 typography-subtext-medium text-on-surface-variant pixel-notch hover:bg-surface-container/60 hover:text-on-surface"
        >
          <PlusIcon size={14} />
          프로젝트 만들기
        </button>
      </div>

      <CreateChannelModal
        open={createProjectId !== undefined}
        teamId={teamId}
        projectId={createProjectId ?? null}
        onClose={() => setCreateProjectId(undefined)}
      />
      <CreateProjectModal
        open={createProjectOpen}
        teamId={teamId}
        onClose={() => setCreateProjectOpen(false)}
      />
      <InviteTeamMembersModal
        open={inviteOpen}
        teamId={teamId}
        onClose={() => setInviteOpen(false)}
        inviteLinkSection={<TeamInviteLinkSection teamId={teamId} />}
      />
      <ChannelSearchModal
        open={searchOpen}
        teamId={teamId}
        onClose={() => setSearchOpen(false)}
      />
    </div>
  );
}

interface ChannelListProps {
  teamId: number;
  currentChannelId: number | null;
  onCreateChannel: (projectId: number | null) => void;
}

function ChannelList({
  teamId,
  currentChannelId,
  onCreateChannel,
}: ChannelListProps) {
  const { data: channels } = useSuspenseQuery(channelQueries.byTeam(teamId));
  const { data: projects = [] } = useQuery(projectQueries.byTeam(teamId));
  const groups = groupChannelsByProject(
    channels,
    projects.map((project) => project.id),
  );
  const projectName = (projectId: number) =>
    projects.find((project) => project.id === projectId)?.name;
  const reorderChannels = useReorderChannels(teamId);
  const moveChannel = useMoveChannel(teamId);

  const handleDragEnd = ({ source, destination }: DropResult) => {
    if (!destination) return;

    // 다른 그룹에 놓으면 채널을 그 프로젝트로 옮긴다.
    if (destination.droppableId !== source.droppableId) {
      const move = buildChannelMove(
        groups,
        source.droppableId,
        source.index,
        destination.droppableId,
        destination.index,
      );
      if (move) moveChannel.mutate(move);
      return;
    }
    if (destination.index === source.index) return;

    const orderedChannelIds = buildReorderedChannelIds(
      groups,
      source.droppableId,
      source.index,
      destination.index,
    );
    if (!orderedChannelIds) return;

    reorderChannels.mutate(orderedChannelIds);
  };

  return (
    <>
      {channels.length === 0 && (
        <EmptyState
          icon={<ChatIcon />}
          title="채널이 없습니다"
          description="채널을 만들어 대화를 시작하세요"
          action={
            <Button size="S" onClick={() => onCreateChannel(null)}>
              채널 만들기
            </Button>
          }
        />
      )}

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex flex-col gap-3">
          {groups.map((group) => (
            <ChannelGroup
              key={group.projectId ?? 'none'}
              teamId={teamId}
              projectId={group.projectId}
              projectName={
                group.projectId === null
                  ? undefined
                  : projectName(group.projectId)
              }
              channels={group.channels}
              activeChannelId={currentChannelId}
              onCreateChannel={onCreateChannel}
            />
          ))}
        </div>
      </DragDropContext>
    </>
  );
}
