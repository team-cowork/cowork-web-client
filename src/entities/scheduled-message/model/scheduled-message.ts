export type ScheduledMessageStatus =
  'PENDING' | 'DISPATCHING' | 'SENT' | 'FAILED' | 'CANCELED';

export type ScheduledMessageFailureReason =
  | 'MESSAGE_SEND_DENIED'
  | 'FILE_ATTACH_DENIED'
  | 'CHANNEL_NOT_FOUND'
  | 'CHANNEL_ARCHIVED'
  | 'DM_BLOCKED'
  | 'TOO_MANY_MENTIONS'
  | 'DISPATCH_TIMEOUT';

export interface ScheduledMessageAttachment {
  name: string;
  objectKey?: string;
  size: number;
  mimeType: string;
  spoiler: boolean;
}

export interface ScheduledMessage {
  id: string;
  channelId: number;
  content: string;
  type: 'TEXT' | 'FILE';
  attachments: ScheduledMessageAttachment[];
  scheduledAt: string;
  status: ScheduledMessageStatus;
  /** FAILED가 아니면 null */
  failureReason: ScheduledMessageFailureReason | null;
  createdAt: string;
}

export interface CreateScheduledMessageRequest {
  content: string;
  type?: 'TEXT' | 'FILE';
  attachments?: { objectKey: string; spoiler?: boolean }[];
  /** 지금부터 1분 뒤 ~ 120일 뒤. 시간대 표기가 있어야 한다. */
  scheduledAt: string;
  clientMessageId?: string;
}

export interface UpdateScheduledMessageRequest {
  content?: string;
  scheduledAt?: string;
}

/** 서버가 받는 예약 시각 범위 */
export const SCHEDULE_MIN_LEAD_MS = 60 * 1000;
export const SCHEDULE_MAX_LEAD_MS = 120 * 24 * 60 * 60 * 1000;

export const SCHEDULED_MESSAGE_STATUS_LABEL: Record<
  ScheduledMessageStatus,
  string
> = {
  PENDING: '대기 중',
  DISPATCHING: '보내는 중',
  SENT: '보냄',
  FAILED: '보내지 못함',
  CANCELED: '취소됨',
};

export const SCHEDULED_MESSAGE_FAILURE_LABEL: Record<
  ScheduledMessageFailureReason,
  string
> = {
  MESSAGE_SEND_DENIED: '이 채널에 메시지를 보낼 권한이 없어요.',
  FILE_ATTACH_DENIED: '파일을 첨부할 권한이 없어요.',
  CHANNEL_NOT_FOUND: '채널이 삭제됐어요.',
  CHANNEL_ARCHIVED: '채널이 보관됐어요.',
  DM_BLOCKED: '상대가 메시지를 받지 않도록 막았어요.',
  TOO_MANY_MENTIONS: '멘션이 너무 많아요.',
  DISPATCH_TIMEOUT: '정해진 시각에 보내지 못했어요.',
};

/** 수정·취소할 수 있는 예약인지. 발송 중이거나 끝난 예약은 바꿀 수 없다. */
export const isEditableScheduledMessage = (message: ScheduledMessage) =>
  message.status === 'PENDING';
