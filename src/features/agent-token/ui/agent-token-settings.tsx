'use client';

import { type SyntheticEvent, useState } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import {
  Badge,
  Button,
  Dialog,
  EmptyState,
  Modal,
  PlusIcon,
  SegmentedControl,
  SettingRow,
  Switch,
  TextField,
} from '@team-cowork/design-system';

import {
  useCreateAgentToken,
  useRevokeAgentToken,
} from '@/features/agent-token/model/use-agent-token-mutations';
import { agentAccessQueries } from '@/entities/agent-access/api/agent-access-queries';
import {
  AGENT_SCOPES,
  AGENT_SCOPE_DESCRIPTION,
  AGENT_SCOPE_LABEL,
  AGENT_TOKEN_EXPIRY_OPTIONS,
  AGENT_TOKEN_NAME_MAX_LENGTH,
  type AgentScope,
  type AgentToken,
  type IssuedAgentToken,
  agentTokenState,
} from '@/entities/agent-access/model/agent-access';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDateTime } from '@/shared/lib/date-time-local';
import { formatDate } from '@/shared/lib/format-date';
import { CopyField } from '@/shared/ui/copy-field';

const STATE_BADGE = {
  active: { label: '사용 중', color: 'green' },
  expired: { label: '만료됨', color: 'neutral' },
  revoked: { label: '폐기됨', color: 'neutral' },
} as const;

type ExpiryOption = `${(typeof AGENT_TOKEN_EXPIRY_OPTIONS)[number]}`;

