'use client';

import { type SyntheticEvent, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Button, Modal, TextField } from '@team-cowork/design-system';

import { useAssignmentMutations } from '@/features/roadmap-assignment/model/use-assignment-mutations';
import { type RoadmapTreeNode } from '@/entities/roadmap/model/roadmap';
import { teamQueries } from '@/entities/team/api/team-queries';
import { userQueries } from '@/entities/user/api/user-queries';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { SelectField } from '@/shared/ui/select-field';

function MemberOption({ userId }: { userId: number }) {
  const { data: user } = useQuery(userQueries.detail(userId));
  return (
    <option value={userId}>
      {user ? (user.nickname ?? user.name) : `#${userId}`}
    </option>
  );
}

export interface CreateAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  roadmapId: number;
  /** 로드맵 소유 팀. 담당자는 이 팀의 멤버여야 한다. */
  teamId: number;
  /** 노드 선택지. 들여쓰기 깊이와 함께 펼친 순서 */
  nodes: { node: RoadmapTreeNode; depth: number }[];
  /** 처음 고를 노드 */
  initialNodeId?: number | null;
}

export function CreateAssignmentModal({
  open,
  onClose,
  roadmapId,
  teamId,
  nodes,
  initialNodeId,
}: CreateAssignmentModalProps) {
  const { data: members } = useQuery({
    ...teamQueries.members(teamId),
    enabled: open,
  });
  const { create } = useAssignmentMutations();
  const [nodeId, setNodeId] = useState<string>(
    initialNodeId ? String(initialNodeId) : '',
  );
  const [assignee, setAssignee] = useState('');
  const [due, setDue] = useState('');

  const close = () => {
    onClose();
    create.reset();
  };

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!assignee) return;
    create.mutate(
      {
        roadmapId,
        scope: 'TEAM',
        teamId,
        assigneeUserId: Number(assignee),
        ...(nodeId && { nodeId: Number(nodeId) }),
        // 마감은 그 날 끝까지로 보고 현지 시간대 오프셋을 붙인다.
        ...(due && { dueDate: new Date(`${due}T23:59`).toISOString() }),
      },
      { onSuccess: close },
    );
  };

  return (
    <Modal open={open} onClose={close} title="과제 내기" className="w-[480px]">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <SelectField
          label="범위"
          value={nodeId}
          onChange={(event) => setNodeId(event.target.value)}
          disabled={create.isPending}
        >
          <option value="">로드맵 전체</option>
          {nodes.map(({ node, depth }) => (
            <option key={node.id} value={node.id}>
              {`${'　'.repeat(depth)}${node.title}`}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="담당자"
          value={assignee}
          onChange={(event) => setAssignee(event.target.value)}
          disabled={create.isPending}
        >
          <option value="" disabled>
            팀 멤버를 고르세요
          </option>
          {members?.map((member) => (
            <MemberOption key={member.userId} userId={member.userId} />
          ))}
        </SelectField>
        <TextField
          label="마감일 (선택)"
          type="date"
          value={due}
          onChange={(event) => setDue(event.target.value)}
          disabled={create.isPending}
        />
        {create.error && (
          <p role="alert" className="typography-subtext-medium text-error">
            {getHttpErrorMessage(create.error, '과제를 내지 못했어요.')}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="weak"
            color="neutral"
            disabled={create.isPending}
            onClick={close}
          >
            취소
          </Button>
          <Button type="submit" disabled={create.isPending || !assignee}>
            {create.isPending ? '내는 중…' : '과제 내기'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
