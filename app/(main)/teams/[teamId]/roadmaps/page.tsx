'use client';

import { notFound } from 'next/navigation';

import { RoadmapList } from '@/widgets/roadmap-list/ui/roadmap-list';
import { useRouteIds } from '@/shared/lib/use-route-ids';

export default function TeamRoadmapsPage() {
  const { teamId } = useRouteIds();

  if (teamId === null) notFound();

  return <RoadmapList key={teamId} teamId={teamId} />;
}
