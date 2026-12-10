'use client';

import Link from 'next/link';

import { useQuery } from '@tanstack/react-query';

import { CHAT_ADMIN_PERMISSION_KEYS } from '@/entities/chat-admin/model/chat-admin';
import { permissionQueries } from '@/entities/permission/api/permission-api';
import { ADMIN_PATH } from '@/shared/model/paths';

/** 채팅 운영 권한이 하나라도 있을 때만 운영 도구로 가는 링크를 보인다. */
export function AdminConsoleLink() {
  const { data: permissions } = useQuery(
    permissionQueries.account(CHAT_ADMIN_PERMISSION_KEYS),
  );
  const allowed = CHAT_ADMIN_PERMISSION_KEYS.some(
    (key) => permissions?.[key] === true,
  );

  if (!allowed) return null;

  return (
    <Link
      href={ADMIN_PATH}
      className="flex h-9 w-full items-center px-2.5 typography-label-small text-on-surface-variant transition-colors pixel-notch hover:bg-surface-container/60 hover:text-on-surface"
    >
      운영 도구
    </Link>
  );
}
