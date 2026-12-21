'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteAssignment,
  patchAssignmentStatus,
  postAssignment,
} from '@/entities/roadmap/api/roadmap-api';
import { roadmapQueries } from '@/entities/roadmap/api/roadmap-queries';
import { type AssignmentStatus } from '@/entities/roadmap/model/roadmap';

export function useAssignmentMutations() {
  const queryClient = useQueryClient();
  // 로드맵별 과제와 내 과제가 같은 키 아래에 있다.
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: [...roadmapQueries.all(), 'assignments'],
    });

  const create = useMutation({
    mutationFn: postAssignment,
    onSuccess: invalidate,
  });
  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: AssignmentStatus }) =>
      patchAssignmentStatus(id, status),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: deleteAssignment,
    onSuccess: invalidate,
  });

  return { create, changeStatus, remove };
}
