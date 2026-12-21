'use client';

import { type SyntheticEvent, useState } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useQuery } from '@tanstack/react-query';

import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingPane,
  Modal,
  PlusIcon,
  TextArea,
  TextField,
} from '@team-cowork/design-system';

import { useCreateApplet } from '@/features/applet-manage/model/use-applet-mutations';
import { appletQueries } from '@/entities/applet/api/applet-api';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { formatDate } from '@/shared/lib/format-date';
import { appDetailPath } from '@/shared/model/paths';
import { MobileNavButton } from '@/shared/ui/mobile-nav-button';

function CreateAppletForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const create = useCreateApplet();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    create.mutate(
      { name: name.trim(), description: description.trim() || null },
      { onSuccess: (applet) => router.push(appDetailPath(applet.appletId)) },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        label="이름"
        value={name}
        onChange={(event) => setName(event.target.value)}
        disabled={create.isPending}
      />
      <TextArea
        label="설명"
        rows={3}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        disabled={create.isPending}
      />
      <p className="typography-subtext-small text-on-surface-variant">
        버전을 올려 게시하기 전까지는 나만 볼 수 있어요.
      </p>
      {create.error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(create.error, '앱을 만들지 못했어요.')}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={create.isPending}
          onClick={onCancel}
        >
          취소
        </Button>
        <Button type="submit" disabled={create.isPending || !name.trim()}>
          만들기
        </Button>
      </div>
    </form>
  );
}

/** 내가 만든 앱 목록. 앱을 만들고 관리 화면으로 들어간다. */
export function AppletList() {
  const {
    data: applets,
    isLoading,
    error,
    refetch,
  } = useQuery(appletQueries.mine());
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-8 py-10 max-md:px-4 max-md:py-6">
        <header className="flex flex-wrap items-center gap-3">
          <MobileNavButton />
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="typography-title-medium text-on-surface">내 앱</h1>
            <p className="typography-subtext-medium text-on-surface-variant">
              팀에 설치해 쓸 수 있는 웹 앱을 만들고 버전을 올려요.
            </p>
          </div>
          <Button size="S" onClick={() => setCreateOpen(true)}>
            <PlusIcon />앱 만들기
          </Button>
        </header>

        {isLoading ? (
          <LoadingPane label="앱을 불러오는 중" />
        ) : error ? (
          <ErrorState
            title="앱을 불러오지 못했어요"
            description={getHttpErrorMessage(
              error,
              '잠시 후 다시 시도해 주세요.',
            )}
            action={
              <Button
                size="S"
                variant="weak"
                color="neutral"
                onClick={() => void refetch()}
              >
                다시 시도
              </Button>
            }
          />
        ) : !applets?.length ? (
          <EmptyState
            title="아직 만든 앱이 없어요"
            action={
              <Button size="S" onClick={() => setCreateOpen(true)}>
                앱 만들기
              </Button>
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
            {applets.map((applet) => (
              <li key={applet.appletId}>
                <Link
                  href={appDetailPath(applet.appletId)}
                  className="flex h-full flex-col gap-2 bg-surface p-4 transition-colors pixel-notch hover:bg-surface-container"
                >
                  <div className="flex items-center gap-2">
                    <h2 className="truncate typography-label-large text-on-surface">
                      {applet.name}
                    </h2>
                    <Badge
                      color={applet.publishedVersionId ? 'green' : 'neutral'}
                    >
                      {applet.publishedVersionId ? '게시 중' : '비공개'}
                    </Badge>
                  </div>
                  {applet.description && (
                    <p className="line-clamp-2 typography-subtext-medium text-on-surface-variant">
                      {applet.description}
                    </p>
                  )}
                  <p className="mt-auto typography-subtext-small text-on-surface-variant">
                    {formatDate(applet.updatedAt)} 수정
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="앱 만들기"
        className="w-[480px]"
      >
        {createOpen && (
          <CreateAppletForm onCancel={() => setCreateOpen(false)} />
        )}
      </Modal>
    </div>
  );
}
