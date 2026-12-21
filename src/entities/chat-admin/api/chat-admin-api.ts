import { queryOptions } from '@tanstack/react-query';

import { instance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';
import {
  type ProjectionStatus,
  type QuarantineRecord,
  type QuarantineStatus,
  type QuarantineSummary,
  type RetryFailedResult,
  type SearchIndexStatus,
} from '@/entities/chat-admin/model/chat-admin';

const BASE = '/chat/chat/admin';

/** 격리된 메시지의 원인별 건수 */
export async function getQuarantineSummary(): Promise<QuarantineSummary[]> {
  const { data } = await instance.get<ApiResponse<QuarantineSummary[]>>(
    `${BASE}/message-quarantine`,
  );
  return data.data;
}

/** 최근 관측 순서로 최대 100건 */
export async function getQuarantineRecords(
  status?: QuarantineStatus,
): Promise<QuarantineRecord[]> {
  const { data } = await instance.get<ApiResponse<QuarantineRecord[]>>(
    `${BASE}/message-quarantine/records`,
    { params: status ? { status } : undefined },
  );
  return data.data;
}

export async function postQuarantineAction(
  recordId: string,
  action: 'reprocess' | 'discard',
): Promise<void> {
  await instance.post(
    `${BASE}/message-quarantine/${encodeURIComponent(recordId)}/${action}`,
  );
}

export async function getSearchIndexStatus(): Promise<SearchIndexStatus> {
  const { data } = await instance.get<ApiResponse<SearchIndexStatus>>(
    `${BASE}/message-search`,
  );
  return data.data;
}

export async function postRetryFailedIndexing(): Promise<RetryFailedResult> {
  const { data } = await instance.post<ApiResponse<RetryFailedResult>>(
    `${BASE}/message-search/retry-failed`,
  );
  return data.data;
}

/** resume이면 중단된 재구축을 같은 색인에서 이어 간다. 진행은 상태 조회로 본다. */
export async function postSearchIndexRebuild(resume: boolean): Promise<void> {
  await instance.post(`${BASE}/message-search/rebuild`, { resume });
}

export async function getProjections(): Promise<
  Record<string, ProjectionStatus>
> {
  const { data } = await instance.get<
    ApiResponse<Record<string, ProjectionStatus>>
  >(`${BASE}/projections`);
  return data.data;
}

export async function postProjectionRebuild(
  stream: string,
  reason: string,
): Promise<void> {
  await instance.post(
    `${BASE}/projections/${encodeURIComponent(stream)}/rebuild`,
    { reason },
  );
}

export const chatAdminQueries = {
  all: () => ['chat-admin'] as const,
  quarantineSummary: () =>
    queryOptions({
      queryKey: [...chatAdminQueries.all(), 'quarantine', 'summary'],
      queryFn: getQuarantineSummary,
    }),
  quarantineRecords: (status?: QuarantineStatus) =>
    queryOptions({
      queryKey: [...chatAdminQueries.all(), 'quarantine', 'records', status],
      queryFn: () => getQuarantineRecords(status),
    }),
  searchIndex: () =>
    queryOptions({
      queryKey: [...chatAdminQueries.all(), 'search-index'],
      queryFn: getSearchIndexStatus,
      // 재구축 진행을 지켜볼 수 있게 자주 다시 받는다.
      refetchInterval: (query) =>
        query.state.data?.rebuildRunning ? 5000 : 30000,
    }),
  projections: () =>
    queryOptions({
      queryKey: [...chatAdminQueries.all(), 'projections'],
      queryFn: getProjections,
      refetchInterval: 15000,
    }),
} as const;
