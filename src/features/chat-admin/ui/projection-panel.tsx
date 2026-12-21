'use client';

import { type SyntheticEvent, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingPane,
  Modal,
  TextArea,
  useToast,
} from '@team-cowork/design-system';

import {
  chatAdminQueries,
  postProjectionRebuild,
} from '@/entities/chat-admin/api/chat-admin-api';
import {
  PROJECTION_MODE_LABEL,
  type ProjectionStatus,
} from '@/entities/chat-admin/model/chat-admin';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { SUCCESS_TOAST } from '@/shared/ui/toast-presets';

function StreamCard({
  stream,
  status,
  canRebuild,
  onRebuild,
}: {
  stream: string;
  status: ProjectionStatus;
  canRebuild: boolean;
  onRebuild: () => void;
}) {
  return (
    <li className="flex flex-col gap-3 bg-surface-container-low p-4 pixel-notch">
      <div className="flex flex-wrap items-center gap-2">
        <span className="typography-label-small font-mono text-on-surface">
          {stream}
        </span>
        <Badge color={status.ready ? 'green' : 'amber'}>
          {status.ready ? '준비됨' : '따라잡는 중'}
        </Badge>
        <Badge color="neutral">{PROJECTION_MODE_LABEL[status.mode]}</Badge>
        <span className="typography-subtext-small text-on-surface-variant">
          세대 {status.datasetGeneration}
        </span>
        {canRebuild && (
          <Button
            size="S"
            variant="weak"
            color="danger"
            className="ml-auto"
            onClick={onRebuild}
          >
            재구축
          </Button>
        )}
      </div>
      {(status.reason || status.retirementReason) && (
        <p className="typography-subtext-small text-on-surface-variant">
          {status.reason && `사유: ${status.reason}`}
          {status.retirementReason &&
            ` · 폐기 대기: ${status.retirementReason}`}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full typography-subtext-small">
          <thead>
            <tr className="text-left text-on-surface-variant">
              <th className="py-1 pr-3 font-normal">파티션</th>
              <th className="py-1 pr-3 font-normal">현재</th>
              <th className="py-1 pr-3 font-normal">목표</th>
              <th className="py-1 pr-3 font-normal">최저</th>
              <th className="py-1 font-normal">지연</th>
            </tr>
          </thead>
          <tbody className="font-mono text-on-surface">
            {status.partitions.map((partition) => (
              <tr key={partition.partition}>
                <td className="py-1 pr-3">{partition.partition}</td>
                <td className="py-1 pr-3">{partition.currentOffset ?? '-'}</td>
                <td className="py-1 pr-3">{partition.targetOffset}</td>
                <td className="py-1 pr-3">{partition.lowOffset}</td>
                <td
                  className={
                    partition.lag && partition.lag !== '0'
                      ? 'py-1 text-error'
                      : 'py-1'
                  }
                >
                  {partition.lag ?? '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </li>
  );
}

/** 채팅 읽기 모델(스트림)의 동기화 상태. 어긋난 스트림은 사유를 남기고 다시 만든다. */
export function ProjectionPanel({ canRebuild }: { canRebuild: boolean }) {
  const {
    data: projections,
    isLoading,
    error,
  } = useQuery(chatAdminQueries.projections());
  const [target, setTarget] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const rebuild = useMutation({
    mutationFn: ({ stream, reason }: { stream: string; reason: string }) =>
      postProjectionRebuild(stream, reason),
    onSuccess: (_data, { stream }) => {
      void queryClient.invalidateQueries({
        queryKey: chatAdminQueries.projections().queryKey,
      });
      toast(`${stream} 재구축을 요청했어요.`, SUCCESS_TOAST);
      close();
    },
  });

  function close() {
    setTarget(null);
    setReason('');
    rebuild.reset();
  }

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (target && reason.trim()) {
      rebuild.mutate({ stream: target, reason: reason.trim() });
    }
  };

  if (isLoading) return <LoadingPane label="스트림 상태를 불러오는 중" />;
  if (error || !projections) {
    return (
      <ErrorState
        title="스트림 상태를 불러오지 못했어요"
        description={getHttpErrorMessage(error, '잠시 후 다시 시도해 주세요.')}
      />
    );
  }

  const streams = Object.entries(projections);

  return (
    <>
      {streams.length === 0 ? (
        <EmptyState title="스트림이 없어요" />
      ) : (
        <ul className="flex flex-col gap-3">
          {streams.map(([stream, status]) => (
            <StreamCard
              key={stream}
              stream={stream}
              status={status}
              canRebuild={canRebuild}
              onRebuild={() => setTarget(stream)}
            />
          ))}
        </ul>
      )}

      <Modal
        open={target !== null}
        onClose={close}
        title={`${target ?? ''} 재구축`}
        className="w-[480px]"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <p className="typography-subtext-medium text-on-surface-variant">
            새 세대로 처음부터 다시 적재하고, 끝나면 이전 세대를 폐기해요.
            사유는 운영 기록에 남아요.
          </p>
          <TextArea
            label="재구축 사유"
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            disabled={rebuild.isPending}
          />
          {rebuild.error && (
            <p role="alert" className="typography-subtext-medium text-error">
              {getHttpErrorMessage(rebuild.error, '요청하지 못했어요.')}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="weak"
              color="neutral"
              disabled={rebuild.isPending}
              onClick={close}
            >
              취소
            </Button>
            <Button
              type="submit"
              color="danger"
              disabled={rebuild.isPending || !reason.trim()}
            >
              재구축 요청
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
