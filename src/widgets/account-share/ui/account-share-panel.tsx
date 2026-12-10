'use client';

import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
  Badge,
  Button,
  CopyIcon,
  Dialog,
  EditIcon,
  EmptyState,
  ErrorState,
  GlobeIcon,
  IconButton,
  LoadingPane,
  LockIcon,
  Modal,
  PlusIcon,
  TrashIcon,
  useToast,
} from '@team-cowork/design-system';

import { useSharedAccountMutations } from '@/features/shared-account/model/use-shared-account-mutations';
import { SharedAccountForm } from '@/features/shared-account/ui/shared-account-form';
import { sharedAccountQueries } from '@/entities/shared-account/api/shared-account-api';
import {
  SHARED_ACCOUNT_PROVIDERS,
  SHARED_ACCOUNT_PROVIDER_LABEL,
  type SharedAccount,
  sharedAccountName,
} from '@/entities/shared-account/model/shared-account';
import { userQueries } from '@/entities/user/api/user-queries';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDate } from '@/shared/lib/format-date';
import { SelectField } from '@/shared/ui/select-field';
import { SUCCESS_TOAST } from '@/shared/ui/toast-presets';

function CreatorName({ userId }: { userId: number }) {
  const { data: user } = useQuery(userQueries.detail(userId));
  return <>{user ? (user.nickname ?? user.name) : `#${userId}`}</>;
}

