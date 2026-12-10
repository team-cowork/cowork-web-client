'use client';

import { type ReactNode, type SyntheticEvent, useState } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useQuery } from '@tanstack/react-query';

import {
  ArrowLeftIcon,
  Badge,
  Button,
  Dialog,
  ErrorState,
  LoadingPane,
  TextArea,
  TextField,
} from '@team-cowork/design-system';

import { useAppletMutations } from '@/features/applet-manage/model/use-applet-mutations';
import {
  AppletHttpTargetList,
  AppletKeyValueList,
} from '@/features/applet-manage/ui/applet-environment';
import { AppletVersionList } from '@/features/applet-manage/ui/applet-version-list';
import { AppletVersionUpload } from '@/features/applet-manage/ui/applet-version-upload';
import { appletQueries } from '@/entities/applet/api/applet-api';
import { type Applet } from '@/entities/applet/model/applet';
import { getHttpErrorMessage, isHttpStatus } from '@/shared/api/http-error';
import { APPS_PATH } from '@/shared/model/paths';
import { CopyField } from '@/shared/ui/copy-field';
import { MobileNavButton } from '@/shared/ui/mobile-nav-button';

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 bg-surface p-6 pixel-notch max-md:p-4">
      <header className="flex flex-col gap-1">
        <h2 className="typography-title-small text-on-surface">{title}</h2>
        {description && (
          <p className="typography-subtext-medium text-on-surface-variant">
            {description}
          </p>
        )}
      </header>
      {children}
    </section>
  );
}

function AppletInfoForm({ applet }: { applet: Applet }) {
  const { update } = useAppletMutations(applet.appletId);
  const [name, setName] = useState(applet.name);
  const [description, setDescription] = useState(applet.description ?? '');
  const dirty =
    name.trim() !== applet.name ||
    description.trim() !== (applet.description ?? '');

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!name.trim() || !dirty) return;
    update.mutate({ name: name.trim(), description: description.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <TextField
        label="이름"
        value={name}
        onChange={(event) => setName(event.target.value)}
        disabled={update.isPending}
      />
      <TextArea
        label="설명"
        rows={3}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        disabled={update.isPending}
      />
      <div className="flex flex-col gap-2">
        <p className="typography-label-x-small text-on-surface-variant">
          앱 ID (팀 설정에서 설치할 때 입력해요)
        </p>
        <CopyField value={applet.appletId} label="앱 ID 복사" />
      </div>
      {update.error && (
        <p role="alert" className="typography-subtext-medium text-error">
          {getHttpErrorMessage(update.error, '저장하지 못했어요.')}
        </p>
      )}
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={update.isPending || !dirty || !name.trim()}
        >
          저장
        </Button>
      </div>
    </form>
  );
}

/** 앱 하나의 관리 화면. 정보·버전·환경 설정을 한 페이지에 모은다. */
export function AppletDetail({ appletId }: { appletId: string }) {
  const router = useRouter();
  const {
    data: applet,
    isLoading,
    error,
  } = useQuery(appletQueries.detail(appletId));
  const { remove } = useAppletMutations(appletId);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <LoadingPane label="앱을 불러오는 중" />
      </div>
    );
  }
  if (error || !applet) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <ErrorState
          code={isHttpStatus(error, 404) ? '404' : undefined}
          title={
            isHttpStatus(error, 404)
              ? '앱을 찾을 수 없어요'
              : '앱을 불러오지 못했어요'
          }
          action={
            <Link
              href={APPS_PATH}
              className="typography-label-small text-primary"
            >
              내 앱으로 돌아가기
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-8 py-10 max-md:px-4 max-md:py-6">
        <header className="flex flex-wrap items-center gap-3">
          <MobileNavButton />
          <Link
            href={APPS_PATH}
            aria-label="내 앱"
            className="flex text-on-surface-variant hover:text-on-surface"
          >
            <ArrowLeftIcon size={20} />
          </Link>
          <h1 className="min-w-0 flex-1 truncate typography-title-medium text-on-surface">
            {applet.name}
          </h1>
          <Badge color={applet.publishedVersionId ? 'green' : 'neutral'}>
            {applet.publishedVersionId ? '게시 중' : '비공개'}
          </Badge>
          <Button
            size="S"
            variant="weak"
            color="danger"
            onClick={() => setDeleteOpen(true)}
          >
            앱 삭제
          </Button>
        </header>

        <Section title="기본 정보">
          <AppletInfoForm key={applet.updatedAt} applet={applet} />
        </Section>

        <Section
          title="새 버전 올리기"
          description="번들을 올리면 자동으로 보안 검사하고, 통과하면 바로 게시해요."
        >
          <AppletVersionUpload
            appletId={applet.appletId}
            currentPermissions={applet.permissions ?? []}
          />
        </Section>

        <Section
          title="버전"
          description="게시 버전과 최근 통과한 5개 버전만 파일을 보관해요."
        >
          <AppletVersionList applet={applet} />
        </Section>

        <Section
          title="환경변수"
          description="앱을 실행하는 모든 클라이언트에 전달돼요. 공개해도 되는 값만 넣으세요."
        >
          <AppletKeyValueList appletId={applet.appletId} kind="variable" />
        </Section>

        <Section
          title="시크릿"
          description="암호화해 저장하고 서버의 플랫폼 함수에서만 써요. 저장한 값은 다시 볼 수 없어요."
        >
          <AppletKeyValueList appletId={applet.appletId} kind="secret" />
        </Section>

        <Section
          title="HTTP 대상"
          description="앱이 http.fetch로 요청할 수 있는 https 호스트예요. 헤더·쿼리에 {{secrets.NAME}}을 넣으면 서버가 시크릿으로 바꿔요."
        >
          <AppletHttpTargetList appletId={applet.appletId} />
        </Section>
      </div>

      <Dialog
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          remove.reset();
        }}
        tone="danger"
        title={`${applet.name} 앱을 삭제할까요?`}
        description={
          remove.error
            ? getHttpErrorMessage(remove.error, '삭제하지 못했어요.')
            : '설치한 팀에서도 더 이상 쓸 수 없고 되돌릴 수 없어요.'
        }
      >
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={remove.isPending}
          onClick={() => setDeleteOpen(false)}
        >
          취소
        </Button>
        <Button
          type="button"
          color="danger"
          disabled={remove.isPending}
          onClick={() =>
            remove.mutate(undefined, {
              onSuccess: () => router.replace(APPS_PATH),
            })
          }
        >
          삭제
        </Button>
      </Dialog>
    </div>
  );
}
