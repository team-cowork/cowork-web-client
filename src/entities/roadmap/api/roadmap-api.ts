import { instance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';
import {
  type AssignmentStatus,
  type CreateAssignmentRequest,
  type CreateRoadmapRequest,
  type ReferenceInput,
  type Roadmap,
  type RoadmapAssignment,
  type RoadmapListParams,
  type RoadmapNode,
  type RoadmapNodeInput,
  type RoadmapReference,
  type RoadmapTree,
  type UpdateRoadmapRequest,
} from '@/entities/roadmap/model/roadmap';

const BASE = '/roadmap/roadmaps';

/** teamId와 projectId는 함께 보낼 수 없다. 둘 다 없으면 scope(기본 GLOBAL)로 고른다. */
export async function getRoadmaps(
  params: RoadmapListParams,
): Promise<Roadmap[]> {
  const { data } = await instance.get<ApiResponse<Roadmap[]>>(BASE, {
    params,
  });

  return data.data;
}

export async function getRoadmap(roadmapId: number): Promise<Roadmap> {
  const { data } = await instance.get<ApiResponse<Roadmap>>(
    `${BASE}/${roadmapId}`,
  );

  return data.data;
}

export async function postRoadmap(
  request: CreateRoadmapRequest,
): Promise<Roadmap> {
  const { data } = await instance.post<ApiResponse<Roadmap>>(BASE, request);

  return data.data;
}

export async function patchRoadmap(
  roadmapId: number,
  request: UpdateRoadmapRequest,
): Promise<Roadmap> {
  const { data } = await instance.patch<ApiResponse<Roadmap>>(
    `${BASE}/${roadmapId}`,
    request,
  );

  return data.data;
}

export async function deleteRoadmap(roadmapId: number): Promise<void> {
  await instance.delete(`${BASE}/${roadmapId}`);
}

/** 본문을 뺀 노드와 관련 자료를 계층 구조로 받는다. */
export async function getRoadmapTree(roadmapId: number): Promise<RoadmapTree> {
  const { data } = await instance.get<ApiResponse<RoadmapTree>>(
    `${BASE}/${roadmapId}/tree`,
  );

  return data.data;
}

export async function getRoadmapNode(nodeId: number): Promise<RoadmapNode> {
  const { data } = await instance.get<ApiResponse<RoadmapNode>>(
    `${BASE}/nodes/${nodeId}`,
  );

  return data.data;
}

export async function postRoadmapNode(
  roadmapId: number,
  request: RoadmapNodeInput & { parentId?: number | null },
): Promise<RoadmapNode> {
  const { data } = await instance.post<ApiResponse<RoadmapNode>>(
    `${BASE}/${roadmapId}/nodes`,
    request,
  );

  return data.data;
}

export async function patchRoadmapNode(
  nodeId: number,
  request: Partial<RoadmapNodeInput>,
): Promise<RoadmapNode> {
  const { data } = await instance.patch<ApiResponse<RoadmapNode>>(
    `${BASE}/nodes/${nodeId}`,
    request,
  );

  return data.data;
}

/** 하위 노드도 함께 지운다. 과제가 걸린 노드는 409로 거절된다. */
export async function deleteRoadmapNode(nodeId: number): Promise<void> {
  await instance.delete(`${BASE}/nodes/${nodeId}`);
}

/** 같은 부모의 자식을 빠짐없이 원하는 순서로 보낸다. */
export async function putRoadmapNodeOrder(
  roadmapId: number,
  parentId: number | null,
  orderedNodeIds: number[],
): Promise<void> {
  await instance.put(`${BASE}/${roadmapId}/nodes/reorder`, {
    parentId,
    orderedNodeIds,
  });
}

export async function postRoadmapReference(
  nodeId: number,
  request: ReferenceInput,
): Promise<RoadmapReference> {
  const { data } = await instance.post<ApiResponse<RoadmapReference>>(
    `${BASE}/nodes/${nodeId}/references`,
    request,
  );

  return data.data;
}

export async function patchRoadmapReference(
  referenceId: number,
  request: ReferenceInput,
): Promise<RoadmapReference> {
  const { data } = await instance.patch<ApiResponse<RoadmapReference>>(
    `${BASE}/references/${referenceId}`,
    request,
  );

  return data.data;
}

export async function deleteRoadmapReference(
  referenceId: number,
): Promise<void> {
  await instance.delete(`${BASE}/references/${referenceId}`);
}

export async function getRoadmapAssignments(
  roadmapId: number,
): Promise<RoadmapAssignment[]> {
  const { data } = await instance.get<ApiResponse<RoadmapAssignment[]>>(
    `${BASE}/${roadmapId}/assignments`,
  );

  return data.data;
}

export async function getMyAssignments(): Promise<RoadmapAssignment[]> {
  const { data } = await instance.get<ApiResponse<RoadmapAssignment[]>>(
    `${BASE}/assignments/me`,
  );

  return data.data;
}

export async function postAssignment(
  request: CreateAssignmentRequest,
): Promise<RoadmapAssignment> {
  const { data } = await instance.post<ApiResponse<RoadmapAssignment>>(
    `${BASE}/assignments`,
    request,
  );

  return data.data;
}

export async function patchAssignmentStatus(
  assignmentId: number,
  status: AssignmentStatus,
): Promise<RoadmapAssignment> {
  const { data } = await instance.patch<ApiResponse<RoadmapAssignment>>(
    `${BASE}/assignments/${assignmentId}/status`,
    { status },
  );

  return data.data;
}

export async function deleteAssignment(assignmentId: number): Promise<void> {
  await instance.delete(`${BASE}/assignments/${assignmentId}`);
}