function AccountCard({
  account,
  copying,
  onCopy,
  onEdit,
  onDelete,
}: {
  account: SharedAccount;
  copying: boolean;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="flex flex-col gap-3 bg-surface p-4 pixel-notch">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center bg-secondary-container text-on-secondary-container pixel-notch">
          <LockIcon size={18} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate typography-label-medium text-on-surface">
              {sharedAccountName(account)}
            </span>
            {account.connectedViaOAuth && <Badge color="green">OAuth</Badge>}
          </div>
          {account.accountIdentifier && (
            <span className="truncate typography-subtext-medium text-on-surface">
              {account.accountIdentifier}
            </span>
          )}
          {account.maskedCredential && (
            <span className="typography-subtext-small font-mono text-on-surface-variant">
              {account.maskedCredential}
            </span>
          )}
        </div>
        <div className="flex shrink-0 gap-0.5">
          <IconButton
            size="S"
            variant="clear"
            aria-label={`${sharedAccountName(account)} 수정`}
            onClick={onEdit}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            size="S"
            variant="clear"
            aria-label={`${sharedAccountName(account)} 삭제`}
            onClick={onDelete}
          >
            <TrashIcon />
          </IconButton>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {account.maskedCredential && (
          <Button size="S" disabled={copying} onClick={onCopy}>
            <CopyIcon />
            {copying ? '복사하는 중…' : '인증 정보 복사'}
          </Button>
        )}
        {account.loginUrl && (
          <a
            href={account.loginUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-8 items-center gap-1.5 bg-surface-container px-3 typography-label-x-small text-on-surface pixel-notch hover:bg-surface-container-high"
          >
            <GlobeIcon size={14} />
            로그인 페이지
          </a>
        )}
        <span className="ml-auto typography-subtext-small text-on-surface-variant">
          <CreatorName userId={account.createdBy} /> ·{' '}
          {formatDate(account.updatedAt)}
        </span>
      </div>
    </li>
  );
}

/** 계정 공유 채널의 본문. 팀 공용 계정을 모아 두고 인증 정보를 안전하게 복사한다. */
export function AccountSharePanel({ channelId }: { channelId: number }) {
  const {
    data: accounts,
    isLoading,
    error,
    refetch,
  } = useQuery(sharedAccountQueries.byChannel(channelId));
  const { create, update, remove, copy, connectOAuth } =
    useSharedAccountMutations(channelId);
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [oauthOpen, setOauthOpen] = useState(false);
  const [oauthProvider, setOauthProvider] = useState('GITHUB');
  const [editing, setEditing] = useState<SharedAccount | null>(null);
  const [deleting, setDeleting] = useState<SharedAccount | null>(null);

  const closeCreate = () => {
    setCreateOpen(false);
    create.reset();
  };
  const closeEdit = () => {
    setEditing(null);
    update.reset();
  };
  const closeDelete = () => {
    setDeleting(null);
    remove.reset();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-6 max-md:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 typography-subtext-medium text-on-surface-variant">
            팀이 함께 쓰는 계정이에요. 복사한 기록은 서버에 남아요.
          </p>
          <Button
            size="S"
            variant="weak"
            color="neutral"
            onClick={() => setOauthOpen(true)}
          >
            OAuth로 연결
          </Button>
          <Button size="S" onClick={() => setCreateOpen(true)}>
            <PlusIcon />
            계정 등록
          </Button>
        </div>

        {copy.error && (
          <p role="alert" className="typography-subtext-medium text-error">
            {getHttpErrorMessage(copy.error, '인증 정보를 복사하지 못했어요.')}
          </p>
        )}

        {isLoading ? (
          <LoadingPane label="공유 계정을 불러오는 중" />
        ) : error ? (
          <ErrorState
            title="공유 계정을 불러오지 못했어요"
            description={getHttpErrorMessage(
              error,
              '잠시 후 다시 시도해 주세요.',
            )}
            action={
              <Button
                size="S"
                variant="weak"
                color="neutral"
                onClick={() => void refetch()}
              >
                다시 시도
              </Button>
            }
          />
        ) : !accounts?.length ? (
          <EmptyState
            title="공유한 계정이 없어요"
            description="팀이 함께 쓰는 서비스 계정을 등록해 보세요."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {accounts.map((account) => (
              <AccountCard
                key={account.id}
                account={account}
                copying={copy.isPending && copy.variables === account.id}
                onCopy={() =>
                  copy.mutate(account.id, {
                    onSuccess: () =>
                      toast('인증 정보를 복사했어요.', SUCCESS_TOAST),
                  })
                }
                onEdit={() => setEditing(account)}
                onDelete={() => setDeleting(account)}
              />
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={createOpen}
        onClose={closeCreate}
        title="공유 계정 등록"
        className="w-[480px]"
      >
        {createOpen && (
          <SharedAccountForm
            submitLabel="등록"
            pending={create.isPending}
            error={
              create.error &&
              getHttpErrorMessage(create.error, '등록하지 못했어요.')
            }
            onCancel={closeCreate}
            onSubmit={(values) =>
              create.mutate(
                {
                  provider: values.provider,
                  providerLabel:
                    values.provider === 'CUSTOM' ? values.providerLabel : null,
                  accountIdentifier: values.accountIdentifier || null,
                  credential: values.credential || null,
                },
                { onSuccess: closeCreate },
              )
            }
          />
        )}
      </Modal>

      <Modal
        open={editing !== null}
        onClose={closeEdit}
        title="공유 계정 수정"
        className="w-[480px]"
      >
        {editing && (
          <SharedAccountForm
            account={editing}
            submitLabel="저장"
            pending={update.isPending}
            error={
              update.error &&
              getHttpErrorMessage(update.error, '저장하지 못했어요.')
            }
            onCancel={closeEdit}
            onSubmit={(values) =>
              update.mutate(
                {
                  accountId: editing.id,
                  accountIdentifier: values.accountIdentifier || null,
                  // 비워 두면 기존 인증 정보를 그대로 둔다.
                  ...(values.credential && { credential: values.credential }),
                  ...(editing.provider === 'CUSTOM' && {
                    providerLabel: values.providerLabel,
                  }),
                },
                { onSuccess: closeEdit },
              )
            }
          />
        )}
      </Modal>

      <Modal
        open={oauthOpen}
        onClose={() => {
          setOauthOpen(false);
          connectOAuth.reset();
        }}
        title="OAuth로 계정 연결"
        className="w-[420px]"
      >
        <div className="flex flex-col gap-4">
          <p className="typography-subtext-medium text-on-surface-variant">
            서비스 로그인 화면으로 이동해 연결을 허락하면 이 채널로 돌아와요.
          </p>
          <SelectField
            label="서비스"
            value={oauthProvider}
            onChange={(event) => setOauthProvider(event.target.value)}
          >
            {SHARED_ACCOUNT_PROVIDERS.filter(
              (provider) => provider !== 'CUSTOM',
            ).map((provider) => (
              <option key={provider} value={provider}>
                {SHARED_ACCOUNT_PROVIDER_LABEL[provider]}
              </option>
            ))}
          </SelectField>
          {connectOAuth.error && (
            <p role="alert" className="typography-subtext-medium text-error">
              {getHttpErrorMessage(
                connectOAuth.error,
                '이 서비스는 OAuth 연결을 지원하지 않아요.',
              )}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="weak"
              color="neutral"
              onClick={() => setOauthOpen(false)}
            >
              취소
            </Button>
            <Button
              type="button"
              disabled={connectOAuth.isPending || connectOAuth.isSuccess}
              onClick={() => connectOAuth.mutate(oauthProvider)}
            >
              연결하러 가기
            </Button>
          </div>
        </div>
      </Modal>

      <Dialog
        open={deleting !== null}
        onClose={closeDelete}
        tone="danger"
        title={`${deleting ? sharedAccountName(deleting) : ''} 계정을 삭제할까요?`}
        description={
          remove.error
            ? getHttpErrorMessage(remove.error, '삭제하지 못했어요.')
            : '저장한 인증 정보도 함께 지워져요.'
        }
      >
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={remove.isPending}
          onClick={closeDelete}
        >
          취소
        </Button>
        <Button
          type="button"
          color="danger"
          disabled={remove.isPending}
          onClick={() =>
            deleting && remove.mutate(deleting.id, { onSuccess: closeDelete })
          }
        >
          삭제
        </Button>
      </Dialog>
    </div>
  );
}
