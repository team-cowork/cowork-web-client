'use client';

import { useState } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { Button, Dialog, EmptyState } from '@team-cowork/design-system';

import { useDisconnectApp } from '@/features/oauth-consent/model/use-oauth-consent-mutations';
import { agentAccessQueries } from '@/entities/agent-access/api/agent-access-queries';
import {
  AGENT_SCOPE_LABEL,
  type OAuthConsent,
} from '@/entities/agent-access/model/agent-access';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDateTime } from '@/shared/lib/date-time-local';
import { formatDate } from '@/shared/lib/format-date';

/** MCP로 내 계정에 연결을 허락한 앱 */
export function ConnectedAppList() {
  const { data: consents } = useSuspenseQuery(agentAccessQueries.consents());
  const [target, setTarget] = useState<OAuthConsent | null>(null);
  const disconnect = useDisconnectApp();

  const close = () => {
    setTarget(null);
    disconnect.reset();
  };

  if (consents.length === 0) {
    return (
      <EmptyState
        title="연결된 앱이 없어요"
        description="MCP 클라이언트가 cowork 연결을 요청하면 여기에서 관리할 수 있어요."
      />
    );
  }

  return (
    <>
      <ul className="flex flex-col divide-y divide-outline-variant">
        {consents.map((consent) => (
          <li key={consent.id} className="flex items-start gap-3 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="truncate typography-label-small text-on-surface">
                {consent.client_name}
              </p>
              <p className="truncate typography-subtext-small text-on-surface-variant">
                {consent.client_id}
              </p>
              <p className="typography-subtext-small text-on-surface-variant">
                {consent.scopes
                  .map((scope) => AGENT_SCOPE_LABEL[scope])
                  .join(' · ')}
              </p>
              <p className="typography-subtext-small text-on-surface-variant">
                {formatDate(consent.consented_at)} 연결
                {consent.last_used_at &&
                  ` · 마지막 사용 ${formatDateTime(consent.last_used_at)}`}
              </p>
            </div>
            <Button
              type="button"
              size="S"
              variant="weak"
              color="danger"
              onClick={() => setTarget(consent)}
            >
              연결 해제
            </Button>
          </li>
        ))}
      </ul>

      <Dialog
        open={target !== null}
        onClose={close}
        tone="danger"
        title={`${target?.client_name ?? ''} 연결을 해제할까요?`}
        description={
          disconnect.error
            ? getHttpErrorMessage(disconnect.error, '연결을 해제하지 못했어요.')
            : '앱이 다시 연결하려면 동의를 새로 받아야 해요. 이미 받은 접근 권한은 만료될 때까지 남아요.'
        }
      >
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={disconnect.isPending}
          onClick={close}
        >
          취소
        </Button>
        <Button
          type="button"
          color="danger"
          disabled={disconnect.isPending}
          onClick={() =>
            target && disconnect.mutate(target.id, { onSuccess: close })
          }
        >
          연결 해제
        </Button>
      </Dialog>
    </>
  );
}
