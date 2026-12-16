import { withDevCredential } from '@/shared/api/dev-credential';
import { refreshAccessToken } from '@/shared/api/instance';
import {
  type AppNotification,
  parseNotification,
} from '@/entities/notification/model/notification';
import { ACCESS_TOKEN_STORAGE_KEY } from '@/shared/model/token';

const STREAM_PATH = '/notification/notifications/stream';
const RETRY_BASE_DELAY_MS = 1000;
const RETRY_MAX_DELAY_MS = 60_000;
/** 서버가 30초마다 ping을 보내므로 이보다 오래 조용하면 끊긴 것으로 본다. */
const IDLE_TIMEOUT_MS = 75_000;

export type NotificationStreamStatus = 'connecting' | 'open' | 'closed';

export interface NotificationStreamHandlers {
  onNotification: (notification: AppNotification) => void;
  onStatus?: (status: NotificationStreamStatus) => void;
}

class UnauthorizedError extends Error {}

function streamUrl() {
  const base = process.env.NEXT_PUBLIC_BASE_URL ?? '';
  return withDevCredential(`${base.replace(/\/$/, '')}${STREAM_PATH}`);
}

async function accessToken(renew: boolean): Promise<string | null> {
  if (renew) sessionStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  return (
    sessionStorage.getItem(ACCESS_TOKEN_STORAGE_KEY) ??
    (await refreshAccessToken().catch(() => null))
  );
}

/**
 * SSE 본문을 읽어 이벤트마다 data를 넘긴다.
 * 빈 줄이 이벤트 끝이고, `:`로 시작하는 줄(ping)은 무시한다.
 */
async function readEvents(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: string, data: string) => void,
  onActivity: () => void,
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let event = 'message';
  let data: string[] = [];

  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    onActivity();
    buffer += decoder.decode(value, { stream: true });

    let newline = buffer.indexOf('\n');
    while (newline !== -1) {
      const line = buffer.slice(0, newline).replace(/\r$/, '');
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf('\n');

      if (line === '') {
        if (data.length > 0) onEvent(event, data.join('\n'));
        event = 'message';
        data = [];
      } else if (!line.startsWith(':')) {
        const colon = line.indexOf(':');
        const field = colon === -1 ? line : line.slice(0, colon);
        const content =
          colon === -1 ? '' : line.slice(colon + 1).replace(/^ /, '');
        if (field === 'event') event = content;
        else if (field === 'data') data.push(content);
      }
    }
  }
}

/**
 * 알림 스트림에 연결해 둔다. EventSource는 Authorization 헤더를 못 붙여 fetch로 읽는다.
 * 끊기면 간격을 늘려 가며 다시 붙고, 인증이 만료되면 토큰을 갱신해 바로 다시 붙는다.
 * 돌려준 함수를 부르면 연결을 끊고 다시 붙지 않는다.
 */
export function subscribeNotificationStream(
  handlers: NotificationStreamHandlers,
): () => void {
  let stopped = false;
  let retryCount = 0;
  let controller: AbortController | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  const resetIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => controller?.abort(), IDLE_TIMEOUT_MS);
  };

  const connect = async (renewToken: boolean) => {
    if (stopped) return;
    handlers.onStatus?.('connecting');
    controller = new AbortController();

    try {
      const token = await accessToken(renewToken);
      if (!token) throw new UnauthorizedError();

      const response = await fetch(streamUrl(), {
        headers: {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
        signal: controller.signal,
      });
      if (response.status === 401) throw new UnauthorizedError();
      if (!response.ok || !response.body) {
        throw new Error(`notification stream ${response.status}`);
      }

      resetIdle();
      await readEvents(
        response.body,
        (event, data) => {
          if (event === 'connected') {
            retryCount = 0;
            handlers.onStatus?.('open');
            return;
          }
          const notification = parseNotification(data);
          if (notification) handlers.onNotification(notification);
        },
        resetIdle,
      );
      // 서버가 연결을 닫았다. 바로 다시 붙는다.
      schedule(false, true);
    } catch (error) {
      if (stopped) return;
      // 처음 인증 실패는 토큰 만료일 수 있어 토큰부터 바꿔 바로 다시 붙는다.
      schedule(error instanceof UnauthorizedError && !renewToken, false);
    } finally {
      clearTimeout(idleTimer);
    }
  };

  function schedule(renewToken: boolean, immediate: boolean) {
    if (stopped || retryTimer) return;
    handlers.onStatus?.('closed');
    const delay =
      renewToken || immediate
        ? 0
        : Math.min(RETRY_BASE_DELAY_MS * 2 ** retryCount, RETRY_MAX_DELAY_MS);
    retryCount += 1;
    retryTimer = setTimeout(() => {
      retryTimer = undefined;
      void connect(renewToken);
    }, delay);
  }

  void connect(false);

  return () => {
    stopped = true;
    clearTimeout(retryTimer);
    clearTimeout(idleTimer);
    controller?.abort();
  };
}
