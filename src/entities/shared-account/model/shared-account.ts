export const SHARED_ACCOUNT_PROVIDERS = [
  'GITHUB',
  'NOTION',
  'JIRA',
  'GOOGLE',
  'FACEBOOK',
  'INSTAGRAM',
  'NPM',
  'OPENAI',
  'PYPI',
  'VERCEL',
  'AWS',
  'CUSTOM',
] as const;

export type SharedAccountProvider = (typeof SHARED_ACCOUNT_PROVIDERS)[number];

export const SHARED_ACCOUNT_PROVIDER_LABEL: Record<
  SharedAccountProvider,
  string
> = {
  GITHUB: 'GitHub',
  NOTION: 'Notion',
  JIRA: 'Jira',
  GOOGLE: 'Google',
  FACEBOOK: 'Facebook',
  INSTAGRAM: 'Instagram',
  NPM: 'npm',
  OPENAI: 'OpenAI',
  PYPI: 'PyPI',
  VERCEL: 'Vercel',
  AWS: 'AWS',
  CUSTOM: '직접 입력',
};

export interface SharedAccount {
  id: number;
  channelId: number;
  provider: string;
  /** CUSTOM 서비스의 이름 */
  providerLabel?: string | null;
  /** 화면에 보일 서비스 이름 */
  displayName?: string | null;
  loginUrl?: string | null;
  /** 이메일이나 사용자 이름 */
  accountIdentifier?: string | null;
  /** 끝 2~4자리만 보이는 인증 정보 */
  maskedCredential?: string | null;
  connectedViaOAuth: boolean;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSharedAccountRequest {
  provider: SharedAccountProvider;
  providerLabel?: string | null;
  accountIdentifier?: string | null;
  /** 비밀번호나 API 키. 서버가 암호화해 둔다. */
  credential?: string | null;
}

export interface UpdateSharedAccountRequest {
  accountIdentifier?: string | null;
  credential?: string | null;
  providerLabel?: string | null;
}

export function sharedAccountName(account: SharedAccount): string {
  return (
    account.displayName ??
    account.providerLabel ??
    SHARED_ACCOUNT_PROVIDER_LABEL[account.provider as SharedAccountProvider] ??
    account.provider
  );
}
