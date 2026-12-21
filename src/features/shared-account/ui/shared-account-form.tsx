'use client';

import { type SyntheticEvent, useState } from 'react';

import { Button, TextField } from '@team-cowork/design-system';

import {
  SHARED_ACCOUNT_PROVIDERS,
  SHARED_ACCOUNT_PROVIDER_LABEL,
  type SharedAccount,
  type SharedAccountProvider,
} from '@/entities/shared-account/model/shared-account';
import { SelectField } from '@/shared/ui/select-field';

export interface SharedAccountFormValues {
  provider: SharedAccountProvider;
  providerLabel: string;
  accountIdentifier: string;
  /** 비워 두면 수정할 때 기존 값을 그대로 둔다. */
  credential: string;
}

export interface SharedAccountFormProps {
  /** 있으면 수정. 서비스 종류는 바꿀 수 없다. */
  account?: SharedAccount;
  submitLabel: string;
  pending?: boolean;
  error?: string | null;
  onSubmit: (values: SharedAccountFormValues) => void;
  onCancel: () => void;
}

export function SharedAccountForm({
  account,
  submitLabel,
  pending = false,
  error,
  onSubmit,
  onCancel,
}: SharedAccountFormProps) {
  const [provider, setProvider] = useState<SharedAccountProvider>(
    (account?.provider as SharedAccountProvider | undefined) ?? 'GITHUB',
  );
  const [providerLabel, setProviderLabel] = useState(
    account?.providerLabel ?? '',
  );
  const [identifier, setIdentifier] = useState(
    account?.accountIdentifier ?? '',
  );
  const [credential, setCredential] = useState('');

  const needsLabel = provider === 'CUSTOM';
  const canSubmit =
    (!needsLabel || providerLabel.trim()) &&
    (account || identifier.trim() || credential);

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      provider,
      providerLabel: providerLabel.trim(),
      accountIdentifier: identifier.trim(),
      credential,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <SelectField
        label="서비스"
        value={provider}
        disabled={pending || !!account}
        onChange={(event) =>
          setProvider(event.target.value as SharedAccountProvider)
        }
      >
        {SHARED_ACCOUNT_PROVIDERS.map((value) => (
          <option key={value} value={value}>
            {SHARED_ACCOUNT_PROVIDER_LABEL[value]}
          </option>
        ))}
      </SelectField>
      {needsLabel && (
        <TextField
          label="서비스 이름"
          value={providerLabel}
          onChange={(event) => setProviderLabel(event.target.value)}
          disabled={pending}
        />
      )}
      <TextField
        label="아이디 또는 이메일"
        autoComplete="off"
        value={identifier}
        onChange={(event) => setIdentifier(event.target.value)}
        disabled={pending}
      />
      <TextField
        label={account ? '새 비밀번호 또는 API 키' : '비밀번호 또는 API 키'}
        type="password"
        autoComplete="new-password"
        placeholder={account ? '비워 두면 바꾸지 않아요' : undefined}
        value={credential}
        onChange={(event) => setCredential(event.target.value)}
        disabled={pending}
      />
      <p className="typography-subtext-small text-on-surface-variant">
        인증 정보는 서버에 암호화해 저장하고, 팀원이 복사할 때마다 기록을
        남겨요.
      </p>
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
          disabled={pending}
          onClick={onCancel}
        >
          취소
        </Button>
        <Button type="submit" disabled={pending || !canSubmit}>
          {pending ? '저장 중…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
