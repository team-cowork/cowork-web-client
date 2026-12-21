'use client';

import { useQuery } from '@tanstack/react-query';

import {
  Badge,
  Button,
  EmptyState,
  LoadingPane,
} from '@team-cowork/design-system';

import { useAppletMutations } from '@/features/applet-manage/model/use-applet-mutations';
import { appletQueries } from '@/entities/applet/api/applet-api';
import { type Applet, isRejectedVersion } from '@/entities/applet/model/applet';
import { getHttpErrorMessage, isHttpStatus } from '@/shared/api/http-error';
import { formatDateTime } from '@/shared/lib/date-time-local';

/** 올린 버전(최신순). 보관된 통과 버전으로 게시를 되돌릴 수 있다. */
export function AppletVersionList({ applet }: { applet: Applet }) {
  const { data: versions, isLoading } = useQuery(
    appletQueries.versions(applet.appletId),
  );
  const { publish, unpublish } = useAppletMutations(applet.appletId);

  if (isLoading) return <LoadingPane label="버전을 불러오는 중" />;
  if (!versions?.length) {
    return <EmptyState title="아직 올린 버전이 없어요" />;
  }

  const error = publish.error ?? unpublish.error;

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-outline-variant">
        {versions.map((version) => {
          const published = version.versionId === applet.publishedVersionId;
          const rejected = isRejectedVersion(version);

          return (
            <li
              key={version.versionId}
              className="flex flex-wrap items-center gap-3 py-2.5"
            >
              <span className="typography-label-medium text-on-surface">
                v{version.number}
              </span>
              {published && <Badge color="green">게시 중</Badge>}
              {rejected && <Badge color="red">거절됨</Badge>}
              <span className="typography-subtext-small text-on-surface-variant">
                {formatDateTime(version.createdAt)}
                {version.findings.length > 0 &&
                  ` · 검사 결과 ${version.findings.length}건`}
                {version.permissions.length > 0 &&
                  ` · 권한 ${version.permissions.join(', ')}`}
              </span>
              <span className="ml-auto">
                {published ? (
                  <Button
                    size="S"
                    variant="weak"
                    color="danger"
                    disabled={unpublish.isPending}
                    onClick={() => unpublish.mutate()}
                  >
                    게시 중단
                  </Button>
                ) : (
                  !rejected && (
                    <Button
                      size="S"
                      variant="weak"
                      color="neutral"
                      disabled={publish.isPending}
                      onClick={() => publish.mutate(version.versionId)}
                    >
                      이 버전 게시
                    </Button>
                  )
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {isHttpStatus(error, 409)
            ? '파일이 보관되지 않은 오래된 버전이라 게시할 수 없어요.'
            : getHttpErrorMessage(error, '게시 상태를 바꾸지 못했어요.')}
        </p>
      )}
    </div>
  );
}
