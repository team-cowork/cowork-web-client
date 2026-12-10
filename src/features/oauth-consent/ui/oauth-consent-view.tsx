'use client';

import { type ReactNode } from 'react';

import Link from 'next/link';

import { useQuery } from '@tanstack/react-query';

import { Button, LoadingPane } from '@team-cowork/design-system';

import { useDecideConsent } from '@/features/oauth-consent/model/use-oauth-consent-mutations';
import { agentAccessQueries } from '@/entities/agent-access/api/agent-access-queries';
import {
  AGENT_SCOPE_DESCRIPTION,
  AGENT_SCOPE_LABEL,
} from '@/entities/agent-access/model/agent-access';
import { getHttpErrorMessage, getHttpStatus } from '@/shared/api/http-error';
import { HOME_PATH } from '@/shared/model/paths';

const REQUEST_ERROR_MESSAGES: Record<number, string> = {
  404: '연결 요청이 없거나 만료됐어요. 앱에서 다시 연결해 주세요.',
  409: '이미 승인하거나 거부한 요청이에요.',
};

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="flex w-full max-w-[480px] flex-col gap-6 bg-surface px-10 pt-10 pb-8 pixel-notch max-sm:px-6">
        {children}
      </div>
    </div>
  );
}

function RequestError({ error }: { error: unknown }) {
  const status = getHttpStatus(error);

  return (
    <Card>
      <h1 className="typography-title-medium text-on-surface">
        연결 요청을 열 수 없어요
      </h1>
      <p className="typography-subtext-medium text-on-surface-variant">
        {(status && REQUEST_ERROR_MESSAGES[status]) ??
          getHttpErrorMessage(error, '잠시 뒤에 다시 시도해 주세요.')}
      </p>
      <Link
        href={HOME_PATH}
        className="typography-label-x-small text-on-surface-variant"
      >
        홈으로 돌아가기
      </Link>
    </Card>
  );
}

/** MCP 클라이언트가 내 계정에 접근하려 할 때 허락받는 화면 */
export function OAuthConsentView({ requestId }: { requestId: string }) {
  const { data: request, error } = useQuery(
    agentAccessQueries.consentRequest(requestId),
  );
  const decide = useDecideConsent(requestId);

  if (error) return <RequestError error={error} />;
  if (!request) {
    return (
      <Card>
        <LoadingPane label="연결 요청을 불러오는 중" />
      </Card>
    );
  }

  // 결정이 끝나면 클라이언트 주소로 이동하는 동안 버튼을 막아 둔다.
  const busy = decide.isPending || decide.isSuccess;

  return (
    <Card>
      <div className="flex flex-col gap-2">
        <h1 className="typography-title-medium text-on-surface">
          {request.client_name}에서 cowork 연결을 요청했어요
        </h1>
        <p className="typography-subtext-medium break-all text-on-surface-variant">
          {request.client_id}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <p className="typography-label-x-small text-on-surface-variant">
          허락하면 이 앱이 내 계정으로 다음을 할 수 있어요
        </p>
        <ul className="flex flex-col gap-2.5">
          {request.scopes.map((scope) => (
            <li
              key={scope}
              className="flex flex-col gap-0.5 bg-surface-container px-3 py-2.5 pixel-notch"
            >
              <span className="typography-label-small text-on-surface">
                {AGENT_SCOPE_LABEL[scope]}
              </span>
              <span className="typography-subtext-small text-on-surface-variant">
                {AGENT_SCOPE_DESCRIPTION[scope]}
              </span>
            </li>
          ))}
        </ul>
        <p className="typography-subtext-small text-on-surface-variant">
          허락하면{' '}
          <strong className="text-on-surface">
            {request.redirect_uri_host}
          </strong>
          (으)로 돌아가요. 연결은 설정의 연결된 앱에서 언제든 해제할 수 있어요.
        </p>
      </div>

      {decide.error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(
            decide.error,
            '처리하지 못했어요. 다시 시도해 주세요.',
          )}
        </p>
      )}

      <div className="flex gap-2">
        <Button
          type="button"
          size="L"
          variant="weak"
          color="neutral"
          className="flex-1"
          disabled={busy}
          onClick={() => decide.mutate('deny')}
        >
          거부
        </Button>
        <Button
          type="button"
          size="L"
          className="flex-1"
          disabled={busy}
          onClick={() => decide.mutate('approve')}
        >
          {busy && decide.variables === 'approve' ? '연결하는 중…' : '허락하기'}
        </Button>
      </div>
    </Card>
  );
}
