'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  appletQueries,
  deleteInstallation,
  putInstallation,
  putInstallationPermissions,
} from '@/entities/applet/api/applet-api';

export function useInstallationMutations(teamId: number) {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: appletQueries.installations(teamId).queryKey,
    });

  const install = useMutation({
    mutationFn: ({
      appletId,
      permissions,
    }: {
      appletId: string;
      permissions: string[];
    }) => putInstallation(teamId, appletId, permissions),
    onSuccess: invalidate,
  });
  const grant = useMutation({
    mutationFn: ({
      appletId,
      permissions,
    }: {
      appletId: string;
      permissions: string[];
    }) => putInstallationPermissions(teamId, appletId, permissions),
    onSuccess: invalidate,
  });
  const uninstall = useMutation({
    mutationFn: (appletId: string) => deleteInstallation(teamId, appletId),
    onSuccess: invalidate,
  });

  return { install, grant, uninstall };
}
