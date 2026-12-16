'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteRoadmap,
  deleteRoadmapNode,
  deleteRoadmapReference,
  patchRoadmap,
  patchRoadmapNode,
  patchRoadmapReference,
  postRoadmap,
  postRoadmapNode,
  postRoadmapReference,
  putRoadmapNodeOrder,
} from '@/entities/roadmap/api/roadmap-api';
import { roadmapQueries } from '@/entities/roadmap/api/roadmap-queries';
import {
  type ReferenceInput,
  type RoadmapNodeInput,
  type UpdateRoadmapRequest,
} from '@/entities/roadmap/model/roadmap';

/** 목록·트리·노드가 서로 겹쳐 보이므로 로드맵 데이터는 한꺼번에 다시 받는다. */
function useInvalidateRoadmaps() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: roadmapQueries.all() });
}

export function useCreateRoadmap() {
  const invalidate = useInvalidateRoadmaps();
  return useMutation({ mutationFn: postRoadmap, onSuccess: invalidate });
}

export function useUpdateRoadmap(roadmapId: number) {
  const invalidate = useInvalidateRoadmaps();
  return useMutation({
    mutationFn: (request: UpdateRoadmapRequest) =>
      patchRoadmap(roadmapId, request),
    onSuccess: invalidate,
  });
}

export function useDeleteRoadmap() {
  const invalidate = useInvalidateRoadmaps();
  return useMutation({ mutationFn: deleteRoadmap, onSuccess: invalidate });
}

export function useRoadmapNodeMutations(roadmapId: number) {
  const invalidate = useInvalidateRoadmaps();

  const create = useMutation({
    mutationFn: (request: RoadmapNodeInput & { parentId?: number | null }) =>
      postRoadmapNode(roadmapId, request),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({
      nodeId,
      ...request
    }: Partial<RoadmapNodeInput> & { nodeId: number }) =>
      patchRoadmapNode(nodeId, request),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: deleteRoadmapNode,
    onSuccess: invalidate,
  });
  const reorder = useMutation({
    mutationFn: ({
      parentId,
      orderedNodeIds,
    }: {
      parentId: number | null;
      orderedNodeIds: number[];
    }) => putRoadmapNodeOrder(roadmapId, parentId, orderedNodeIds),
    onSuccess: invalidate,
  });

  return { create, update, remove, reorder };
}

export function useRoadmapReferenceMutations(nodeId: number) {
  const invalidate = useInvalidateRoadmaps();

  const create = useMutation({
    mutationFn: (request: ReferenceInput) =>
      postRoadmapReference(nodeId, request),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...request }: ReferenceInput & { id: number }) =>
      patchRoadmapReference(id, request),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: deleteRoadmapReference,
    onSuccess: invalidate,
  });

  return { create, update, remove };
}
