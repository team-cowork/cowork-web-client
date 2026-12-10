'use client';

import { useState } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useQuery } from '@tanstack/react-query';

import {
  ArrowLeftIcon,
  Badge,
  Button,
  ChevronDownIcon,
  ChevronRightIcon,
  Dialog,
  EditIcon,
  EmptyState,
  ErrorState,
  LoadingPane,
  Modal,
  PlusIcon,
  TrashIcon,
  UserPlusIcon,
} from '@team-cowork/design-system';

import { AssignmentList } from '@/features/roadmap-assignment/ui/assignment-list';
import { CreateAssignmentModal } from '@/features/roadmap-assignment/ui/create-assignment-modal';
import {
  useDeleteRoadmap,
  useRoadmapNodeMutations,
  useUpdateRoadmap,
} from '@/features/roadmap-edit/model/use-roadmap-mutations';
import { RoadmapForm } from '@/features/roadmap-edit/ui/roadmap-form';
import { RoadmapNodeForm } from '@/features/roadmap-edit/ui/roadmap-node-form';
import { RoadmapReferenceList } from '@/features/roadmap-edit/ui/roadmap-reference-list';
import { roadmapQueries } from '@/entities/roadmap/api/roadmap-queries';
import {
  ROADMAP_SCOPE_LABEL,
  type Roadmap,
  type RoadmapTreeNode,
  flattenTree,
  siblingsOf,
} from '@/entities/roadmap/model/roadmap';
import { getHttpErrorMessage, isHttpStatus } from '@/shared/api/http-error';
import { cn } from '@/shared/lib/cn';
import { teamRoadmapsPath } from '@/shared/model/paths';
import { Markdown } from '@/shared/ui/markdown';
import { MobileNavButton } from '@/shared/ui/mobile-nav-button';

function sortByPosition(nodes: RoadmapTreeNode[] = []) {
  return [...nodes].sort((a, b) => a.position - b.position);
}

function flattenWithDepth(
  nodes: RoadmapTreeNode[],
  depth = 0,
): { node: RoadmapTreeNode; depth: number }[] {
  return sortByPosition(nodes).flatMap((node) => [
    { node, depth },
    ...flattenWithDepth(node.children ?? [], depth + 1),
  ]);
}

