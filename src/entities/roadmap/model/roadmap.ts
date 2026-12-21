export type RoadmapScope = 'GLOBAL' | 'TEAM' | 'PROJECT';

export const ROADMAP_SCOPE_LABEL: Record<RoadmapScope, string> = {
  GLOBAL: '전체 공개',
  TEAM: '팀',
  PROJECT: '프로젝트',
};

export interface Roadmap {
  id: number;
  title: string;
  description?: string | null;
  /** 종류·전공·포지션 */
  category: string;
  scope: RoadmapScope;
  ownerTeamId?: number | null;
  ownerProjectId?: number | null;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoadmapListParams {
  scope?: RoadmapScope;
  category?: string;
  teamId?: number;
  projectId?: number;
}

export interface CreateRoadmapRequest {
  title: string;
  description?: string;
  category: string;
  /** PROJECT 범위는 서버가 아직 만들지 않는다. */
  scope: 'GLOBAL' | 'TEAM';
  ownerTeamId?: number;
}

export interface UpdateRoadmapRequest {
  title?: string;
  description?: string;
  category?: string;
}

export interface RoadmapReference {
  id: number;
  nodeId: number;
  title: string;
  url: string;
  position: number;
}

/** 트리 조회 결과. 본문은 빠져 있어 노드 상세로 따로 받는다. */
export interface RoadmapTreeNode {
  id: number;
  parentId?: number | null;
  title: string;
  sourceUrl?: string | null;
  sourceTitle?: string | null;
  position: number;
  references?: RoadmapReference[];
  children?: RoadmapTreeNode[];
}

export interface RoadmapTree {
  roadmap: Roadmap;
  nodes: RoadmapTreeNode[];
}

export interface RoadmapNode {
  id: number;
  roadmapId: number;
  parentId?: number | null;
  title: string;
  /** 마크다운 */
  content?: string | null;
  sourceUrl?: string | null;
  sourceTitle?: string | null;
  position: number;
  references?: RoadmapReference[];
  createdAt: string;
  updatedAt: string;
}

export interface RoadmapNodeInput {
  title: string;
  content?: string;
  sourceUrl?: string;
  sourceTitle?: string;
}

export interface ReferenceInput {
  title: string;
  url: string;
}

export const ASSIGNMENT_STATUSES = ['ASSIGNED', 'IN_PROGRESS', 'DONE'] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

export const ASSIGNMENT_STATUS_LABEL: Record<AssignmentStatus, string> = {
  ASSIGNED: '시작 전',
  IN_PROGRESS: '진행 중',
  DONE: '완료',
};

export interface RoadmapAssignment {
  id: number;
  roadmapId: number;
  /** 없으면 로드맵 전체 과제 */
  nodeId?: number | null;
  scope: string;
  teamId?: number | null;
  projectId?: number | null;
  assigneeUserId: number;
  assignedBy: number;
  status: AssignmentStatus;
  dueDate?: string | null;
  createdAt: string;
}

export interface CreateAssignmentRequest {
  roadmapId: number;
  nodeId?: number;
  scope: 'TEAM';
  /** 로드맵 소유 팀과 같아야 한다. */
  teamId: number;
  assigneeUserId: number;
  /** 오프셋을 포함한 ISO-8601 */
  dueDate?: string;
}

/** 트리를 펼쳐 ID로 찾을 수 있게 한다. */
export function flattenTree(nodes: RoadmapTreeNode[]): RoadmapTreeNode[] {
  return nodes.flatMap((node) => [node, ...flattenTree(node.children ?? [])]);
}

/** 같은 부모 아래 형제 노드를 순서대로 */
export function siblingsOf(
  nodes: RoadmapTreeNode[],
  parentId: number | null | undefined,
): RoadmapTreeNode[] {
  const siblings =
    parentId == null
      ? nodes
      : (flattenTree(nodes).find((node) => node.id === parentId)?.children ??
        []);

  return [...siblings].sort((a, b) => a.position - b.position);
}
