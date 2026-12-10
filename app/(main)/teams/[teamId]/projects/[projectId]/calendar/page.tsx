'use client';

import { notFound, useParams } from 'next/navigation';

import { useQuery } from '@tanstack/react-query';

import { projectQueries } from '@/entities/project/api/project-queries';
import { CalendarView } from '@/widgets/calendar/ui/calendar-view';
import { toRouteId, useRouteIds } from '@/shared/lib/use-route-ids';

export default function ProjectCalendarPage() {
  const { teamId } = useRouteIds();
  const projectId = toRouteId(useParams<{ projectId?: string }>().projectId);
  const { data: project } = useQuery({
    ...projectQueries.detail(projectId ?? 0),
    enabled: projectId !== null,
  });

  if (teamId === null || projectId === null) notFound();
  if (project && project.teamId !== teamId) notFound();

  return (
    <CalendarView
      key={projectId}
      owner={{ kind: 'project', projectId }}
      teamId={teamId}
      title={project ? `${project.name} 일정` : '프로젝트 일정'}
    />
  );
}
