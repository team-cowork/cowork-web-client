'use client';

import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
  BellIcon,
  Button,
  LoadingPane,
  Modal,
  OptionCard,
} from '@team-cowork/design-system';

import { useSaveChannelNotificationSettings } from '@/features/notification-settings/model/use-notification-settings-mutations';
import { notificationSettingsQueries } from '@/entities/notification/api/notification-settings-api';
import {
  type ChannelNotificationLevel,
  type ChannelNotificationSettings,
  NOTIFICATION_LEVEL_LABEL,
} from '@/entities/notification/model/notification';
import { userQueries } from '@/entities/user/api/user-queries';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/date-time-local';

const LEVELS: { value: ChannelNotificationLevel; description: string }[] = [
  { value: 'DEFAULT', description: '계정 알림 설정을 따라요.' },
  { value: 'ALL', description: '이 채널의 모든 메시지를 알려요.' },
  { value: 'MENTIONS', description: '나를 멘션하거나 답글을 달 때만 알려요.' },
  { value: 'NONE', description: '멘션과 답글만 알리고 나머지는 받지 않아요.' },
];

const LEVEL_LABEL: Record<ChannelNotificationLevel, string> = {
  DEFAULT: '기본값',
  ...NOTIFICATION_LEVEL_LABEL,
};

/** 음소거 기간(분). null이면 직접 풀 때까지 */
const MUTE_OPTIONS: { label: string; minutes: number | null }[] = [
  { label: '15분', minutes: 15 },
  { label: '1시간', minutes: 60 },
  { label: '8시간', minutes: 8 * 60 },
  { label: '24시간', minutes: 24 * 60 },
  { label: '직접 풀 때까지', minutes: null },
];

/** 직접 풀 때까지 음소거할 때 보내는 먼 미래 시각 */
const MUTE_FOREVER = '9999-12-31T23:59:59Z';

function ChannelNotificationForm({
  accountId,
  channelId,
  settings,
  fetchedAt,
}: {
  accountId: number;
  channelId: number;
  settings: ChannelNotificationSettings;
  fetchedAt: number;
}) {
  const save = useSaveChannelNotificationSettings(accountId, channelId);
  const level = settings.notification_level ?? 'DEFAULT';
  const mutedUntil = settings.muted_until ?? null;
  const muted =
    mutedUntil !== null && new Date(mutedUntil).getTime() > fetchedAt;

  // PUT은 통째로 바꾸므로 바꾸지 않은 값도 같이 보낸다.
  const update = (next: ChannelNotificationSettings) =>
    save.mutate({
      notification_level: level,
      muted_until: mutedUntil,
      ...next,
    });

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2">
        <h3 className="typography-label-x-small text-on-surface-variant">
          알림 받을 메시지
        </h3>
        <div className="flex flex-col gap-2">
          {LEVELS.map((option) => (
            <OptionCard
              key={option.value}
              label={LEVEL_LABEL[option.value]}
              description={option.description}
              selected={level === option.value}
              disabled={save.isPending}
              onClick={() => update({ notification_level: option.value })}
            />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="typography-label-x-small text-on-surface-variant">
          음소거
        </h3>
        <p className="typography-subtext-medium text-on-surface-variant">
          {muted
            ? mutedUntil === MUTE_FOREVER
              ? '직접 풀 때까지 음소거 중이에요.'
              : `${formatDateTime(mutedUntil)}까지 음소거 중이에요.`
            : '음소거하면 멘션과 답글 말고는 알리지 않아요.'}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {MUTE_OPTIONS.map((option) => (
            <Button
              key={option.label}
              size="S"
              variant="weak"
              color="neutral"
              disabled={save.isPending}
              onClick={() =>
                update({
                  muted_until:
                    option.minutes === null
                      ? MUTE_FOREVER
                      : new Date(
                          Date.now() + option.minutes * 60 * 1000,
                        ).toISOString(),
                })
              }
            >
              {option.label}
            </Button>
          ))}
          {muted && (
            <Button
              size="S"
              disabled={save.isPending}
              onClick={() => update({ muted_until: null })}
            >
              음소거 풀기
            </Button>
          )}
        </div>
      </section>

      {save.error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(save.error, '알림 설정을 저장하지 못했어요.')}
        </p>
      )}
    </div>
  );
}

/** 채널 헤더의 알림 버튼. 채널마다 알림 수준과 음소거를 정한다. */
export function ChannelNotificationButton({
  channelId,
  channelName,
}: {
  channelId: number;
  channelName: string;
}) {
  const [open, setOpen] = useState(false);
  const { data: me } = useQuery(userQueries.me());
  const {
    data: settings,
    dataUpdatedAt,
    error,
  } = useQuery({
    ...notificationSettingsQueries.channel(me?.id ?? 0, channelId),
    enabled: !!me,
  });

  const muted =
    !!settings?.muted_until &&
    new Date(settings.muted_until).getTime() > dataUpdatedAt;
  const silent = muted || settings?.notification_level === 'NONE';

  return (
    <>
      <button
        type="button"
        aria-label={silent ? '채널 알림 설정 (꺼짐)' : '채널 알림 설정'}
        onClick={() => setOpen(true)}
        className={cn(
          'relative cursor-pointer text-on-surface-variant hover:text-on-surface',
          silent && 'opacity-50',
        )}
      >
        <BellIcon size={20} />
        {silent && (
          <span
            aria-hidden
            className="absolute top-1/2 left-1/2 h-0.5 w-6 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-current"
          />
        )}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`# ${channelName} 알림`}
        className="w-[440px]"
      >
        {error ? (
          <p className="typography-subtext-medium text-error">
            {getHttpErrorMessage(error, '알림 설정을 불러오지 못했어요.')}
          </p>
        ) : settings && me ? (
          <ChannelNotificationForm
            accountId={me.id}
            channelId={channelId}
            settings={settings}
            fetchedAt={dataUpdatedAt}
          />
        ) : (
          <LoadingPane label="알림 설정을 불러오는 중" />
        )}
      </Modal>
    </>
  );
}
