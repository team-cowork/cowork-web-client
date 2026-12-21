'use client';

import { type SyntheticEvent, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
  Badge,
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  LoadingPane,
  Modal,
  SettingRow,
  Switch,
  TextField,
} from '@team-cowork/design-system';

import { useInstallationMutations } from '@/features/applet-install/model/use-installation-mutations';
import { appletQueries } from '@/entities/applet/api/applet-api';
import { type AppletInstallation } from '@/entities/applet/model/applet';
import { getHttpErrorMessage, isHttpStatus } from '@/shared/api/http-error';
import { formatDate } from '@/shared/lib/format-date';
import { SettingsCard } from '@/shared/ui/settings-card';

function PermissionSwitches({
  requested,
  selected,
  disabled,
  onChange,
}: {
  requested: string[];
  selected: string[];
  disabled?: boolean;
  onChange: (next: string[]) => void;
}) {
  if (requested.length === 0) {
    return (
      <p className="typography-subtext-medium text-on-surface-variant">
        이 앱은 따로 요청하는 권한이 없어요.
      </p>
    );
  }

  return (
    <div className="flex flex-col">
      {requested.map((permission) => (
        <SettingRow key={permission} label={permission}>
          <Switch
            aria-label={permission}
            checked={selected.includes(permission)}
            disabled={disabled}
            onCheckedChange={(checked) =>
              onChange(
                checked
                  ? [...selected, permission]
                  : selected.filter((value) => value !== permission),
              )
            }
          />
        </SettingRow>
      ))}
    </div>
  );
}

