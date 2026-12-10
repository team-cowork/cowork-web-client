/** 채팅 운영 도구에 필요한 계정 권한 */
export const CHAT_ADMIN_PERMISSIONS = {
  quarantine: 'manage_chat_message_quarantine',
  searchIndex: 'manage_chat_search_index',
  viewProjections: 'view_chat_projections',
  rebuildProjections: 'rebuild_chat_projections',
} as const;

export const CHAT_ADMIN_PERMISSION_KEYS = Object.values(CHAT_ADMIN_PERMISSIONS);

export const QUARANTINE_STATUSES = [
  'QUARANTINED',
  'REPROCESS_REQUESTED',
  'PROCESSING',
  'REPROCESSED',
  'DISCARDED',
] as const;
export type QuarantineStatus = (typeof QUARANTINE_STATUSES)[number];

export const QUARANTINE_STATUS_LABEL: Record<QuarantineStatus, string> = {
  QUARANTINED: '격리됨',
  REPROCESS_REQUESTED: '재처리 요청됨',
  PROCESSING: '처리 중',
  REPROCESSED: '재처리됨',
  DISCARDED: '폐기됨',
};

export type QuarantineErrorType =
  'JSON_ERROR' | 'CONTRACT_ERROR' | 'SCOPE_ERROR';

export interface QuarantineSummary {
  errorType?: string;
  reasonCode?: string;
  count?: number;
}

/** payload와 eventKey는 서버가 주지 않는다. */
export interface QuarantineRecord {
  _id: string;
  groupId: string;
  topic: string;
  partition: number;
  messageOffset: string;
  payloadTruncated: boolean;
  payloadBytes: number;
  contractVersion: number;
  errorType: QuarantineErrorType;
  reasonCode: string;
  reason: string;
  firstObservedAt: string;
  lastObservedAt: string;
  reprocessRequestedAt: string | null;
  processingStartedAt: string | null;
  processedAt: string | null;
  discardedAt: string | null;
  expiresAt: string;
  lastReprocessError: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * 레코드에는 상태 값이 없어 시각으로 추정한다.
 * 상태로 걸러 받았으면 그 상태를 그대로 쓰는 편이 정확하다.
 */
export function estimateQuarantineStatus(
  record: QuarantineRecord,
): QuarantineStatus {
  if (record.discardedAt) return 'DISCARDED';
  if (record.processedAt) return 'REPROCESSED';
  if (record.processingStartedAt && !record.lastReprocessError) {
    return 'PROCESSING';
  }
  if (record.reprocessRequestedAt && !record.lastReprocessError) {
    return 'REPROCESS_REQUESTED';
  }
  return 'QUARANTINED';
}

export interface SearchIndexStatus {
  /** PENDING, PROCESSING, SYNCED, FAILED, DELETING, SKIPPED 별 건수 */
  messages: Record<string, number>;
  /** PENDING, PROCESSING, DELETED, FAILED 별 삭제 작업 건수 */
  tombstones: Record<string, number>;
  aliasTargets: string[];
  indexScopeMessages: number;
  oldestPendingAt: string | null;
  rebuildRunning: boolean;
  lastRebuildStartedAt: string | null;
  lastRebuildSucceededAt: string | null;
  lastRebuildFailedAt: string | null;
  lastRebuildIndex: string | null;
  lastRebuildError: string | null;
}

export interface RetryFailedResult {
  messages?: number;
  tombstones?: number;
}

export type ProjectionMode = 'BOOTSTRAP' | 'INCREMENTAL' | 'REBUILD';

export interface ProjectionPartition {
  partition: number;
  startOffset?: string;
  currentOffset?: string;
  targetOffset: string;
  lowOffset: string;
  lag?: string;
}

export interface ProjectionStatus {
  ready: boolean;
  mode: ProjectionMode;
  datasetGeneration: string;
  topicId?: string;
  reason?: string;
  /** 세대 폐기 확인을 기다리는 재구축 사유 */
  retirementReason?: string;
  partitions: ProjectionPartition[];
}

export const PROJECTION_MODE_LABEL: Record<ProjectionMode, string> = {
  BOOTSTRAP: '초기 적재',
  INCREMENTAL: '실시간 반영',
  REBUILD: '재구축',
};
