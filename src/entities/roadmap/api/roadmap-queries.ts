import { queryOptions } from '@tanstack/react-query';

import {
  getMyAssignments,
  getRoadmap,
  getRoadmapAssignments,
  getRoadmapNode,
  getRoadmapTree,
  getRoadmaps,
} from '@/entities/roadmap/api/roadmap-api';
import { type RoadmapListParams } from '@/entities/roadmap/model/roadmap';

export const roadmapQueries = {
  all: () => ['roadmap'] as const,
  list: (params: RoadmapListParams) =>
    queryOptions({
      queryKey: [...roadmapQueries.all(), 'list', params],
      queryFn: () => getRoadmaps(params),
    }),
  detail: (roadmapId: number) =>
    queryOptions({
      queryKey: [...roadmapQueries.all(), 'detail', roadmapId],
      queryFn: () => getRoadmap(roadmapId),
    }),
  tree: (roadmapId: number) =>
    queryOptions({
      queryKey: [...roadmapQueries.all(), 'tree', roadmapId],
      queryFn: () => getRoadmapTree(roadmapId),
    }),
  node: (nodeId: number) =>
    queryOptions({
      queryKey: [...roadmapQueries.all(), 'node', nodeId],
      queryFn: () => getRoadmapNode(nodeId),
    }),
  assignments: (roadmapId: number) =>
    queryOptions({
      queryKey: [...roadmapQueries.all(), 'assignments', roadmapId],
      queryFn: () => getRoadmapAssignments(roadmapId),
    }),
  myAssignments: () =>
    queryOptions({
      queryKey: [...roadmapQueries.all(), 'assignments', 'me'],
      queryFn: getMyAssignments,
    }),
} as const;
