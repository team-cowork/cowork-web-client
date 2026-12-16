'use client';

import { notFound } from 'next/navigation';

import { useQuery } from '@tanstack/react-query';

import { teamQueries } from '@/entities/team/api/team-queries';
import { CalendarView } from '@/widgets/calendar/ui/calendar-view';
import { useRouteIds } from '@/shared/lib/use-route-ids';

export default function TeamCalendarPage() {
  const { teamId } = useRouteIds();
  const { data: team } = useQuery({
    ...teamQueries.detail(teamId ?? 0),
    enabled: teamId !== null,
  });

  if (teamId === null) notFound();

  return (
    <CalendarView
      key={teamId}
      owner={{ kind: 'team', teamId }}
      teamId={teamId}
      title={team ? `${team.name} 일정` : '팀 일정'}
      description="팀 일정과 내가 볼 수 있는 프로젝트 일정을 함께 보여줘요."
    />
  );
}
