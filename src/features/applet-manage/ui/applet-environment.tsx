'use client';

import { type SyntheticEvent, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
  Button,
  IconButton,
  TextArea,
  TextField,
  TrashIcon,
} from '@team-cowork/design-system';

import {
  useAppletHttpTargetMutations,
  useAppletKeyValueMutations,
} from '@/features/applet-manage/model/use-applet-mutations';
import { appletQueries } from '@/entities/applet/api/applet-api';
import { getHttpErrorMessage } from '@/shared/api/http-error';

function NameValueForm({
  secret,
  pending,
  onSubmit,
}: {
  secret: boolean;
  pending: boolean;
  onSubmit: (name: string, value: string, reset: () => void) => void;
}) {
  const [name, setName] = useState('');
  const [value, setValue] = useState('');

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    onSubmit(name.trim(), value, () => {
      setName('');
      setValue('');
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 max-sm:grid-cols-1"
    >
      <TextField
        label="이름"
        placeholder="API_BASE_URL"
        value={name}
        onChange={(event) => setName(event.target.value)}
        disabled={pending}
        className="font-mono"
      />
      <TextField
        label="값"
        type={secret ? 'password' : 'text'}
        autoComplete="off"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        disabled={pending}
      />
      <Button
        type="submit"
        className="mb-0.5"
        disabled={pending || !name.trim()}
      >
        저장
      </Button>
    </form>
  );
}

/**
 * 환경변수는 앱을 실행하는 모든 클라이언트에 전달되고, 시크릿은 서버의 플랫폼 함수에서만 쓴다.
 * 같은 이름으로 저장하면 값을 덮어쓴다.
 */
export function AppletKeyValueList({
  appletId,
  kind,
}: {
  appletId: string;
  kind: 'variable' | 'secret';
}) {
  const variables = useQuery({
    ...appletQueries.variables(appletId),
    enabled: kind === 'variable',
  });
  const secrets = useQuery({
    ...appletQueries.secrets(appletId),
    enabled: kind === 'secret',
  });
  const { save, remove } = useAppletKeyValueMutations(appletId, kind);

  const rows =
    kind === 'variable'
      ? (variables.data ?? []).map((item) => ({
          name: item.name,
          value: item.value,
        }))
      : (secrets.data ?? []).map((item) => ({
          name: item.name,
          value: '••••••••',
        }));
  const error = save.error ?? remove.error;

  return (
    <div className="flex flex-col gap-3">
      {rows.length > 0 && (
        <ul className="flex flex-col divide-y divide-outline-variant">
          {rows.map((row) => (
            <li key={row.name} className="flex items-center gap-3 py-2">
              <span className="w-48 shrink-0 truncate typography-label-small font-mono text-on-surface max-sm:w-28">
                {row.name}
              </span>
              <span className="min-w-0 flex-1 truncate typography-subtext-medium font-mono text-on-surface-variant">
                {row.value}
              </span>
              <IconButton
                size="S"
                variant="clear"
                aria-label={`${row.name} 삭제`}
                disabled={remove.isPending}
                onClick={() => remove.mutate(row.name)}
              >
                <TrashIcon />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <NameValueForm
        secret={kind === 'secret'}
        pending={save.isPending}
        onSubmit={(name, value, reset) =>
          save.mutate({ name, value }, { onSuccess: reset })
        }
      />
      {error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(error, '저장하지 못했어요.')}
        </p>
      )}
    </div>
  );
}

/** `이름: 값` 줄을 객체로 바꾼다. 빈 줄은 무시한다. */
function parsePairs(text: string): Record<string, string> {
  return Object.fromEntries(
    text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .flatMap((line) => {
        const index = line.indexOf(':');
        if (index <= 0) return [];
        return [[line.slice(0, index).trim(), line.slice(index + 1).trim()]];
      }),
  );
}

/** 앱이 http.fetch로 부를 수 있는 https 호스트. 고정 헤더·쿼리에 시크릿을 넣을 수 있다. */
export function AppletHttpTargetList({ appletId }: { appletId: string }) {
  const { data: targets } = useQuery(appletQueries.httpTargets(appletId));
  const { save, remove } = useAppletHttpTargetMutations(appletId);
  const [host, setHost] = useState('');
  const [headers, setHeaders] = useState('');
  const [query, setQuery] = useState('');

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    const value = host
      .trim()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    if (!value) return;
    save.mutate(
      { host: value, headers: parsePairs(headers), query: parsePairs(query) },
      {
        onSuccess: () => {
          setHost('');
          setHeaders('');
          setQuery('');
        },
      },
    );
  };

  const error = save.error ?? remove.error;

  return (
    <div className="flex flex-col gap-3">
      {targets && targets.length > 0 && (
        <ul className="flex flex-col divide-y divide-outline-variant">
          {targets.map((target) => (
            <li key={target.host} className="flex items-start gap-3 py-2">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="typography-label-small font-mono text-on-surface">
                  https://{target.host}
                </span>
                {[...target.headers, ...target.query].length > 0 && (
                  <span className="typography-subtext-small font-mono break-all text-on-surface-variant">
                    {target.headers
                      .map((pair) => `${pair.name}: ${pair.value}`)
                      .join(', ')}
                    {target.query.length > 0 &&
                      ` ?${target.query.map((pair) => `${pair.name}=${pair.value}`).join('&')}`}
                  </span>
                )}
              </div>
              <IconButton
                size="S"
                variant="clear"
                aria-label={`${target.host} 삭제`}
                disabled={remove.isPending}
                onClick={() => remove.mutate(target.host)}
              >
                <TrashIcon />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <TextField
          label="호스트"
          placeholder="api.example.com"
          value={host}
          onChange={(event) => setHost(event.target.value)}
          disabled={save.isPending}
        />
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <TextArea
            label="고정 헤더 (한 줄에 이름: 값)"
            rows={3}
            placeholder={'Authorization: Bearer {{secrets.API_KEY}}'}
            value={headers}
            onChange={(event) => setHeaders(event.target.value)}
            disabled={save.isPending}
            className="font-mono"
          />
          <TextArea
            label="고정 쿼리 (한 줄에 이름: 값)"
            rows={3}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            disabled={save.isPending}
            className="font-mono"
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={save.isPending || !host.trim()}>
            저장
          </Button>
        </div>
      </form>
      {error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(error, '저장하지 못했어요.')}
        </p>
      )}
    </div>
  );
}
