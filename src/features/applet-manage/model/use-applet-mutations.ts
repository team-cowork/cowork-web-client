'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteApplet,
  deleteAppletHttpTarget,
  deleteAppletSecret,
  deleteAppletVariable,
  deletePublishedVersion,
  patchApplet,
  postApplet,
  postAppletVersion,
  putAppletHttpTarget,
  putAppletSecret,
  putAppletVariable,
  putPublishedVersion,
  appletQueries,
} from '@/entities/applet/api/applet-api';
import { type AppletFile } from '@/entities/applet/model/applet';

function useInvalidateApplets() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: appletQueries.all() });
}

export function useCreateApplet() {
  const invalidate = useInvalidateApplets();
  return useMutation({ mutationFn: postApplet, onSuccess: invalidate });
}

export function useAppletMutations(appletId: string) {
  const invalidate = useInvalidateApplets();

  const update = useMutation({
    mutationFn: (request: { name?: string; description?: string }) =>
      patchApplet(appletId, request),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: () => deleteApplet(appletId),
    onSuccess: invalidate,
  });
  const upload = useMutation({
    mutationFn: (request: { files: AppletFile[]; permissions: string[] }) =>
      postAppletVersion(appletId, request),
    onSuccess: invalidate,
  });
  const publish = useMutation({
    mutationFn: (versionId: string) => putPublishedVersion(appletId, versionId),
    onSuccess: invalidate,
  });
  const unpublish = useMutation({
    mutationFn: () => deletePublishedVersion(appletId),
    onSuccess: invalidate,
  });

  return { update, remove, upload, publish, unpublish };
}

/** 환경변수·시크릿은 이름과 값만 다르고 다루는 방식이 같다. */
export function useAppletKeyValueMutations(
  appletId: string,
  kind: 'variable' | 'secret',
) {
  const invalidate = useInvalidateApplets();
  const put = kind === 'variable' ? putAppletVariable : putAppletSecret;
  const del = kind === 'variable' ? deleteAppletVariable : deleteAppletSecret;

  const save = useMutation({
    mutationFn: ({ name, value }: { name: string; value: string }) =>
      put(appletId, name, value),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (name: string) => del(appletId, name),
    onSuccess: invalidate,
  });

  return { save, remove };
}

export function useAppletHttpTargetMutations(appletId: string) {
  const invalidate = useInvalidateApplets();

  const save = useMutation({
    mutationFn: ({
      host,
      headers,
      query,
    }: {
      host: string;
      headers: Record<string, string>;
      query: Record<string, string>;
    }) => putAppletHttpTarget(appletId, host, { headers, query }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (host: string) => deleteAppletHttpTarget(appletId, host),
    onSuccess: invalidate,
  });

  return { save, remove };
}