function CreateTokenForm({
  onIssued,
  onCancel,
}: {
  onIssued: (token: IssuedAgentToken) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<AgentScope[]>([
    'workspace:read',
    'chat:read',
  ]);
  const [expiry, setExpiry] = useState<ExpiryOption>('30');
  const create = useCreateAgentToken();

  const invalid = !name.trim()
    ? '토큰 이름을 적어 주세요.'
    : scopes.length === 0
      ? '권한을 하나 이상 골라 주세요.'
      : null;

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (invalid) return;

    create.mutate(
      {
        name: name.trim(),
        // 화면 순서와 같게 보낸다.
        scopes: AGENT_SCOPES.filter((scope) => scopes.includes(scope)),
        expires_in_days: Number(expiry),
      },
      { onSuccess: onIssued },
    );
  };

  const error =
    create.error && getHttpErrorMessage(create.error, '발급하지 못했어요.');

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        label="이름"
        placeholder="예: 내 노트북 Claude Code"
        value={name}
        maxLength={AGENT_TOKEN_NAME_MAX_LENGTH}
        onChange={(event) => setName(event.target.value)}
        disabled={create.isPending}
      />
      <div className="flex flex-col gap-1">
        <p className="typography-label-x-small text-on-surface-variant">권한</p>
        {AGENT_SCOPES.map((scope) => (
          <SettingRow
            key={scope}
            label={AGENT_SCOPE_LABEL[scope]}
            description={AGENT_SCOPE_DESCRIPTION[scope]}
          >
            <Switch
              aria-label={AGENT_SCOPE_LABEL[scope]}
              checked={scopes.includes(scope)}
              disabled={create.isPending}
              onCheckedChange={(checked) =>
                setScopes((prev) =>
                  checked
                    ? [...prev, scope]
                    : prev.filter((value) => value !== scope),
                )
              }
            />
          </SettingRow>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <p className="typography-label-x-small text-on-surface-variant">
          유효 기간
        </p>
        <SegmentedControl
          options={AGENT_TOKEN_EXPIRY_OPTIONS.map((days) => ({
            label: days === 365 ? '1년' : `${days}일`,
            value: `${days}` as ExpiryOption,
          }))}
          value={expiry}
          onChange={setExpiry}
        />
      </div>

      {error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={create.isPending}
          onClick={onCancel}
        >
          취소
        </Button>
        <Button type="submit" disabled={!!invalid || create.isPending}>
          {create.isPending ? '발급 중…' : '발급하기'}
        </Button>
      </div>
    </form>
  );
}

function IssuedToken({
  token,
  onDone,
}: {
  token: IssuedAgentToken;
  onDone: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="typography-subtext-medium text-on-surface-variant">
        <strong className="text-on-surface">{token.name}</strong> 토큰을
        발급했어요. 이 창을 닫으면 토큰을 다시 볼 수 없으니 지금 복사해 에이전트
        설정에 붙여 넣으세요.
      </p>
      <CopyField
        value={token.token}
        label="토큰 복사"
        copiedMessage="토큰을 복사했어요."
        wrap
      />
      <div className="flex justify-end">
        <Button type="button" onClick={onDone}>
          다 복사했어요
        </Button>
      </div>
    </div>
  );
}

function TokenRow({
  token,
  now,
  onRevoke,
}: {
  token: AgentToken;
  now: number;
  onRevoke: () => void;
}) {
  const state = agentTokenState(token, now);
  const badge = STATE_BADGE[state];

  return (
    <li className="flex items-start gap-3 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate typography-label-small text-on-surface">
            {token.name}
          </p>
          <Badge color={badge.color}>{badge.label}</Badge>
        </div>
        <p className="typography-subtext-small text-on-surface-variant">
          {token.scopes.map((scope) => AGENT_SCOPE_LABEL[scope]).join(' · ')}
        </p>
        <p className="typography-subtext-small text-on-surface-variant">
          {state === 'revoked' && token.revoked_at
            ? `${formatDate(token.revoked_at)} 폐기`
            : `${formatDate(token.expires_at)} 만료`}
          {' · '}
          {token.last_used_at
            ? `마지막 사용 ${formatDateTime(token.last_used_at)}`
            : '아직 사용하지 않음'}
        </p>
      </div>
      {state === 'active' && (
        <Button
          type="button"
          size="S"
          variant="weak"
          color="danger"
          onClick={onRevoke}
        >
          폐기
        </Button>
      )}
    </li>
  );
}

/**
 * AI 코딩 에이전트(Claude Code 등)에 줄 개인 토큰.
 * 발급할 때만 원문을 보여주고, 목록에는 이름과 권한만 남는다.
 */
export function AgentTokenSettings() {
  const { data: tokens } = useSuspenseQuery(agentAccessQueries.tokens());
  const [now] = useState(() => Date.now());
  const [createOpen, setCreateOpen] = useState(false);
  const [issued, setIssued] = useState<IssuedAgentToken | null>(null);
  const [revoking, setRevoking] = useState<AgentToken | null>(null);
  const revoke = useRevokeAgentToken();

  const closeCreate = () => {
    setCreateOpen(false);
    setIssued(null);
  };
  const closeRevoke = () => {
    setRevoking(null);
    revoke.reset();
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <p className="typography-subtext-medium text-on-surface-variant">
          에이전트가 내 계정으로 cowork를 읽고 쓸 때 쓰는 토큰이에요. 토큰은
          20개까지 쓸 수 있어요.
        </p>
        <Button
          type="button"
          size="S"
          className="shrink-0"
          onClick={() => setCreateOpen(true)}
        >
          <PlusIcon />
          토큰 발급
        </Button>
      </div>

      {tokens.length === 0 ? (
        <EmptyState
          title="발급한 토큰이 없어요"
          description="에이전트를 연결하려면 토큰을 발급하세요."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-outline-variant">
          {tokens.map((token) => (
            <TokenRow
              key={token.id}
              token={token}
              now={now}
              onRevoke={() => setRevoking(token)}
            />
          ))}
        </ul>
      )}

      <Modal
        open={createOpen}
        onClose={closeCreate}
        title={issued ? '토큰을 복사하세요' : '에이전트 토큰 발급'}
        className="w-[520px]"
      >
        {createOpen &&
          (issued ? (
            <IssuedToken token={issued} onDone={closeCreate} />
          ) : (
            <CreateTokenForm onIssued={setIssued} onCancel={closeCreate} />
          ))}
      </Modal>

      <Dialog
        open={revoking !== null}
        onClose={closeRevoke}
        tone="danger"
        title={`${revoking?.name ?? ''} 토큰을 폐기할까요?`}
        description={
          revoke.error
            ? getHttpErrorMessage(revoke.error, '폐기하지 못했어요.')
            : '이 토큰으로는 더 이상 로그인할 수 없어요. 이미 받은 접근 권한은 만료될 때까지 남아요.'
        }
      >
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={revoke.isPending}
          onClick={closeRevoke}
        >
          취소
        </Button>
        <Button
          type="button"
          color="danger"
          disabled={revoke.isPending}
          onClick={() =>
            revoking && revoke.mutate(revoking.id, { onSuccess: closeRevoke })
          }
        >
          폐기
        </Button>
      </Dialog>
    </div>
  );
}
