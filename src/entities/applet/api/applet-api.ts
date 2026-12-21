import { queryOptions } from '@tanstack/react-query';

import { instance } from '@/shared/api/instance';
import { type ApiResponse } from '@/shared/model/api-response';
import {
  type Applet,
  type AppletFile,
  type AppletHttpTarget,
  type AppletInstallation,
  type AppletSecret,
  type AppletVariable,
  type AppletVersion,
  type PlatformFunction,
} from '@/entities/applet/model/applet';

const BASE = '/applet/applets';
const appletPath = (appletId: string) =>
  `${BASE}/${encodeURIComponent(appletId)}`;
const installationPath = (teamId: number, appletId: string) =>
  `${BASE}/teams/${teamId}/installations/${encodeURIComponent(appletId)}`;

export async function getMyApplets(): Promise<Applet[]> {
  const { data } = await instance.get<ApiResponse<Applet[]>>(BASE);
  return data.data ?? [];
}

/** 소유자이거나 게시된 앱만 볼 수 있다. */
export async function getApplet(appletId: string): Promise<Applet> {
  const { data } = await instance.get<ApiResponse<Applet>>(
    appletPath(appletId),
  );
  return data.data;
}

export async function postApplet(request: {
  name: string;
  description?: string | null;
}): Promise<Applet> {
  const { data } = await instance.post<ApiResponse<Applet>>(BASE, request);
  return data.data;
}

export async function patchApplet(
  appletId: string,
  request: { name?: string | null; description?: string | null },
): Promise<Applet> {
  const { data } = await instance.patch<ApiResponse<Applet>>(
    appletPath(appletId),
    request,
  );
  return data.data;
}

export async function deleteApplet(appletId: string): Promise<void> {
  await instance.delete(appletPath(appletId));
}

export async function getAppletVersions(
  appletId: string,
): Promise<AppletVersion[]> {
  const { data } = await instance.get<ApiResponse<AppletVersion[]>>(
    `${appletPath(appletId)}/versions`,
  );
  return data.data ?? [];
}

/** 업로드한 번들은 자동으로 보안 검사하고, 통과하면 바로 게시한다. */
export async function postAppletVersion(
  appletId: string,
  request: { files: AppletFile[]; permissions?: string[] },
): Promise<AppletVersion> {
  const { data } = await instance.post<ApiResponse<AppletVersion>>(
    `${appletPath(appletId)}/versions`,
    request,
  );
  return data.data;
}

export async function putPublishedVersion(
  appletId: string,
  versionId: string,
): Promise<Applet> {
  const { data } = await instance.put<ApiResponse<Applet>>(
    `${appletPath(appletId)}/published-version`,
    { versionId },
  );
  return data.data;
}

export async function deletePublishedVersion(
  appletId: string,
): Promise<Applet> {
  const { data } = await instance.delete<ApiResponse<Applet>>(
    `${appletPath(appletId)}/published-version`,
  );
  return data.data;
}

export async function getAppletVariables(
  appletId: string,
): Promise<AppletVariable[]> {
  const { data } = await instance.get<ApiResponse<AppletVariable[]>>(
    `${appletPath(appletId)}/variables`,
  );
  return data.data ?? [];
}

/** 환경변수는 앱을 실행하는 모든 클라이언트에 전달된다. */
export async function putAppletVariable(
  appletId: string,
  name: string,
  value: string,
): Promise<void> {
  await instance.put(
    `${appletPath(appletId)}/variables/${encodeURIComponent(name)}`,
    { value },
  );
}

export async function deleteAppletVariable(
  appletId: string,
  name: string,
): Promise<void> {
  await instance.delete(
    `${appletPath(appletId)}/variables/${encodeURIComponent(name)}`,
  );
}

export async function getAppletSecrets(
  appletId: string,
): Promise<AppletSecret[]> {
  const { data } = await instance.get<ApiResponse<AppletSecret[]>>(
    `${appletPath(appletId)}/secrets`,
  );
  return data.data ?? [];
}

/** 시크릿은 서버의 플랫폼 함수에서만 쓰고 클라이언트에 보내지 않는다. */
export async function putAppletSecret(
  appletId: string,
  name: string,
  value: string,
): Promise<void> {
  await instance.put(
    `${appletPath(appletId)}/secrets/${encodeURIComponent(name)}`,
    { value },
  );
}

