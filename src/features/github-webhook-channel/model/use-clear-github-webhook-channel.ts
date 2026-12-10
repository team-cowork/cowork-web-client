'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useToast } from '@team-cowork/design-system';

import { deleteGithubWebhookChannel } from '@/entities/github/api/delete-github-webhook-channel';
import { githubQueries } from '@/entities/github/api/github-queries';
import { SUCCESS_TOAST } from '@/shared/ui/toast-presets';

export function useClearGithubWebhookChannel(
  projectId: number,
  repoId: number,
  onClose: () => void,
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: () => deleteGithubWebhookChannel(projectId, repoId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: githubQueries.projectRepos(projectId).queryKey,
      });
      toast('GitHub 알림을 해제했어요.', SUCCESS_TOAST);
      onClose();
    },
    onError: () => toast('알림 채널을 변경하지 못했어요. 다시 시도해 주세요.'),
  });
}
