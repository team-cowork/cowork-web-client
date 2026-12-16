import { queryOptions } from '@tanstack/react-query';

import { instance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';
import {
  type AccountNotificationSettings,
  type ChannelNotificationSettings,
} from '@/entities/notification/model/notification';

const accountPath = (accountId: number) =>
  `/preference/preferences/account/${accountId}`;
const channelPath = (accountId: number, channelId: number) =>
  `${accountPath(accountId)}/channels/${channelId}/notification`;

export async function getAccountNotificationSettings(
  accountId: number,
): Promise<AccountNotificationSettings> {
  const { data } = await instance.get<ApiResponse<AccountNotificationSettings>>(
    accountPath(accountId),
  );
  return data.data ?? {};
}

/** 보낸 항목만 바꾸고 나머지 계정 설정은 그대로 둔다. */
export async function putAccountNotificationSettings(
  accountId: number,
  settings: AccountNotificationSettings,
): Promise<AccountNotificationSettings> {
  const { data } = await instance.put<ApiResponse<AccountNotificationSettings>>(
    accountPath(accountId),
    settings,
  );
  return data.data ?? {};
}

export async function getChannelNotificationSettings(
  accountId: number,
  channelId: number,
): Promise<ChannelNotificationSettings> {
  const { data } = await instance.get<ApiResponse<ChannelNotificationSettings>>(
    channelPath(accountId, channelId),
  );
  return data.data ?? {};
}

/** 채널 알림 설정은 통째로 바꾼다. 빠진 항목은 기본값(DEFAULT, 음소거 없음)이 된다. */
export async function putChannelNotificationSettings(
  accountId: number,
  channelId: number,
  settings: ChannelNotificationSettings,
): Promise<ChannelNotificationSettings> {
  const { data } = await instance.put<ApiResponse<ChannelNotificationSettings>>(
    channelPath(accountId, channelId),
    settings,
  );
  return data.data ?? {};
}

export const notificationSettingsQueries = {
  all: () => ['notification-settings'] as const,
  account: (accountId: number) =>
    queryOptions({
      queryKey: [...notificationSettingsQueries.all(), 'account', accountId],
      queryFn: () => getAccountNotificationSettings(accountId),
    }),
  channel: (accountId: number, channelId: number) =>
    queryOptions({
      queryKey: [
        ...notificationSettingsQueries.all(),
        'channel',
        accountId,
        channelId,
      ],
      queryFn: () => getChannelNotificationSettings(accountId, channelId),
    }),
} as const;
