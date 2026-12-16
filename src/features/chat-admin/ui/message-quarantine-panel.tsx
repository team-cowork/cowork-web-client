'use client';

import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  Badge,
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  LoadingPane,
} from '@team-cowork/design-system';

import {
  chatAdminQueries,
  postQuarantineAction,
} from '@/entities/chat-admin/api/chat-admin-api';
import {
  QUARANTINE_STATUSES,
  QUARANTINE_STATUS_LABEL,
  type QuarantineRecord,
  type QuarantineStatus,
  estimateQuarantineStatus,
} from '@/entities/chat-admin/model/chat-admin';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDateTime } from '@/shared/lib/date-time-local';
import { SelectField } from '@/shared/ui/select-field';

type Filter = QuarantineStatus | 'ALL';

function Summary() {
  const { data: summary } = useQuery(chatAdminQueries.quarantineSummary());
  if (!summary?.length) return null;

  return (
    <ul className="flex flex-wrap gap-2">
      {summary.map((item) => (
        <li
          key={`${item.errorType}-${item.reasonCode}`}
          className="flex items-center gap-2 bg-surface-container px-3 py-1.5 pixel-notch"
        >
          <span className="typography-label-x-small text-on-surface">
            {item.errorType}
          </span>
          <span className="typography-subtext-small text-on-surface-variant">
            {item.reasonCode}
          </span>
          <Badge color="red">{item.count ?? 0}</Badge>
        </li>
      ))}
    </ul>
  );
}

function RecordRow({
  record,
  status,
  onAction,
}: {
  record: QuarantineRecord;
  status: QuarantineStatus;
  onAction: (action: 'reprocess' | 'discard') => void;
}) {
  return (
    <li className="flex flex-col gap-1.5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge color={status === 'QUARANTINED' ? 'red' : 'neutral'}>
          {QUARANTINE_STATUS_LABEL[status]}
        </Badge>
        <span className="typography-label-small text-on-surface">
          {record.errorType} · {record.reasonCode}
        </span>
      </div>
      <p className="typography-subtext-medium break-all text-on-surface">
        {record.reason}
      </p>
      <p className="typography-subtext-small font-mono break-all text-on-surface-variant">
        {record.topic} #{record.partition} @{record.messageOffset} ·{' '}
        {record.payloadBytes}B{record.payloadTruncated && ' (잘림)'} · v
        {record.contractVersion}
      </p>
      <p className="typography-subtext-small text-on-surface-variant">
        처음 {formatDateTime(record.firstObservedAt)} · 마지막{' '}
        {formatDateTime(record.lastObservedAt)} · 보관 기한{' '}
        {formatDateTime(record.expiresAt)}
      </p>
      {record.lastReprocessError && (
        <p className="typography-subtext-small break-all text-error">
          재처리 실패: {record.lastReprocessError}
        </p>
      )}
      {status === 'QUARANTINED' && (
        <div className="flex gap-1.5">
          <Button size="S" variant="weak" onClick={() => onAction('reprocess')}>
            재처리
          </Button>
          <Button
            size="S"
            variant="weak"
            color="danger"
            onClick={() => onAction('discard')}
          >
            폐기
          </Button>
        </div>
      )}
    </li>
  );
}

/** 처리하지 못하고 격리한 메시지 이벤트. 원인을 확인하고 재처리하거나 폐기한다. */
export function MessageQuarantinePanel() {
  const [filter, setFilter] = useState<Filter>('QUARANTINED');
  const status = filter === 'ALL' ? undefined : filter;
  const {
    data: records,
    isLoading,
    error,
    refetch,
  } = useQuery(chatAdminQueries.quarantineRecords(status));
  const [pending, setPending] = useState<{
    record: QuarantineRecord;
    action: 'reprocess' | 'discard';
  } | null>(null);
  const queryClient = useQueryClient();
  const act = useMutation({
    mutationFn: ({
      record,
      action,
    }: {
      record: QuarantineRecord;
      action: 'reprocess' | 'discard';
    }) => postQuarantineAction(record._id, action),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [...chatAdminQueries.all(), 'quarantine'],
      }),
  });

  const close = () => {
    setPending(null);
    act.reset();
  };

  return (
    <div className="flex flex-col gap-4">
      <Summary />
      <div className="flex flex-wrap items-end gap-2">
        <SelectField
          label="상태"
          className="w-48"
          value={filter}
          onChange={(event) => setFilter(event.target.value as Filter)}
        >
          {QUARANTINE_STATUSES.map((value) => (
            <option key={value} value={value}>
              {QUARANTINE_STATUS_LABEL[value]}
            </option>
          ))}
          <option value="ALL">전체</option>
        </SelectField>
        <Button
          size="S"
          variant="weak"
          color="neutral"
          className="mb-1"
          onClick={() => void refetch()}
        >
          새로 고침
        </Button>
      </div>

      {isLoading ? (
        <LoadingPane label="격리 레코드를 불러오는 중" />
      ) : error ? (
        <ErrorState
          title="격리 레코드를 불러오지 못했어요"
          description={getHttpErrorMessage(
            error,
            '잠시 후 다시 시도해 주세요.',
          )}
        />
      ) : !records?.length ? (
        <EmptyState title="해당 상태의 격리 레코드가 없어요" />
      ) : (
        <ul className="flex flex-col divide-y divide-outline-variant">
          {records.map((record) => (
            <RecordRow
              key={record._id}
              record={record}
              status={status ?? estimateQuarantineStatus(record)}
              onAction={(action) => setPending({ record, action })}
            />
          ))}
        </ul>
      )}

      <Dialog
        open={pending !== null}
        onClose={close}
        tone={pending?.action === 'discard' ? 'danger' : 'default'}
        title={
          pending?.action === 'discard'
            ? '이 레코드를 폐기할까요?'
            : '이 레코드를 다시 처리할까요?'
        }
        description={
          act.error
            ? getHttpErrorMessage(act.error, '요청하지 못했어요.')
            : pending?.action === 'discard'
              ? '폐기한 메시지는 다시 처리할 수 없어요.'
              : '같은 이벤트를 다시 처리하도록 요청해요.'
        }
      >
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={act.isPending}
          onClick={close}
        >
          취소
        </Button>
        <Button
          type="button"
          color={pending?.action === 'discard' ? 'danger' : 'brand'}
          disabled={act.isPending}
          onClick={() => pending && act.mutate(pending, { onSuccess: close })}
        >
          {pending?.action === 'discard' ? '폐기' : '재처리'}
        </Button>
      </Dialog>
    </div>
  );
}
