'use client';

import { type ReactNode } from 'react';

import Link from 'next/link';

import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { type FallbackProps } from 'react-error-boundary';

import {
  Badge,
  Button,
  CalendarIcon,
  ErrorState,
  FolderIcon,
  LoadingPane,
  MenuItem,
} from '@team-cowork/design-system';

import { ChannelIcon } from '@/entities/channel/ui/channel-icon';
import { ChannelListItem } from '@/entities/channel/ui/channel-list-item';
import { projectQueries } from '@/entities/project/api/project-queries';
import {
  PROJECT_STATUS_LABEL,
  type ProjectMember,
} from '@/entities/project/model/project';
import { userQueries } from '@/entities/user/api/user-queries';
import { UserAvatar } from '@/entities/user/ui/user-avatar';
import { useMoveProject } from '@/features/project-reorder/model/use-move-project';
import { ProjectSettingsMenu } from '@/features/project-settings/ui/project-settings-menu';
import { formatDate } from '@/shared/lib/format-date';
import { channelPath, projectCalendarPath } from '@/shared/model/paths';
import { MobileNavButton } from '@/shared/ui/mobile-nav-button';
import { QueryBoundary } from '@/shared/ui/query-boundary';
import { GithubPrBoard } from '@/widgets/project-detail/ui/github-pr-board';
import { ProjectGithubRepos } from '@/widgets/project-detail/ui/project-github-repos';

export interface ProjectDetailProps {
  teamId: number;
  projectId: number;
}

/**
 * 프로젝트 정보, 채널, 접근할 수 있는 멤버를 보여준다.
 * 멤버는 팀 역할로 정해져 여기서 관리하지 않고, 수정 권한이 있으면 설정 메뉴를 연다.
 */
export function ProjectDetail({ teamId, projectId }: ProjectDetailProps) {
  const { data: project } = useSuspenseQuery(projectQueries.detail(projectId));
  // 설정 메뉴 권한과 멤버 목록이 같은 데이터를 쓰도록 페이지와 함께 받는다
  const { data: members } = useSuspenseQuery(projectQueries.members(projectId));
  const { data: me } = useQuery(userQueries.me());
  const moveProject = useMoveProject(teamId);
  // 세부 권한(수정·삭제)은 서버가 다시 확인한다.
  const canWrite = members.some(
    (member) => member.userId === me?.id && member.write,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-8 py-10 max-md:px-4 max-md:py-6">
        <header className="flex items-start gap-4">
          <MobileNavButton className="self-center" />
          <span className="flex size-12 shrink-0 items-center justify-center bg-secondary-container text-on-secondary-container pixel-notch">
            <FolderIcon size={24} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate typography-title-medium text-on-surface">
                {project.name}
              </h1>
              <Badge color={project.status === 'ACTIVE' ? 'green' : 'neutral'}>
                {PROJECT_STATUS_LABEL[project.status]}
              </Badge>
            </div>
            <p className="typography-subtext-medium text-on-surface-variant">
              멤버 {project.memberCount}명 · {formatDate(project.createdAt)}{' '}
              생성
            </p>
            {project.description && (
              <p className="mt-1 typography-subtext-large text-on-surface">
                {project.description}
              </p>
            )}
          </div>
          {canWrite && (
            <ProjectSettingsMenu
              project={project}
              extraItems={
                <>
                  <MenuItem
                    disabled={
                      moveProject.isPending ||
                      !moveProject.canMove(project.id, 'up')
                    }
                    onClick={() => moveProject.move(project.id, 'up')}
                  >
                    목록에서 위로 이동
                  </MenuItem>
                  <MenuItem
                    disabled={
                      moveProject.isPending ||
                      !moveProject.canMove(project.id, 'down')
                    }
                    onClick={() => moveProject.move(project.id, 'down')}
                  >
                    목록에서 아래로 이동
                  </MenuItem>
                </>
              }
            />
          )}
        </header>

        <nav aria-label="프로젝트 바로 가기" className="flex flex-wrap gap-2">
          <ShortcutLink href={projectCalendarPath(teamId, projectId)}>
            <CalendarIcon size={16} />
            일정
          </ShortcutLink>
        </nav>

        <Section title="채널">
          <QueryBoundary
            loadingFallback={<LoadingPane label="채널을 불러오는 중…" />}
            errorFallback={ProjectChannelsError}
            resetKeys={[projectId]}
          >
            <ProjectChannels teamId={teamId} projectId={projectId} />
          </QueryBoundary>
        </Section>

        <Section title="멤버">
          <ProjectMembers members={members} />
        </Section>

        <Section title="GitHub 저장소">
          <ProjectGithubRepos
            teamId={teamId}
            projectId={projectId}
            canWrite={canWrite}
          />
        </Section>

        <Section title="PR 보드">
          <GithubPrBoard projectId={projectId} canWrite={canWrite} />
        </Section>
      </div>
    </div>
  );
}

function ShortcutLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex h-9 items-center gap-1.5 bg-surface px-3 typography-label-small text-on-surface transition-colors pixel-notch hover:bg-surface-container"
    >
      {children}
    </Link>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="typography-label-medium text-on-surface">{title}</h2>
      {children}
    </section>
  );
}

function ProjectChannels({
  teamId,
  projectId,
}: {
  teamId: number;
  projectId: number;
}) {
  const { data: channels } = useSuspenseQuery(
    projectQueries.channels(projectId),
  );

  if (channels.length === 0) {
    return (
      <p className="typography-subtext-medium text-on-surface-variant">
        아직 이 프로젝트에 속한 채널이 없어요.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-0.5">
      {channels.map((channel) => (
        <li key={channel.id}>
          <ChannelListItem
            name={channel.name}
            href={channelPath(teamId, channel.id)}
            prefix={<ChannelIcon viewType={channel.viewType} size={18} />}
          />
        </li>
      ))}
    </ul>
  );
}

function MemberRow({ member }: { member: ProjectMember }) {
  const { data: user } = useQuery(userQueries.detail(member.userId));

  return (
    <div className="flex items-center gap-3 px-2 py-1.5 pixel-notch hover:bg-surface-container">
      <UserAvatar user={user} size={32} />
      <span className="min-w-0 flex-1 truncate typography-label-small text-on-surface">
        {user ? (user.nickname ?? user.name) : ''}
      </span>
      <Badge color={member.write ? 'brand' : 'neutral'}>
        {member.write ? '편집 가능' : '읽기 전용'}
      </Badge>
    </div>
  );
}

function ProjectMembers({ members }: { members: ProjectMember[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {members.map((member) => (
        <li key={member.userId}>
          <MemberRow member={member} />
        </li>
      ))}
    </ul>
  );
}

function ProjectChannelsError({ resetErrorBoundary }: FallbackProps) {
  return (
    <ErrorState
      title="채널을 불러오지 못했어요"
      action={
        <Button size="S" variant="weak" onClick={resetErrorBoundary}>
          다시 시도
        </Button>
      }
    />
  );
}
