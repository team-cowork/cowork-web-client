'use client';

import { useRef, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Badge, Button, FolderIcon } from '@team-cowork/design-system';

import {
  type ReadBundleResult,
  readBundle,
} from '@/features/applet-manage/lib/read-bundle';
import { useAppletMutations } from '@/features/applet-manage/model/use-applet-mutations';
import { appletQueries } from '@/entities/applet/api/applet-api';
import {
  type AppletVersion,
  isRejectedVersion,
} from '@/entities/applet/model/applet';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { cn } from '@/shared/lib/cn';

function FindingList({ version }: { version: AppletVersion }) {
  if (version.findings.length === 0) {
    return (
      <p className="typography-subtext-medium text-success">
        보안 검사에서 문제를 찾지 못했어요.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-1">
      {version.findings.map((finding, index) => (
        <li
          key={`${finding.ruleId}-${index}`}
          className="flex flex-wrap items-center gap-2 typography-subtext-small"
        >
          <Badge color={finding.severity === 'BLOCK' ? 'red' : 'amber'}>
            {finding.severity}
          </Badge>
          <span className="font-mono text-on-surface">{finding.ruleId}</span>
          {finding.path && (
            <span className="font-mono text-on-surface-variant">
              {finding.path}
              {finding.line != null && `:${finding.line}`}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 앱 번들 폴더를 골라 새 버전으로 올린다. 검사를 통과하면 바로 게시된다. */
export function AppletVersionUpload({
  appletId,
  currentPermissions,
}: {
  appletId: string;
  /** 지금 게시 버전이 요청하는 권한. 새 버전의 처음 선택값으로 쓴다. */
  currentPermissions: string[];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [bundle, setBundle] = useState<ReadBundleResult | null>(null);
  const [permissions, setPermissions] = useState(currentPermissions);
  const { data: functions } = useQuery(appletQueries.functions());
  const { upload } = useAppletMutations(appletId);

  const availablePermissions = [
    ...new Set(
      (functions ?? []).flatMap((fn) => (fn.permission ? [fn.permission] : [])),
    ),
  ];

  const handlePick = async (fileList: FileList | null) => {
    upload.reset();
    if (!fileList?.length) return;
    setBundle(await readBundle(Array.from(fileList)));
  };

  const result = upload.data;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="S"
          variant="weak"
          color="neutral"
          onClick={() => inputRef.current?.click()}
        >
          <FolderIcon />
          번들 폴더 고르기
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          {...{ webkitdirectory: '' }}
          onChange={(event) => {
            void handlePick(event.target.files);
            event.target.value = '';
          }}
        />
        <span className="typography-subtext-small text-on-surface-variant">
          HTML·CSS·JS·JSON과 PNG·JPEG·WebP·WOFF2, 파일당 256KB, 합계 1MB까지
        </span>
      </div>

      {bundle && (
        <div className="flex flex-col gap-2 bg-surface-container-low p-3 pixel-notch">
          <p className="typography-label-small text-on-surface">
            파일 {bundle.files.length}개
          </p>
          <ul className="flex max-h-32 flex-col gap-0.5 overflow-y-auto typography-subtext-small font-mono text-on-surface-variant">
            {bundle.files.map((file) => (
              <li key={file.path}>{file.path}</li>
            ))}
          </ul>
          {bundle.skipped.length > 0 && (
            <p className="typography-subtext-small text-on-surface-variant">
              뺀 파일:{' '}
              {bundle.skipped
                .map((item) => `${item.path} (${item.reason})`)
                .join(', ')}
            </p>
          )}
          {bundle.error && (
            <p role="alert" className="typography-subtext-medium text-error">
              {bundle.error}
            </p>
          )}
        </div>
      )}

      {availablePermissions.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="typography-label-x-small text-on-surface-variant">
            요청할 앱 권한 (팀이 승인해야 쓸 수 있어요)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {availablePermissions.map((permission) => {
              const selected = permissions.includes(permission);
              return (
                <button
                  key={permission}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setPermissions((prev) =>
                      selected
                        ? prev.filter((value) => value !== permission)
                        : [...prev, permission],
                    )
                  }
                  className={cn(
                    'h-8 cursor-pointer px-3 typography-subtext-small font-mono pixel-notch',
                    selected
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-surface-container text-on-surface-variant hover:text-on-surface',
                  )}
                >
                  {permission}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          type="button"
          disabled={
            !bundle ||
            !!bundle.error ||
            bundle.files.length === 0 ||
            upload.isPending
          }
          onClick={() =>
            bundle && upload.mutate({ files: bundle.files, permissions })
          }
        >
          {upload.isPending ? '검사하고 올리는 중…' : '새 버전 올리기'}
        </Button>
      </div>

      {upload.error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(upload.error, '버전을 올리지 못했어요.')}
        </p>
      )}
      {result && (
        <div className="flex flex-col gap-2 border-t border-outline-variant pt-3">
          <p className="typography-label-small text-on-surface">
            v{result.number}{' '}
            {isRejectedVersion(result)
              ? '보안 검사에서 막혀 게시하지 않았어요.'
              : '검사를 통과해 게시했어요.'}
          </p>
          <FindingList version={result} />
        </div>
      )}
    </div>
  );
}
