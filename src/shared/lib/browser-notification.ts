/** 브라우저 알림 권한 상태. 알림을 지원하지 않는 브라우저면 'unsupported' */
export type BrowserNotificationPermission =
  NotificationPermission | 'unsupported';

export function browserNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (browserNotificationPermission() === 'unsupported') return 'unsupported';
  return Notification.requestPermission();
}

/**
 * OS 알림을 띄운다. 같은 tag의 알림은 하나로 합쳐진다.
 * 누르면 창을 앞으로 가져오고 onClick을 부른다.
 */
export function showBrowserNotification({
  title,
  body,
  tag,
  onClick,
}: {
  title: string;
  body: string;
  tag: string;
  onClick?: () => void;
}): boolean {
  if (browserNotificationPermission() !== 'granted') return false;

  try {
    const notification = new Notification(title, {
      body,
      tag,
      icon: '/favicon.ico',
    });
    notification.onclick = () => {
      window.focus();
      onClick?.();
      notification.close();
    };
    return true;
  } catch {
    // 일부 모바일 브라우저는 페이지에서 Notification 생성자를 막는다.
    return false;
  }
}
