'use client';

import { notFound, useParams } from 'next/navigation';

import { RoadmapDetail } from '@/widgets/roadmap-detail/ui/roadmap-detail';
import { toRouteId, useRouteIds } from '@/shared/lib/use-route-ids';

export default function TeamRoadmapPage() {
  const { teamId } = useRouteIds();
  const roadmapId = toRouteId(useParams<{ roadmapId?: string }>().roadmapId);

  if (teamId === null || roadmapId === null) notFound();

  return (
    <RoadmapDetail key={roadmapId} teamId={teamId} roadmapId={roadmapId} />
  );
}
