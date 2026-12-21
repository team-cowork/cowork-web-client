'use client';

import { type ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';

import { EmptyState, IconButton, TrashIcon } from '@team-cowork/design-system';

import { useAssignmentMutations } from '@/features/roadmap-assignment/model/use-assignment-mutations';
import {
  ASSIGNMENT_STATUSES,
  ASSIGNMENT_STATUS_LABEL,
  type AssignmentStatus,
  type RoadmapAssignment,
} from '@/entities/roadmap/model/roadmap';
import { userQueries } from '@/entities/user/api/user-queries';
import { UserAvatar } from '@/entities/user/ui/user-avatar';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDate } from '@/shared/lib/format-date';
import { SelectField } from '@/shared/ui/select-field';

function Assignee({ userId }: { userId: number }) {
  const { data: user } = useQuery(userQueries.detail(userId));

  return (
    <span className="flex min-w-0 items-center gap-2">
      <UserAvatar user={user} size={24} />
      <span className="truncate typography-label-small text-on-surface">
        {user ? (user.nickname ?? user.name) : `#${userId}`}
      </span>
    </span>
  );
}

export interface AssignmentListProps {
  assignments: RoadmapAssignment[];
  /** 과제 대상(노드나 로드맵) 이름 */
  renderTarget: (assignment: RoadmapAssignment) => ReactNode;
  /** 담당자를 보여줄지. 내 과제 목록에서는 숨긴다. */
  showAssignee?: boolean;
  emptyTitle?: string;
}

/** 과제 목록. 상태는 출제자·담당자가 바꾸고, 권한은 서버가 다시 확인한다. */
export function AssignmentList({
  assignments,
  renderTarget,
  showAssignee = true,
  emptyTitle = '과제가 없어요',
}: AssignmentListProps) {
  const { changeStatus, remove } = useAssignmentMutations();
  const error = changeStatus.error ?? remove.error;

  if (assignments.length === 0) return <EmptyState title={emptyTitle} />;

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col divide-y divide-outline-variant">
        {assignments.map((assignment) => (
          <li
            key={assignment.id}
            className="flex flex-wrap items-center gap-3 py-2.5"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              {showAssignee && <Assignee userId={assignment.assigneeUserId} />}
              <span className="truncate typography-subtext-medium text-on-surface-variant">
                {renderTarget(assignment)}
                {assignment.dueDate &&
                  ` · ${formatDate(assignment.dueDate)}까지`}
              </span>
            </div>
            <SelectField
              aria-label="진행 상태"
              className="w-32"
              value={assignment.status}
              disabled={changeStatus.isPending}
              onChange={(event) =>
                changeStatus.mutate({
                  id: assignment.id,
                  status: event.target.value as AssignmentStatus,
                })
              }
            >
              {ASSIGNMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {ASSIGNMENT_STATUS_LABEL[status]}
                </option>
              ))}
            </SelectField>
            <IconButton
              size="S"
              variant="clear"
              aria-label="과제 삭제"
              disabled={remove.isPending}
              onClick={() => remove.mutate(assignment.id)}
            >
              <TrashIcon />
            </IconButton>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(error, '과제를 바꾸지 못했어요.')}
        </p>
      )}
    </div>
  );
}
