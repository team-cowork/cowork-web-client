import { queryOptions } from '@tanstack/react-query';

import { instance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';
import {
  type CreateSharedAccountRequest,
  type SharedAccount,
  type UpdateSharedAccountRequest,
} from '@/entities/shared-account/model/shared-account';

const accountsPath = (channelId: number) =>
  `/channel/channels/${channelId}/accounts`;

export async function getSharedAccounts(
  channelId: number,
): Promise<SharedAccount[]> {
  const { data } = await instance.get<ApiResponse<SharedAccount[]>>(
    accountsPath(channelId),
  );
  return data.data ?? [];
}

export async function postSharedAccount(
  channelId: number,
  request: CreateSharedAccountRequest,
): Promise<SharedAccount> {
  const { data } = await instance.post<ApiResponse<SharedAccount>>(
    accountsPath(channelId),
    request,
  );
  return data.data;
}

/** 등록자, 채널 생성자, 팀 관리자만 바꿀 수 있다. */
export async function patchSharedAccount(
  channelId: number,
  accountId: number,
  request: UpdateSharedAccountRequest,
): Promise<SharedAccount> {
  const { data } = await instance.patch<ApiResponse<SharedAccount>>(
    `${accountsPath(channelId)}/${accountId}`,
    request,
  );
  return data.data;
}

export async function deleteSharedAccount(
  channelId: number,
  accountId: number,
): Promise<void> {
  await instance.delete(`${accountsPath(channelId)}/${accountId}`);
}

/** 인증 정보를 복호화해 받는다. 서버가 접근 기록을 남긴다. */
export async function postCopySharedCredential(
  channelId: number,
  accountId: number,
): Promise<string> {
  const { data } = await instance.post<ApiResponse<Record<string, string>>>(
    `${accountsPath(channelId)}/${accountId}/credential/copy`,
  );
  const values = data.data ?? {};
  const credential = values.credential ?? Object.values(values)[0];
  if (!credential) throw new Error('인증 정보가 없습니다.');
  return credential;
}

/** OAuth 인증을 시작할 주소. 인증이 끝나면 returnOrigin으로 돌아온다. */
export async function getSharedAccountOAuthUrl(
  channelId: number,
  provider: string,
  returnOrigin: string,
): Promise<string> {
  const { data } = await instance.get<ApiResponse<Record<string, string>>>(
    `${accountsPath(channelId)}/oauth/authorize/${encodeURIComponent(provider)}`,
    { params: { return_origin: returnOrigin } },
  );
  const url = data.data?.redirectUrl ?? data.data?.redirect_url;
  if (!url) throw new Error('인증 주소를 받지 못했습니다.');
  return url;
}

export const sharedAccountQueries = {
  all: () => ['shared-account'] as const,
  byChannel: (channelId: number) =>
    queryOptions({
      queryKey: [...sharedAccountQueries.all(), channelId],
      queryFn: () => getSharedAccounts(channelId),
    }),
} as const;
