'use client';

import { type SyntheticEvent, useEffect, useState } from 'react';

import Link from 'next/link';

import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { type FallbackProps } from 'react-error-boundary';

import { Button, ErrorState, LoadingPane } from '@team-cowork/design-system';

import { AgentTokenSettings } from '@/features/agent-token/ui/agent-token-settings';
import { AdminConsoleLink } from '@/features/chat-admin/ui/admin-console-link';
import { BlockedUserList } from '@/features/dm-manage/ui/blocked-user-list';
import { LogoutButton } from '@/features/logout/ui/logout-button';
import { ScheduledMessageList } from '@/features/message-schedule/ui/scheduled-message-list';
import { NotificationSettings } from '@/features/notification-settings/ui/notification-settings';
import { ConnectedAppList } from '@/features/oauth-consent/ui/connected-app-list';
import {
  ProfileBasicFields,
  type ProfileBasicValues,
} from '@/features/profile-edit/ui/profile-basic-fields';
import {
  KEEP_PROFILE_IMAGE,
  type ProfileImageDraft,
} from '@/features/profile-image/model/profile-image-draft';
import { ProfileImageField } from '@/features/profile-image/ui/profile-image-field';
import { userQueries } from '@/entities/user/api/user-queries';
import {
  supportsProfileBanner,
  toProfileBannerColor,
} from '@/entities/user/model/profile-banner';
import { type UpdateMeRequest, type User } from '@/entities/user/model/user';
import {
  type ProfileSaveResult,
  useSaveProfile,
} from '@/widgets/profile-settings/model/use-save-profile';
import { QueryBoundary } from '@/shared/ui/query-boundary';
import { APPS_PATH } from '@/shared/model/paths';
import { SettingsCard } from '@/shared/ui/settings-card';
import { SettingsLayout } from '@/shared/ui/settings-layout';
import { SettingsNavItem } from '@/shared/ui/settings-nav-item';

function ProfileSettingsFooter() {
  return (
    <ul className="flex flex-col gap-0.5 border-t border-outline-variant pt-3">
      <li>
        <Link
          href={APPS_PATH}
          className="flex h-9 w-full items-center px-2.5 typography-label-small text-on-surface-variant transition-colors pixel-notch hover:bg-surface-container/60 hover:text-on-surface"
        >
          내 앱 개발
        </Link>
      </li>
      <li>
        <AdminConsoleLink />
      </li>
      <li>
        <LogoutButton />
      </li>
    </ul>
  );
}

type ProfileSettingsTab =
  | 'account'
  | 'notifications'
  | 'scheduled'
  | 'blocked'
  | 'agents'
  | 'connected-apps';

const TABS: { value: ProfileSettingsTab; label: string }[] = [
  { value: 'account', label: '계정' },
  { value: 'notifications', label: '알림' },
  { value: 'scheduled', label: '예약 메시지' },
  { value: 'blocked', label: '차단한 사용자' },
  { value: 'agents', label: 'AI 에이전트' },
  { value: 'connected-apps', label: '연결된 앱' },
];

function TabError({ resetErrorBoundary }: FallbackProps) {
  return (
    <ErrorState
      title="불러오지 못했어요"
      description="잠시 후 다시 시도해 주세요."
      action={
        <Button
          type="button"
          variant="weak"
          color="neutral"
          onClick={resetErrorBoundary}
        >
          다시 시도
        </Button>
      }
    />
  );
}

function TabContent({ tab }: { tab: ProfileSettingsTab }) {
  switch (tab) {
    case 'account':
      return <AccountSettings />;
    case 'notifications':
      return <NotificationSettings />;
    case 'scheduled':
      return (
        <SettingsCard title="예약 메시지">
          <ScheduledMessageList />
        </SettingsCard>
      );
    case 'blocked':
      return (
        <SettingsCard title="차단한 사용자">
          <BlockedUserList />
        </SettingsCard>
      );
    case 'agents':
      return (
        <SettingsCard title="에이전트 토큰">
          <AgentTokenSettings />
        </SettingsCard>
      );
    case 'connected-apps':
      return (
        <SettingsCard title="연결된 앱 (MCP)">
          <ConnectedAppList />
        </SettingsCard>
      );
  }
}

