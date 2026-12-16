'use client';

import { useState } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import {
  Button,
  SegmentedControl,
  SettingRow,
  Switch,
  TextField,
} from '@team-cowork/design-system';

import { useSaveAccountNotificationSettings } from '@/features/notification-settings/model/use-notification-settings-mutations';
import {
  type BrowserNotificationPermission,
  browserNotificationPermission,
  requestBrowserNotificationPermission,
  showBrowserNotification,
} from '@/shared/lib/browser-notification';
import { browserTimeZone } from '@/entities/calendar/model/calendar';
import { notificationSettingsQueries } from '@/entities/notification/api/notification-settings-api';
import {
  type DndSchedule,
  NOTIFICATION_LEVELS,
  NOTIFICATION_LEVEL_LABEL,
  type NotificationLevel,
} from '@/entities/notification/model/notification';
import { userQueries } from '@/entities/user/api/user-queries';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { SettingsCard } from '@/shared/ui/settings-card';

const PERMISSION_TEXT: Record<BrowserNotificationPermission, string> = {
  granted: '켜져 있어요. 다른 탭을 보고 있을 때도 알림이 떠요.',
  default: '꺼져 있어요. 켜면 다른 탭을 보고 있을 때도 알림이 떠요.',
  denied:
    '브라우저에서 막혀 있어요. 주소창 왼쪽 사이트 설정에서 알림을 허용해 주세요.',
  unsupported: '이 브라우저는 알림을 지원하지 않아요.',
};

function BrowserNotificationCard() {
  const [permission, setPermission] = useState(browserNotificationPermission);

  return (
    <SettingsCard title="브라우저 알림">
      <p className="typography-subtext-medium text-on-surface-variant">
        {PERMISSION_TEXT[permission]}
      </p>
      <p className="typography-subtext-small text-on-surface-variant">
        탭이 열려 있는 동안만 받을 수 있어요. 탭을 닫으면 모바일 앱 알림으로
        받아요.
      </p>
      <div className="flex flex-wrap gap-2">
        {permission === 'default' && (
          <Button
            size="S"
            onClick={() =>
              void requestBrowserNotificationPermission().then(setPermission)
            }
          >
            브라우저 알림 켜기
          </Button>
        )}
        {permission === 'granted' && (
          <Button
            size="S"
            variant="weak"
            color="neutral"
            onClick={() =>
              showBrowserNotification({
                title: 'cowork 알림',
                body: '알림이 이렇게 보여요.',
                tag: 'cowork-test',
              })
            }
          >
            테스트 알림 보내기
          </Button>
        )}
      </div>
    </SettingsCard>
  );
}

function DndScheduleForm({
  initial,
  pending,
  onSave,
}: {
  initial: DndSchedule | undefined;
  pending: boolean;
  onSave: (schedule: DndSchedule) => void;
}) {
  const [enabled, setEnabled] = useState(initial?.enabled ?? false);
  const [start, setStart] = useState(initial?.start ?? '22:00');
  const [end, setEnd] = useState(initial?.end ?? '08:00');
  const dirty =
    enabled !== (initial?.enabled ?? false) ||
    start !== (initial?.start ?? '22:00') ||
    end !== (initial?.end ?? '08:00');

  return (
    <div className="flex flex-col gap-3">
      <SettingRow
        label="방해 금지 예약"
        description="정한 시간에는 멘션을 포함한 모든 알림을 받지 않아요. 끝 시각이 시작보다 이르면 다음 날까지 이어져요."
      >
        <Switch
          aria-label="방해 금지 예약"
          checked={enabled}
          disabled={pending}
          onCheckedChange={setEnabled}
        />
      </SettingRow>
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="시작"
          type="time"
          value={start}
          disabled={pending || !enabled}
          onChange={(event) => setStart(event.target.value)}
        />
        <TextField
          label="끝"
          type="time"
          value={end}
          disabled={pending || !enabled}
          onChange={(event) => setEnd(event.target.value)}
        />
      </div>
      <div className="flex justify-end">
        <Button
          size="S"
          disabled={pending || !dirty || !start || !end}
          onClick={() => onSave({ enabled, start, end })}
        >
          저장
        </Button>
      </div>
    </div>
  );
}

/** 계정 알림 설정. 무엇을 보낼지는 서버가 이 설정으로 거른다. */
export function NotificationSettings() {
  const { data: me } = useSuspenseQuery(userQueries.me());
  const { data: settings } = useSuspenseQuery(
    notificationSettingsQueries.account(me.id),
  );
  const save = useSaveAccountNotificationSettings(me.id);
  // 방해 금지 시각은 계정 시간대 기준이다. 아직 없으면 이 브라우저의 시간대로 맞춘다.
  const timezone = settings.timezone ?? browserTimeZone();

  return (
    <div className="flex flex-col gap-3.5">
      <BrowserNotificationCard />

      <SettingsCard title="기본 알림">
        <p className="typography-subtext-medium text-on-surface-variant">
          채널 알림을 따로 정하지 않았을 때 따르는 값이에요.
          {!settings.notification_level && ' 지금은 팀 기본값을 따라요.'}
        </p>
        <SegmentedControl
          options={NOTIFICATION_LEVELS.map((level) => ({
            label: NOTIFICATION_LEVEL_LABEL[level],
            value: level,
          }))}
          value={settings.notification_level ?? 'ALL'}
          onChange={(level: NotificationLevel) =>
            save.mutate({ notification_level: level })
          }
          className="self-start"
        />
      </SettingsCard>

      <SettingsCard title="방해 금지">
        <DndScheduleForm
          key={JSON.stringify(settings.dnd_schedule ?? null)}
          initial={settings.dnd_schedule}
          pending={save.isPending}
          onSave={(schedule) =>
            save.mutate({
              dnd_schedule: schedule,
              ...(!settings.timezone && { timezone }),
            })
          }
        />
        <p className="typography-subtext-small text-on-surface-variant">
          시간대: {timezone}
        </p>
      </SettingsCard>

      {save.error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(save.error, '알림 설정을 저장하지 못했어요.')}
        </p>
      )}
    </div>
  );
}
