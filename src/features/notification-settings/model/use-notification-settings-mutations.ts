'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  notificationSettingsQueries,
  putAccountNotificationSettings,
  putChannelNotificationSettings,
} from '@/entities/notification/api/notification-settings-api';
import {
  type AccountNotificationSettings,
  type ChannelNotificationSettings,
} from '@/entities/notification/model/notification';

export function useSaveAccountNotificationSettings(accountId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (settings: AccountNotificationSettings) =>
      putAccountNotificationSettings(accountId, settings),
    onSuccess: (saved) =>
      queryClient.setQueryData(
        notificationSettingsQueries.account(accountId).queryKey,
        (prev) => ({ ...prev, ...saved }),
      ),
  });
}

export function useSaveChannelNotificationSettings(
  accountId: number,
  channelId: number,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (settings: ChannelNotificationSettings) =>
      putChannelNotificationSettings(accountId, channelId, settings),
    onSuccess: (saved) =>
      queryClient.setQueryData(
        notificationSettingsQueries.channel(accountId, channelId).queryKey,
        saved,
      ),
  });
}