export function ProfileSettings() {
  const [tab, setTab] = useState<ProfileSettingsTab>('account');
  const { data: user } = useQuery(userQueries.me());

  return (
    <SettingsLayout
      nav={
        <>
          <p className="truncate px-2.5 pb-4 typography-label-small text-on-surface max-md:pb-1">
            {user?.name}
          </p>
          <ul className="flex flex-col gap-0.5 max-md:flex-row max-md:overflow-x-auto">
            {TABS.map((item) => (
              <li key={item.value} className="max-md:shrink-0">
                <SettingsNavItem
                  active={tab === item.value}
                  onClick={() => setTab(item.value)}
                >
                  {item.label}
                </SettingsNavItem>
              </li>
            ))}
          </ul>
        </>
      }
      footer={<ProfileSettingsFooter />}
    >
      <QueryBoundary
        key={tab}
        loadingFallback={<LoadingPane />}
        errorFallback={TabError}
      >
        <TabContent tab={tab} />
      </QueryBoundary>
    </SettingsLayout>
  );
}

function AccountSettings() {
  const { data: user } = useSuspenseQuery(userQueries.me());

  return <ProfileEditForm user={user} />;
}

function toBasicValues(user: User): ProfileBasicValues {
  return {
    nickname: user.nickname ?? '',
    description: user.description ?? '',
    bannerColor: toProfileBannerColor(user.banner_color),
  };
}

function resultMessage({ image, fields }: ProfileSaveResult) {
  if (image !== 'failed' && fields !== 'failed') {
    return { text: '저장했어요.', error: false };
  }
  if (image === 'failed' && fields === 'saved') {
    return {
      text: '기본 정보는 저장했지만 프로필 사진은 저장하지 못했어요. 다시 시도해 주세요.',
      error: true,
    };
  }
  if (fields === 'failed' && image === 'saved') {
    return {
      text: '프로필 사진은 저장했지만 기본 정보는 저장하지 못했어요. 다시 시도해 주세요.',
      error: true,
    };
  }

  return { text: '저장하지 못했어요. 다시 시도해 주세요.', error: true };
}

/**
 * 프로필 사진과 기본 정보를 한 폼으로 묶는다.
 * 사진을 고르거나 지워도 저장하기 전까지는 미리보기에만 반영하고, 저장·취소 버튼 하나로 함께 처리한다.
 */
function ProfileEditForm({ user }: { user: User }) {
  const [image, setImage] = useState<ProfileImageDraft>(KEEP_PROFILE_IMAGE);
  const [values, setValues] = useState(() => toBasicValues(user));
  const [result, setResult] = useState<ProfileSaveResult | null>(null);
  const { save, isPending } = useSaveProfile();

  const saved = toBasicValues(user);
  const bannerSupported = supportsProfileBanner(user);
  const bannerDirty =
    bannerSupported && values.bannerColor !== saved.bannerColor;
  const fieldsDirty =
    values.nickname !== saved.nickname ||
    values.description !== saved.description ||
    bannerDirty;
  const dirty = image.type !== 'keep' || fieldsDirty;

  // 저장하지 않은 변경이 있으면 새로고침·창 닫기 전에 브라우저 확인 창을 띄운다.
  useEffect(() => {
    if (!dirty) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) =>
      event.preventDefault();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  const handleSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    setResult(null);

    const fields: UpdateMeRequest | undefined = fieldsDirty
      ? {
          nickname: values.nickname,
          description: values.description,
          ...(bannerDirty && { banner_color: values.bannerColor }),
        }
      : undefined;
    const next = await save({ image, fields });
    // 저장된 사진은 서버 값으로 보여 주고, 실패한 사진은 다시 저장할 수 있게 남겨 둔다.
    if (next.image === 'saved') setImage(KEEP_PROFILE_IMAGE);
    setResult(next);
  };

  const handleReset = () => {
    setImage(KEEP_PROFILE_IMAGE);
    setValues(saved);
    setResult(null);
  };

  const message = result && resultMessage(result);

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="flex flex-col gap-3.5"
    >
      <SettingsCard title="프로필 사진">
        <ProfileImageField
          user={user}
          draft={image}
          onChange={(draft) => {
            setImage(draft);
            setResult(null);
          }}
          disabled={isPending}
        />
      </SettingsCard>
      <SettingsCard title="기본 정보">
        <ProfileBasicFields
          values={values}
          onChange={(next) => {
            setValues(next);
            setResult(null);
          }}
          bannerSupported={bannerSupported}
          disabled={isPending}
        />
      </SettingsCard>

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {message && (
          <p
            role={message.error ? 'alert' : 'status'}
            className={
              message.error
                ? 'mr-auto typography-subtext-medium text-error'
                : 'mr-auto typography-subtext-medium text-success'
            }
          >
            {message.text}
          </p>
        )}
        <Button
          type="button"
          variant="weak"
          color="neutral"
          disabled={!dirty || isPending}
          onClick={handleReset}
        >
          취소
        </Button>
        <Button type="submit" disabled={!dirty || isPending}>
          {isPending ? '저장 중…' : '저장'}
        </Button>
      </div>
    </form>
  );
}
