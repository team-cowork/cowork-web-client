import { channelPath, dmPath, teamCalendarPath } from '@/shared/model/paths';

/**
 * 알림 스트림이 보내는 알림. cowork-notification의 SSE 페이로드와 같다.
 * 서버가 방해 금지·알림 수준·음소거를 이미 걸러서 보낸다.
 */
export interface AppNotification {
  /** 같은 알림이 다시 올 수 있어 이 값으로 중복을 거른다. */
  eventId: string;
  type: AppNotificationType | string;
  title: string;
  body: string;
  /** 채널과 관계없는 알림이면 0 */
  channelId: number;
  /** 팀과 관계없는 알림(DM 등)이면 0 */
  teamId: number;
}

export type AppNotificationType =
  | 'CHAT_MESSAGE'
  | 'MEMBER_INVITED'
  | 'MEMBER_REMOVED'
  | 'PROJECT_TASK_ASSIGNED'
  | 'GITHUB_COMMENT_CREATED'
  | 'CALENDAR_EVENT_REMINDER'
  | 'SCHEDULED_MESSAGE_FAILED';

export function parseNotification(data: string): AppNotification | null {
  try {
    const value = JSON.parse(data) as Partial<AppNotification>;
    if (typeof value.eventId !== 'string' || !value.eventId) return null;

    return {
      eventId: value.eventId,
      type: String(value.type ?? ''),
      title: String(value.title ?? '알림'),
      body: String(value.body ?? ''),
      channelId: Number(value.channelId) || 0,
      teamId: Number(value.teamId) || 0,
    };
  } catch {
    return null;
  }
}

/** 알림을 눌렀을 때 열 화면. 갈 곳이 없으면 null */
export function notificationLink(notification: AppNotification): string | null {
  const { type, channelId, teamId } = notification;

  if (type === 'CALENDAR_EVENT_REMINDER') {
    return teamId > 0 ? teamCalendarPath(teamId) : null;
  }
  if (channelId > 0) {
    return teamId > 0 ? channelPath(teamId, channelId) : dmPath(channelId);
  }
  return null;
}

export const NOTIFICATION_LEVELS = ['ALL', 'MENTIONS', 'NONE'] as const;
export type NotificationLevel = (typeof NOTIFICATION_LEVELS)[number];

export const NOTIFICATION_LEVEL_LABEL: Record<NotificationLevel, string> = {
  ALL: '모든 메시지',
  MENTIONS: '@멘션만',
  NONE: '받지 않음',
};

/** 채널은 계정·팀 기본값을 따르는 DEFAULT가 더 있다. */
export type ChannelNotificationLevel = NotificationLevel | 'DEFAULT';

export interface ChannelNotificationSettings {
  notification_level?: ChannelNotificationLevel;
  /** 이 시각까지 음소거. null이면 음소거 안 함 */
  muted_until?: string | null;
}

/** 방해 금지 예약. 시각은 계정 시간대 기준이고, end가 start보다 이르면 자정을 넘긴다. */
export interface DndSchedule {
  enabled: boolean;
  /** HH:mm */
  start: string;
  /** HH:mm */
  end: string;
}

export interface AccountNotificationSettings {
  notification_level?: NotificationLevel;
  dnd_schedule?: DndSchedule;
  timezone?: string;
}
