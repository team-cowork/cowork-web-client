import { instance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';
import {
  type CreateScheduledMessageRequest,
  type ScheduledMessage,
  type UpdateScheduledMessageRequest,
} from '@/entities/scheduled-message/model/scheduled-message';

/** 대기 중인 예약(발송 시각 순)과 최근 30일 안에 실패한 예약을 최대 100건 받는다. */
export async function getScheduledMessages(): Promise<ScheduledMessage[]> {
  const { data } = await instance.get<ApiResponse<ScheduledMessage[]>>(
    '/chat/chat/scheduled-messages',
  );

  return data.data;
}

/** 같은 clientMessageId로 다시 요청하면 처음 만든 예약을 돌려준다. */
export async function postScheduledMessage(
  channelId: number,
  request: CreateScheduledMessageRequest,
): Promise<ScheduledMessage> {
  const { data } = await instance.post<ApiResponse<ScheduledMessage>>(
    `/chat/chat/channels/${channelId}/scheduled-messages`,
    request,
  );

  return data.data;
}

/** PENDING 예약의 내용과 발송 시각만 바꿀 수 있다. */
export async function patchScheduledMessage(
  scheduledMessageId: string,
  request: UpdateScheduledMessageRequest,
): Promise<ScheduledMessage> {
  const { data } = await instance.patch<ApiResponse<ScheduledMessage>>(
    `/chat/chat/scheduled-messages/${scheduledMessageId}`,
    request,
  );

  return data.data;
}

/** PENDING 예약은 취소하고, FAILED 예약은 목록에서 지운다. */
export async function deleteScheduledMessage(
  scheduledMessageId: string,
): Promise<void> {
  await instance.delete(`/chat/chat/scheduled-messages/${scheduledMessageId}`);
}