export async function deleteAppletSecret(
  appletId: string,
  name: string,
): Promise<void> {
  await instance.delete(
    `${appletPath(appletId)}/secrets/${encodeURIComponent(name)}`,
  );
}

export async function getAppletHttpTargets(
  appletId: string,
): Promise<AppletHttpTarget[]> {
  const { data } = await instance.get<ApiResponse<AppletHttpTarget[]>>(
    `${appletPath(appletId)}/http-targets`,
  );
  return data.data ?? [];
}

/** 헤더·쿼리 값의 `{{secrets.NAME}}`은 요청할 때 서버가 시크릿으로 바꾼다. */
export async function putAppletHttpTarget(
  appletId: string,
  host: string,
  request: { headers: Record<string, string>; query: Record<string, string> },
): Promise<void> {
  await instance.put(
    `${appletPath(appletId)}/http-targets/${encodeURIComponent(host)}`,
    request,
  );
}

export async function deleteAppletHttpTarget(
  appletId: string,
  host: string,
): Promise<void> {
  await instance.delete(
    `${appletPath(appletId)}/http-targets/${encodeURIComponent(host)}`,
  );
}

export async function getPlatformFunctions(): Promise<PlatformFunction[]> {
  const { data } = await instance.get<ApiResponse<PlatformFunction[]>>(
    `${BASE}/functions`,
  );
  return data.data ?? [];
}

export async function getTeamInstallations(
  teamId: number,
): Promise<AppletInstallation[]> {
  const { data } = await instance.get<ApiResponse<AppletInstallation[]>>(
    `${BASE}/teams/${teamId}/installations`,
  );
  return data.data ?? [];
}

/** 이미 설치된 앱이면 기존 설치를 그대로 돌려준다. 권한은 승인 API로 바꾼다. */
export async function putInstallation(
  teamId: number,
  appletId: string,
  permissions: string[],
): Promise<AppletInstallation> {
  const { data } = await instance.put<ApiResponse<AppletInstallation>>(
    installationPath(teamId, appletId),
    { permissions },
  );
  return data.data;
}

export async function deleteInstallation(
  teamId: number,
  appletId: string,
): Promise<void> {
  await instance.delete(installationPath(teamId, appletId));
}

/** 빠진 권한은 승인이 취소된다. */
export async function putInstallationPermissions(
  teamId: number,
  appletId: string,
  permissions: string[],
): Promise<AppletInstallation> {
  const { data } = await instance.put<ApiResponse<AppletInstallation>>(
    `${installationPath(teamId, appletId)}/permissions`,
    { permissions },
  );
  return data.data;
}

export const appletQueries = {
  all: () => ['applet'] as const,
  mine: () =>
    queryOptions({
      queryKey: [...appletQueries.all(), 'mine'],
      queryFn: getMyApplets,
    }),
  detail: (appletId: string) =>
    queryOptions({
      queryKey: [...appletQueries.all(), 'detail', appletId],
      queryFn: () => getApplet(appletId),
      retry: false,
    }),
  versions: (appletId: string) =>
    queryOptions({
      queryKey: [...appletQueries.all(), 'versions', appletId],
      queryFn: () => getAppletVersions(appletId),
    }),
  variables: (appletId: string) =>
    queryOptions({
      queryKey: [...appletQueries.all(), 'variables', appletId],
      queryFn: () => getAppletVariables(appletId),
    }),
  secrets: (appletId: string) =>
    queryOptions({
      queryKey: [...appletQueries.all(), 'secrets', appletId],
      queryFn: () => getAppletSecrets(appletId),
    }),
  httpTargets: (appletId: string) =>
    queryOptions({
      queryKey: [...appletQueries.all(), 'http-targets', appletId],
      queryFn: () => getAppletHttpTargets(appletId),
    }),
  functions: () =>
    queryOptions({
      queryKey: [...appletQueries.all(), 'functions'],
      queryFn: getPlatformFunctions,
      staleTime: Infinity,
    }),
  installations: (teamId: number) =>
    queryOptions({
      queryKey: [...appletQueries.all(), 'installations', teamId],
      queryFn: () => getTeamInstallations(teamId),
    }),
} as const;
