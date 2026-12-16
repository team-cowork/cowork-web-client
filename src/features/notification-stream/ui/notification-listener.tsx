'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

import { usePathname, useRouter } from 'next/navigation';

import { useQueryClient } from '@tanstack/react-query';

import { BellIcon, useToast } from '@team-cowork/design-system';

import { showBrowserNotification } from '@/shared/lib/browser-notification';
import { subscribeNotificationStream } from '@/entities/notification/api/notification-stream';
import {
  type AppNotification,
  notificationLink,
} from '@/entities/notification/model/notification';
import { scheduledMessageQueries } from '@/entities/scheduled-message/api/scheduled-message-queries';

/** 다시 온 알림을 거를 때 기억해 둘 eventId 수 */
const SEEN_LIMIT = 200;

/**
 * 로그인한 화면에서 알림 스트림을 듣는다. 디스코드처럼 창을 보고 있으면 화면 안 토스트로,
 * 다른 탭이나 창을 보고 있으면 OS 알림으로 띄운다. 무엇을 보낼지는 서버가 알림 설정으로 거른다.
 */
export function NotificationListener() {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const seen = useRef<string[]>([]);

  const handle = useEffectEvent((notification: AppNotification) => {
    // 서버는 같은 알림을 다시 보낼 수 있다(at-least-once).
    if (seen.current.includes(notification.eventId)) return;
    seen.current = [...seen.current, notification.eventId].slice(-SEEN_LIMIT);

    if (notification.type === 'SCHEDULED_MESSAGE_FAILED') {
      void queryClient.invalidateQueries({
        queryKey: scheduledMessageQueries.all(),
      });
    }

    const link = notificationLink(notification);
    const watching =
      document.visibilityState === 'visible' && document.hasFocus();

    if (!watching) {
      showBrowserNotification({
        title: notification.title,
        body: notification.body,
        tag: notification.eventId,
        onClick: link ? () => router.push(link) : undefined,
      });
      return;
    }

    // 지금 보고 있는 채널의 메시지 알림은 이미 화면에 보이므로 띄우지 않는다.
    if (notification.type === 'CHAT_MESSAGE' && link === pathname) return;

    toast(
      notification.body
        ? `${notification.title} · ${notification.body}`
        : notification.title,
      {
        icon: <BellIcon />,
        action: link ? (
          <button
            type="button"
            onClick={() => router.push(link)}
            className="cursor-pointer typography-label-x-small text-primary hover:underline"
          >
            열기
          </button>
        ) : undefined,
      },
    );
  });

  useEffect(
    () =>
      subscribeNotificationStream({
        onNotification: (notification) => handle(notification),
      }),
    [],
  );

  return null;
}