function TreeItem({
  node,
  depth,
  selectedId,
  collapsed,
  onSelect,
  onToggle,
}: {
  node: RoadmapTreeNode;
  depth: number;
  selectedId: number | null;
  collapsed: Set<number>;
  onSelect: (id: number) => void;
  onToggle: (id: number) => void;
}) {
  const children = sortByPosition(node.children);
  const isCollapsed = collapsed.has(node.id);

  return (
    <li>
      <div
        className={cn(
          'flex items-center gap-1 pr-2 pixel-notch-xs',
          selectedId === node.id
            ? 'bg-surface-container text-on-surface'
            : 'text-on-surface-variant hover:bg-surface-container/60 hover:text-on-surface',
        )}
        style={{ paddingLeft: depth * 14 + 4 }}
      >
        {children.length > 0 ? (
          <button
            type="button"
            aria-label={isCollapsed ? '펼치기' : '접기'}
            aria-expanded={!isCollapsed}
            onClick={() => onToggle(node.id)}
            className="flex size-6 shrink-0 cursor-pointer items-center justify-center"
          >
            {isCollapsed ? (
              <ChevronRightIcon size={14} />
            ) : (
              <ChevronDownIcon size={14} />
            )}
          </button>
        ) : (
          <span className="size-6 shrink-0" />
        )}
        <button
          type="button"
          aria-current={selectedId === node.id ? 'true' : undefined}
          onClick={() => onSelect(node.id)}
          className="min-w-0 flex-1 cursor-pointer truncate py-1.5 text-left typography-label-small"
        >
          {node.title}
        </button>
      </div>
      {children.length > 0 && !isCollapsed && (
        <ul>
          {children.map((child) => (
            <TreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              collapsed={collapsed}
              onSelect={onSelect}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

type NodeEditor =
  | { mode: 'create'; parentId: number | null }
  | { mode: 'edit'; nodeId: number };

function NodePanel({
  roadmapId,
  nodes,
  nodeId,
  editable,
  onEdit,
  onAddChild,
  onDelete,
  onAssign,
}: {
  roadmapId: number;
  nodes: RoadmapTreeNode[];
  nodeId: number;
  editable: boolean;
  onEdit: () => void;
  onAddChild: () => void;
  onDelete: () => void;
  onAssign: () => void;
}) {
  const {
    data: node,
    isLoading,
    error,
  } = useQuery(roadmapQueries.node(nodeId));
  const { reorder } = useRoadmapNodeMutations(roadmapId);

  if (isLoading) return <LoadingPane label="노드를 불러오는 중" />;
  if (error || !node) {
    return (
      <ErrorState
        title="노드를 불러오지 못했어요"
        description={getHttpErrorMessage(error, '잠시 후 다시 시도해 주세요.')}
      />
    );
  }

  const siblings = siblingsOf(nodes, node.parentId);
  const index = siblings.findIndex((sibling) => sibling.id === node.id);
  const move = (delta: number) => {
    const ids = siblings.map((sibling) => sibling.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    reorder.mutate({ parentId: node.parentId ?? null, orderedNodeIds: ids });
  };

  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h2 className="typography-title-small text-on-surface">{node.title}</h2>
        {node.sourceUrl && (
          <a
            href={node.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-fit typography-subtext-medium text-primary hover:underline"
          >
            원본: {node.sourceTitle || node.sourceUrl}
          </a>
        )}
        {editable && (
          <div className="flex flex-wrap gap-1.5">
            <Button size="S" variant="weak" color="neutral" onClick={onEdit}>
              <EditIcon />
              수정
            </Button>
            <Button
              size="S"
              variant="weak"
              color="neutral"
              onClick={onAddChild}
            >
              <PlusIcon />
              하위 노드
            </Button>
            <Button size="S" variant="weak" color="neutral" onClick={onAssign}>
              <UserPlusIcon />
              과제 내기
            </Button>
            <Button
              size="S"
              variant="weak"
              color="neutral"
              disabled={index <= 0 || reorder.isPending}
              onClick={() => move(-1)}
            >
              위로
            </Button>
            <Button
              size="S"
              variant="weak"
              color="neutral"
              disabled={index >= siblings.length - 1 || reorder.isPending}
              onClick={() => move(1)}
            >
              아래로
            </Button>
            <Button size="S" variant="weak" color="danger" onClick={onDelete}>
              <TrashIcon />
              삭제
            </Button>
          </div>
        )}
        {reorder.error && (
          <p role="alert" className="typography-subtext-medium text-error">
            {getHttpErrorMessage(reorder.error, '순서를 바꾸지 못했어요.')}
          </p>
        )}
      </header>

      {node.content?.trim() ? (
        <Markdown variant="document">{node.content}</Markdown>
      ) : (
        <p className="typography-subtext-medium text-on-surface-variant">
          본문이 없어요.
        </p>
      )}

      <section className="flex flex-col gap-2">
        <h3 className="typography-label-medium text-on-surface">관련 자료</h3>
        <RoadmapReferenceList
          nodeId={node.id}
          references={node.references ?? []}
          editable={editable}
        />
      </section>
    </article>
  );
}

export interface RoadmapDetailProps {
  teamId: number;
  roadmapId: number;
}

export function RoadmapDetail({ teamId, roadmapId }: RoadmapDetailProps) {
  const {
    data: tree,
    isLoading,
    error,
    refetch,
  } = useQuery(roadmapQueries.tree(roadmapId));

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <LoadingPane label="로드맵을 불러오는 중" />
      </div>
    );
  }
  if (error || !tree) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <ErrorState
          code={isHttpStatus(error, 404) ? '404' : undefined}
          title={
            isHttpStatus(error, 403)
              ? '이 로드맵을 볼 권한이 없어요'
              : isHttpStatus(error, 404)
                ? '로드맵이 없어요'
                : '로드맵을 불러오지 못했어요'
          }
          action={
            <Button
              size="S"
              variant="weak"
              color="neutral"
              onClick={() => void refetch()}
            >
              다시 시도
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <RoadmapDetailContent
      teamId={teamId}
      roadmap={tree.roadmap}
      nodes={tree.nodes ?? []}
    />
  );
}

function RoadmapDetailContent({
  teamId,
  roadmap,
  nodes,
}: {
  teamId: number;
  roadmap: Roadmap;
  nodes: RoadmapTreeNode[];
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<number | null>(
    () => sortByPosition(nodes)[0]?.id ?? null,
  );
  const [collapsed, setCollapsed] = useState<Set<number>>(() => new Set());
  const [editRoadmapOpen, setEditRoadmapOpen] = useState(false);
  const [deleteRoadmapOpen, setDeleteRoadmapOpen] = useState(false);
  const [nodeEditor, setNodeEditor] = useState<NodeEditor | null>(null);
  const [deletingNode, setDeletingNode] = useState<RoadmapTreeNode | null>(
    null,
  );
  const [assignNodeId, setAssignNodeId] = useState<number | null | undefined>(
    undefined,
  );

  const updateRoadmap = useUpdateRoadmap(roadmap.id);
  const deleteRoadmap = useDeleteRoadmap();
  const nodeMutations = useRoadmapNodeMutations(roadmap.id);
  const { data: editingNode } = useQuery({
    ...roadmapQueries.node(nodeEditor?.mode === 'edit' ? nodeEditor.nodeId : 0),
    enabled: nodeEditor?.mode === 'edit',
  });
  const { data: assignments } = useQuery({
    ...roadmapQueries.assignments(roadmap.id),
    enabled: roadmap.scope !== 'GLOBAL',
  });

  // 전체 공개 로드맵은 전역 권한이 있어야 바꿀 수 있어 화면에서는 읽기만 한다.
  const editable = roadmap.scope !== 'GLOBAL';
  // 과제는 로드맵을 가진 팀 기준으로 낸다.
  const ownerTeamId = roadmap.ownerTeamId ?? teamId;
  const flat = flattenTree(nodes);
  const nodeTitle = (id: number | null | undefined) =>
    id ? (flat.find((node) => node.id === id)?.title ?? `노드 #${id}`) : null;
  const selectedExists = flat.some((node) => node.id === selectedId);

  const closeNodeEditor = () => {
    setNodeEditor(null);
    nodeMutations.create.reset();
    nodeMutations.update.reset();
  };

  const nodeError =
    nodeMutations.create.error ?? nodeMutations.update.error ?? null;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-8 py-8 max-md:px-4 max-md:py-5">
        <header className="flex flex-wrap items-start gap-3">
          <MobileNavButton className="self-center" />
          <Link
            href={teamRoadmapsPath(teamId)}
            aria-label="로드맵 목록"
            className="mt-1 flex text-on-surface-variant hover:text-on-surface"
          >
            <ArrowLeftIcon size={20} />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate typography-title-medium text-on-surface">
                {roadmap.title}
              </h1>
              <Badge color="neutral">{roadmap.category}</Badge>
              <Badge color={roadmap.scope === 'GLOBAL' ? 'bear' : 'green'}>
                {ROADMAP_SCOPE_LABEL[roadmap.scope]}
              </Badge>
            </div>
            {roadmap.description && (
              <p className="typography-subtext-large text-on-surface-variant">
                {roadmap.description}
              </p>
            )}
          </div>
          {editable && (
            <div className="flex gap-1.5">
              <Button
                size="S"
                variant="weak"
                color="neutral"
                onClick={() => setAssignNodeId(null)}
              >
                <UserPlusIcon />
                과제 내기
              </Button>
              <Button
                size="S"
                variant="weak"
                color="neutral"
                onClick={() => setEditRoadmapOpen(true)}
              >
                <EditIcon />
                수정
              </Button>
              <Button
                size="S"
                variant="weak"
                color="danger"
                onClick={() => setDeleteRoadmapOpen(true)}
              >
                <TrashIcon />
                삭제
              </Button>
            </div>
          )}
        </header>

        <div className="grid grid-cols-[280px_1fr] gap-6 max-lg:grid-cols-1">
          <aside className="flex flex-col gap-2 self-start bg-surface p-2 pixel-notch">
            {nodes.length === 0 ? (
              <p className="p-2 typography-subtext-medium text-on-surface-variant">
                아직 노드가 없어요.
              </p>
            ) : (
              <ul aria-label="로드맵 노드">
                {sortByPosition(nodes).map((node) => (
                  <TreeItem
                    key={node.id}
                    node={node}
                    depth={0}
                    selectedId={selectedId}
                    collapsed={collapsed}
                    onSelect={setSelectedId}
                    onToggle={(id) =>
                      setCollapsed((prev) => {
                        const next = new Set(prev);
                        if (next.has(id)) next.delete(id);
                        else next.add(id);
                        return next;
                      })
                    }
                  />
                ))}
              </ul>
            )}
            {editable && (
              <Button
                size="S"
                variant="weak"
                color="neutral"
                onClick={() =>
                  setNodeEditor({ mode: 'create', parentId: null })
                }
              >
                <PlusIcon />
                최상위 노드 추가
              </Button>
            )}
          </aside>

          <div className="min-w-0 bg-surface p-6 pixel-notch max-md:p-4">
            {selectedId !== null && selectedExists ? (
              <NodePanel
                key={selectedId}
                roadmapId={roadmap.id}
                nodes={nodes}
                nodeId={selectedId}
                editable={editable}
                onEdit={() =>
                  setNodeEditor({ mode: 'edit', nodeId: selectedId })
                }
                onAddChild={() =>
                  setNodeEditor({ mode: 'create', parentId: selectedId })
                }
                onDelete={() =>
                  setDeletingNode(
                    flat.find((node) => node.id === selectedId) ?? null,
                  )
                }
                onAssign={() => setAssignNodeId(selectedId)}
              />
            ) : (
              <EmptyState
                title="노드를 고르세요"
                description="왼쪽 목록에서 노드를 고르면 본문과 관련 자료를 볼 수 있어요."
              />
            )}
          </div>
        </div>

        {editable && (
          <section className="flex flex-col gap-3">
            <h2 className="typography-label-medium text-on-surface">과제</h2>
            <AssignmentList
              assignments={assignments ?? []}
              renderTarget={(assignment) =>
                nodeTitle(assignment.nodeId) ?? '로드맵 전체'
              }
            />
          </section>
        )}
      </div>

      <Modal
        open={editRoadmapOpen}
        onClose={() => {
          setEditRoadmapOpen(false);
          updateRoadmap.reset();
        }}
        title="로드맵 수정"
        className="w-[480px]"
      >
        {editRoadmapOpen && (
          <RoadmapForm
            initial={{
              title: roadmap.title,
              category: roadmap.category,
              description: roadmap.description ?? '',
            }}
            submitLabel="저장"
            pending={updateRoadmap.isPending}
            error={
              updateRoadmap.error &&
              getHttpErrorMessage(updateRoadmap.error, '저장하지 못했어요.')
            }
            onCancel={() => setEditRoadmapOpen(false)}
            onSubmit={(values) =>
              updateRoadmap.mutate(values, {
                onSuccess: () => setEditRoadmapOpen(false),
              })
            }
          />
        )}
      </Modal>

      <Dialog
        open={deleteRoadmapOpen}
        onClose={() => {
          setDeleteRoadmapOpen(false);
          deleteRoadmap.reset();
        }}
        tone="danger"
        title={`${roadmap.title} 로드맵을 삭제할까요?`}
        description={
          deleteRoadmap.error
            ? getHttpErrorMessage(deleteRoadmap.error, '삭제하지 못했어요.')
            : '노드와 관련 자료가 모두 지워지고 되돌릴 수 없어요.'
        }
      >
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={deleteRoadmap.isPending}
          onClick={() => setDeleteRoadmapOpen(false)}
        >
          취소
        </Button>
        <Button
          type="button"
          color="danger"
          disabled={deleteRoadmap.isPending}
          onClick={() =>
            deleteRoadmap.mutate(roadmap.id, {
              onSuccess: () => router.replace(teamRoadmapsPath(teamId)),
            })
          }
        >
          삭제
        </Button>
      </Dialog>

      <Modal
        open={nodeEditor !== null}
        onClose={closeNodeEditor}
        title={nodeEditor?.mode === 'edit' ? '노드 수정' : '노드 추가'}
        className="w-[640px]"
      >
        {nodeEditor?.mode === 'create' && (
          <RoadmapNodeForm
            submitLabel="추가"
            pending={nodeMutations.create.isPending}
            error={
              nodeError && getHttpErrorMessage(nodeError, '추가하지 못했어요.')
            }
            onCancel={closeNodeEditor}
            onSubmit={(values) =>
              nodeMutations.create.mutate(
                { ...values, parentId: nodeEditor.parentId },
                {
                  onSuccess: (node) => {
                    setSelectedId(node.id);
                    closeNodeEditor();
                  },
                },
              )
            }
          />
        )}
        {nodeEditor?.mode === 'edit' &&
          (editingNode ? (
            <RoadmapNodeForm
              initial={{
                title: editingNode.title,
                content: editingNode.content ?? '',
                sourceTitle: editingNode.sourceTitle ?? '',
                sourceUrl: editingNode.sourceUrl ?? '',
              }}
              submitLabel="저장"
              pending={nodeMutations.update.isPending}
              error={
                nodeError &&
                getHttpErrorMessage(nodeError, '저장하지 못했어요.')
              }
              onCancel={closeNodeEditor}
              onSubmit={(values) =>
                nodeMutations.update.mutate(
                  { nodeId: nodeEditor.nodeId, ...values },
                  { onSuccess: closeNodeEditor },
                )
              }
            />
          ) : (
            <LoadingPane label="노드를 불러오는 중" />
          ))}
      </Modal>

      <Dialog
        open={deletingNode !== null}
        onClose={() => {
          setDeletingNode(null);
          nodeMutations.remove.reset();
        }}
        tone="danger"
        title={`${deletingNode?.title ?? ''} 노드를 삭제할까요?`}
        description={
          nodeMutations.remove.error
            ? isHttpStatus(nodeMutations.remove.error, 409)
              ? '이 노드나 하위 노드에 과제가 걸려 있어요. 과제를 먼저 지워 주세요.'
              : getHttpErrorMessage(
                  nodeMutations.remove.error,
                  '삭제하지 못했어요.',
                )
            : '하위 노드도 함께 지워지고 되돌릴 수 없어요.'
        }
      >
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={nodeMutations.remove.isPending}
          onClick={() => setDeletingNode(null)}
        >
          취소
        </Button>
        <Button
          type="button"
          color="danger"
          disabled={nodeMutations.remove.isPending}
          onClick={() =>
            deletingNode &&
            nodeMutations.remove.mutate(deletingNode.id, {
              onSuccess: () => {
                setSelectedId(deletingNode.parentId ?? null);
                setDeletingNode(null);
              },
            })
          }
        >
          삭제
        </Button>
      </Dialog>

      {assignNodeId !== undefined && (
        <CreateAssignmentModal
          open
          onClose={() => setAssignNodeId(undefined)}
          roadmapId={roadmap.id}
          teamId={ownerTeamId}
          nodes={flattenWithDepth(nodes)}
          initialNodeId={assignNodeId}
        />
      )}
    </div>
  );
}
