'use client';

import { type ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';

import { ErrorState, LoadingPane } from '@team-cowork/design-system';

import { MessageQuarantinePanel } from '@/features/chat-admin/ui/message-quarantine-panel';
import { ProjectionPanel } from '@/features/chat-admin/ui/projection-panel';
import { SearchIndexPanel } from '@/features/chat-admin/ui/search-index-panel';
import {
  CHAT_ADMIN_PERMISSIONS,
  CHAT_ADMIN_PERMISSION_KEYS,
} from '@/entities/chat-admin/model/chat-admin';
import { permissionQueries } from '@/entities/permission/api/permission-api';
import { getHttpErrorMessage } from '@/shared/api/http-error';
import { MobileNavButton } from '@/shared/ui/mobile-nav-button';

function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 bg-surface p-6 pixel-notch max-md:p-4">
      <header className="flex flex-col gap-1">
        <h2 className="typography-title-small text-on-surface">{title}</h2>
        <p className="typography-subtext-medium text-on-surface-variant">
          {description}
        </p>
      </header>
      {children}
    </section>
  );
}

/** 채팅 운영 도구. 계정 권한마다 볼 수 있는 패널이 다르다. */
export function ChatAdminConsole() {
  const {
    data: permissions,
    isLoading,
    error,
  } = useQuery(permissionQueries.account(CHAT_ADMIN_PERMISSION_KEYS));

  const can = (key: string) => permissions?.[key] === true;
  const allowedAny = CHAT_ADMIN_PERMISSION_KEYS.some(can);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-8 py-10 max-md:px-4 max-md:py-6">
        <header className="flex items-center gap-3">
          <MobileNavButton />
          <div className="flex flex-col">
            <h1 className="typography-title-medium text-on-surface">
              채팅 운영 도구
            </h1>
            <p className="typography-subtext-medium text-on-surface-variant">
              메시지 처리 파이프라인의 상태를 보고 복구해요.
            </p>
          </div>
        </header>

        {isLoading ? (
          <LoadingPane label="권한을 확인하는 중" />
        ) : error ? (
          <ErrorState
            title="권한을 확인하지 못했어요"
            description={getHttpErrorMessage(
              error,
              '잠시 후 다시 시도해 주세요.',
            )}
          />
        ) : !allowedAny ? (
          <ErrorState
            code="403"
            title="운영 도구를 쓸 권한이 없어요"
            description="계정 관리자에게 채팅 운영 권한을 요청해 주세요."
          />
        ) : (
          <>
            {can(CHAT_ADMIN_PERMISSIONS.quarantine) && (
              <Panel
                title="격리된 메시지"
                description="형식이 맞지 않거나 범위를 벗어나 처리하지 못한 메시지 이벤트예요."
              >
                <MessageQuarantinePanel />
              </Panel>
            )}
            {can(CHAT_ADMIN_PERMISSIONS.searchIndex) && (
              <Panel
                title="메시지 검색 색인"
                description="검색 색인과 메시지 저장소의 동기화 상태예요."
              >
                <SearchIndexPanel />
              </Panel>
            )}
            {can(CHAT_ADMIN_PERMISSIONS.viewProjections) && (
              <Panel
                title="채팅 스트림"
                description="채팅 읽기 모델이 이벤트 스트림을 얼마나 따라잡았는지 보여줘요."
              >
                <ProjectionPanel
                  canRebuild={can(CHAT_ADMIN_PERMISSIONS.rebuildProjections)}
                />
              </Panel>
            )}
          </>
        )}
      </div>
    </div>
  );
}
