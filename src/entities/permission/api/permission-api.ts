import { queryOptions } from '@tanstack/react-query';

import { instance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';

interface MyPermissions {
  accountId: number;
  permissions: Record<string, boolean>;
}

/**
 * 내 계정 권한을 받는다. keys를 주면 그 권한만 판정한다.
 * 화면에 무엇을 보일지 정할 때만 쓰고, 실제 허용 여부는 각 API가 다시 판정한다.
 */
export async function getMyAccountPermissions(
  keys: readonly string[],
): Promise<Record<string, boolean>> {
  const { data } = await instance.get<ApiResponse<MyPermissions>>(
    '/preference/preferences/permissions/me',
    { params: { permissions: keys.join(',') } },
  );

  return data.data.permissions;
}

export const permissionQueries = {
  all: () => ['permission'] as const,
  account: (keys: readonly string[]) =>
    queryOptions({
      queryKey: [...permissionQueries.all(), 'account', [...keys].sort()],
      queryFn: () => getMyAccountPermissions(keys),
      staleTime: 5 * 60 * 1000,
    }),
} as const;