/** 앱 ID로 게시된 앱을 찾아 권한을 고른 뒤 설치한다. */
function InstallForm({ teamId }: { teamId: number }) {
  const [input, setInput] = useState('');
  const [appletId, setAppletId] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const {
    data: applet,
    isFetching,
    error,
  } = useQuery({
    ...appletQueries.detail(appletId ?? ''),
    enabled: appletId !== null,
  });
  const { install } = useInstallationMutations(teamId);

  const handleFind = (event: SyntheticEvent) => {
    event.preventDefault();
    const value = input.trim();
    if (!value) return;
    install.reset();
    setPermissions([]);
    setAppletId(value);
  };

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleFind} className="flex items-end gap-2">
        <TextField
          label="앱 ID"
          className="flex-1"
          value={input}
          onChange={(event) => setInput(event.target.value)}
        />
        <Button
          type="submit"
          variant="weak"
          color="neutral"
          className="mb-0.5"
          disabled={!input.trim() || isFetching}
        >
          찾기
        </Button>
      </form>

      {appletId && error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {isHttpStatus(error, 404)
            ? '게시된 앱을 찾지 못했어요. 앱 ID를 확인해 주세요.'
            : getHttpErrorMessage(error, '앱을 불러오지 못했어요.')}
        </p>
      )}

      {applet && (
        <div className="flex flex-col gap-3 bg-surface-container-low p-4 pixel-notch">
          <div className="flex flex-col gap-1">
            <p className="typography-label-medium text-on-surface">
              {applet.name}
            </p>
            {applet.description && (
              <p className="typography-subtext-medium text-on-surface-variant">
                {applet.description}
              </p>
            )}
          </div>
          <PermissionSwitches
            requested={applet.permissions ?? []}
            selected={permissions}
            disabled={install.isPending}
            onChange={setPermissions}
          />
          {install.error && (
            <p role="alert" className="typography-subtext-medium text-error">
              {getHttpErrorMessage(install.error, '설치하지 못했어요.')}
            </p>
          )}
          {install.isSuccess ? (
            <p className="typography-subtext-medium text-success">
              설치했어요.
            </p>
          ) : (
            <div className="flex justify-end">
              <Button
                disabled={install.isPending || !applet.publishedVersionId}
                onClick={() =>
                  install.mutate({ appletId: applet.appletId, permissions })
                }
              >
                {install.isPending ? '설치하는 중…' : '팀에 설치'}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** 설치한 앱의 권한 승인을 바꾼다. 새 버전이 권한을 더 요청해도 여기서 승인해야 쓸 수 있다. */
function PermissionModal({
  teamId,
  installation,
  onClose,
}: {
  teamId: number;
  installation: AppletInstallation;
  onClose: () => void;
}) {
  const { data: applet } = useQuery(
    appletQueries.detail(installation.applet.appletId),
  );
  const [selected, setSelected] = useState(installation.grantedPermissions);
  const { grant } = useInstallationMutations(teamId);
  // 게시 버전이 요청한 권한과 이미 승인한 권한을 모두 보여 줘야 끌 수 있다.
  const requested = [
    ...new Set([
      ...(applet?.permissions ?? []),
      ...installation.grantedPermissions,
    ]),
  ];

  return (
    <div className="flex flex-col gap-4">
      <PermissionSwitches
        requested={requested}
        selected={selected}
        disabled={grant.isPending}
        onChange={setSelected}
      />
      {grant.error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(grant.error, '권한을 저장하지 못했어요.')}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={grant.isPending}
          onClick={onClose}
        >
          취소
        </Button>
        <Button
          disabled={grant.isPending}
          onClick={() =>
            grant.mutate(
              {
                appletId: installation.applet.appletId,
                permissions: selected,
              },
              { onSuccess: onClose },
            )
          }
        >
          저장
        </Button>
      </div>
    </div>
  );
}

/** 팀 설정의 앱 탭. 팀 관리자나 앱 관리 권한이 있는 멤버만 설치·승인할 수 있다. */
export function TeamAppletSettings({ teamId }: { teamId: number }) {
  const {
    data: installations,
    isLoading,
    error,
  } = useQuery(appletQueries.installations(teamId));
  const { uninstall } = useInstallationMutations(teamId);
  const [editing, setEditing] = useState<AppletInstallation | null>(null);
  const [removing, setRemoving] = useState<AppletInstallation | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <SettingsCard title="설치한 앱">
        {isLoading ? (
          <LoadingPane label="설치한 앱을 불러오는 중" />
        ) : error ? (
          <ErrorState
            title="설치한 앱을 불러오지 못했어요"
            description={getHttpErrorMessage(
              error,
              '잠시 후 다시 시도해 주세요.',
            )}
          />
        ) : !installations?.length ? (
          <EmptyState title="설치한 앱이 없어요" />
        ) : (
          <ul className="flex flex-col divide-y divide-outline-variant">
            {installations.map((installation) => (
              <li
                key={installation.applet.appletId}
                className="flex flex-wrap items-center gap-3 py-3"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate typography-label-small text-on-surface">
                    {installation.applet.name}
                  </span>
                  <span className="typography-subtext-small text-on-surface-variant">
                    {formatDate(installation.installedAt)} 설치
                  </span>
                  {installation.grantedPermissions.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {installation.grantedPermissions.map((permission) => (
                        <Badge key={permission} color="neutral">
                          {permission}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  size="S"
                  variant="weak"
                  color="neutral"
                  onClick={() => setEditing(installation)}
                >
                  권한
                </Button>
                <Button
                  size="S"
                  variant="weak"
                  color="danger"
                  onClick={() => setRemoving(installation)}
                >
                  제거
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>

      <SettingsCard title="앱 설치">
        <InstallForm teamId={teamId} />
      </SettingsCard>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={`${editing?.applet.name ?? ''} 권한`}
        className="w-[480px]"
      >
        {editing && (
          <PermissionModal
            teamId={teamId}
            installation={editing}
            onClose={() => setEditing(null)}
          />
        )}
      </Modal>

      <Dialog
        open={removing !== null}
        onClose={() => {
          setRemoving(null);
          uninstall.reset();
        }}
        tone="danger"
        title={`${removing?.applet.name ?? ''} 앱을 제거할까요?`}
        description={
          uninstall.error
            ? getHttpErrorMessage(uninstall.error, '제거하지 못했어요.')
            : '팀원 누구도 이 앱을 쓸 수 없게 돼요.'
        }
      >
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={uninstall.isPending}
          onClick={() => setRemoving(null)}
        >
          취소
        </Button>
        <Button
          type="button"
          color="danger"
          disabled={uninstall.isPending}
          onClick={() =>
            removing &&
            uninstall.mutate(removing.applet.appletId, {
              onSuccess: () => setRemoving(null),
            })
          }
        >
          제거
        </Button>
      </Dialog>
    </div>
  );
}
