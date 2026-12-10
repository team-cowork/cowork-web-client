'use client';

import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  Badge,
  Button,
  Dialog,
  ErrorState,
  LoadingPane,
  useToast,
} from '@team-cowork/design-system';

import {
  chatAdminQueries,
  postRetryFailedIndexing,
  postSearchIndexRebuild,
} from '@/entities/chat-admin/api/chat-admin-api';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDateTime } from '@/shared/lib/date-time-local';
import { SUCCESS_TOAST } from '@/shared/ui/toast-presets';

function Counts({
  title,
  counts,
}: {
  title: string;
  counts: Record<string, number>;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="typography-label-x-small text-on-surface-variant">
        {title}
      </h4>
      <dl className="grid grid-cols-3 gap-2 max-sm:grid-cols-2">
        {Object.entries(counts).map(([key, value]) => (
          <div
            key={key}
            className="flex flex-col bg-surface-container-low px-3 py-2 pixel-notch"
          >
            <dt className="typography-subtext-small text-on-surface-variant">
              {key}
            </dt>
            <dd
              className={
                key === 'FAILED' && value > 0
                  ? 'typography-label-large text-error'
                  : 'typography-label-large text-on-surface'
              }
            >
              {value.toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const formatOptional = (iso: string | null) =>
  iso ? formatDateTime(iso) : '-';

/** 메시지 검색 색인의 동기화 상태. 실패한 작업을 다시 돌리거나 색인을 새로 만든다. */
export function SearchIndexPanel() {
  const {
    data: status,
    isLoading,
    error,
  } = useQuery(chatAdminQueries.searchIndex());
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [rebuildOpen, setRebuildOpen] = useState(false);
  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: chatAdminQueries.searchIndex().queryKey,
    });

  const retry = useMutation({
    mutationFn: postRetryFailedIndexing,
    onSuccess: (result) => {
      void refresh();
      toast(
        `색인 ${result.messages ?? 0}건, 삭제 ${result.tombstones ?? 0}건을 다시 시도해요.`,
        SUCCESS_TOAST,
      );
    },
  });
  const rebuild = useMutation({
    mutationFn: postSearchIndexRebuild,
    onSuccess: () => {
      setRebuildOpen(false);
      void refresh();
      toast('검색 색인 재구축을 요청했어요.', SUCCESS_TOAST);
    },
  });

  if (isLoading) return <LoadingPane label="색인 상태를 불러오는 중" />;
  if (error || !status) {
    return (
      <ErrorState
        title="색인 상태를 불러오지 못했어요"
        description={getHttpErrorMessage(error, '잠시 후 다시 시도해 주세요.')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge color={status.rebuildRunning ? 'amber' : 'green'}>
          {status.rebuildRunning ? '재구축 중' : '대기'}
        </Badge>
        <span className="typography-subtext-medium text-on-surface-variant">
          색인 대상 {status.indexScopeMessages.toLocaleString()}건 · 별칭{' '}
          {status.aliasTargets.join(', ') || '-'}
        </span>
      </div>

      <Counts title="메시지 색인" counts={status.messages} />
      <Counts title="삭제 작업" counts={status.tombstones} />

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 typography-subtext-medium">
        <dt className="text-on-surface-variant">가장 오래 기다린 작업</dt>
        <dd className="text-on-surface">
          {formatOptional(status.oldestPendingAt)}
        </dd>
        <dt className="text-on-surface-variant">마지막 재구축 시작</dt>
        <dd className="text-on-surface">
          {formatOptional(status.lastRebuildStartedAt)}
          {status.lastRebuildIndex && ` (${status.lastRebuildIndex})`}
        </dd>
        <dt className="text-on-surface-variant">마지막 성공</dt>
        <dd className="text-on-surface">
          {formatOptional(status.lastRebuildSucceededAt)}
        </dd>
        <dt className="text-on-surface-variant">마지막 실패</dt>
        <dd className="text-on-surface">
          {formatOptional(status.lastRebuildFailedAt)}
        </dd>
      </dl>
      {status.lastRebuildError && (
        <p className="typography-subtext-small break-all text-error">
          {status.lastRebuildError}
        </p>
      )}

      {(retry.error ?? rebuild.error) && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(
            retry.error ?? rebuild.error,
            '요청하지 못했어요.',
          )}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          size="S"
          variant="weak"
          color="neutral"
          disabled={retry.isPending}
          onClick={() => retry.mutate()}
        >
          실패한 작업 다시 시도
        </Button>
        <Button
          size="S"
          variant="weak"
          color="danger"
          disabled={status.rebuildRunning}
          onClick={() => setRebuildOpen(true)}
        >
          색인 재구축
        </Button>
      </div>

      <Dialog
        open={rebuildOpen}
        onClose={() => {
          setRebuildOpen(false);
          rebuild.reset();
        }}
        tone="danger"
        title="검색 색인을 다시 만들까요?"
        description="새 색인을 처음부터 만들거나, 중단된 재구축을 같은 색인에서 이어 갈 수 있어요. 진행 상황은 이 화면에서 볼 수 있어요."
      >
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={rebuild.isPending}
          onClick={() => rebuild.mutate(true)}
        >
          이어서 재구축
        </Button>
        <Button
          type="button"
          color="danger"
          disabled={rebuild.isPending}
          onClick={() => rebuild.mutate(false)}
        >
          새로 재구축
        </Button>
      </Dialog>
    </div>
  );
}
