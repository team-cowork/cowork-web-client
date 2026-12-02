import { queryOptions } from '@tanstack/react-query';

import { getGithubIssues } from '@/entities/github/api/get-github-issues';
import { getGithubOrgRepos } from '@/entities/github/api/get-github-org-repos';
import { getGithubPull } from '@/entities/github/api/get-github-pull';
import { getGithubPullBoard } from '@/entities/github/api/get-github-pull-board';
import { getGithubPullFiles } from '@/entities/github/api/get-github-pull-files';
import { getProjectGithubRepos } from '@/entities/github/api/get-project-github-repos';

// PR 은 GitHub 에서 머지·Ready for review·닫힘으로 바뀌므로, 보드를 보는 동안 주기적으로 다시 읽어 카드가 옮겨지게 한다.
// 서버는 GitHub 를 부르지 않고 웹훅으로 저장해 둔 값을 읽어 와서 자주 읽어도 부담이 적다.
const PULL_BOARD_REFETCH_MS = 15_000;

export const githubQueries = {
  all: () => ['github'] as const,
  orgRepos: (projectId: number) =>
    queryOptions({
      queryKey: [...githubQueries.all(), 'orgRepos', projectId],
      queryFn: () => getGithubOrgRepos(projectId),
    }),
  projectRepos: (projectId: number) =>
    queryOptions({
      queryKey: [...githubQueries.all(), 'projectRepos', projectId],
      queryFn: () => getProjectGithubRepos(projectId),
    }),
  // 한 저장소의 PR 보드·상세·변경 파일 키를 모두 포함하는 접두사. 무효화할 때 쓴다.
  pulls: (projectId: number, repoId: number) =>
    [...githubQueries.all(), projectId, repoId, 'pulls'] as const,
  pullBoard: (projectId: number, repoId: number) =>
    queryOptions({
      queryKey: [...githubQueries.pulls(projectId, repoId), 'board'],
      queryFn: () => getGithubPullBoard(projectId, repoId),
      staleTime: PULL_BOARD_REFETCH_MS / 2,
      refetchInterval: PULL_BOARD_REFETCH_MS,
    }),
  pull: (projectId: number, repoId: number, prNumber: number) =>
    queryOptions({
      queryKey: [...githubQueries.pulls(projectId, repoId), prNumber],
      queryFn: () => getGithubPull(projectId, repoId, prNumber),
    }),
  pullFiles: (projectId: number, repoId: number, prNumber: number) =>
    queryOptions({
      queryKey: [...githubQueries.pulls(projectId, repoId), prNumber, 'files'],
      queryFn: () => getGithubPullFiles(projectId, repoId, prNumber),
    }),
  issues: (projectId: number, repoId: number) =>
    queryOptions({
      queryKey: [...githubQueries.all(), projectId, repoId, 'issues'],
      queryFn: () => getGithubIssues(projectId, repoId),
    }),
} as const;
