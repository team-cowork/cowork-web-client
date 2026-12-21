'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/shared/lib/cn';
import {
  channelSettingsOverviewPath,
  channelSettingsPermissionsPath,
  channelSettingsWebhooksPath,
} from '@/shared/model/paths';

interface SettingsNavSection {
  label: string;
  href: string;
}

export interface ChannelSettingsNavProps {
  teamId: number;
  channelId: number;
  channelName: string;
  className?: string;
}

export function ChannelSettingsNav({
  teamId,
  channelId,
  channelName,
  className,
}: ChannelSettingsNavProps) {
  const pathname = usePathname();
  const sections: SettingsNavSection[] = [
    { label: '개요', href: channelSettingsOverviewPath(teamId, channelId) },
    { label: '권한', href: channelSettingsPermissionsPath(teamId, channelId) },
    { label: '웹훅', href: channelSettingsWebhooksPath(teamId, channelId) },
  ];

  return (
    <nav
      aria-label="채널 설정"
      className={cn(
        'flex w-60 shrink-0 flex-col bg-surface-container-low px-3 py-6 max-md:w-full max-md:py-3 max-md:pr-14',
        className,
      )}
    >
      <h1 className="truncate px-2.5 pb-4 typography-label-small text-on-surface max-md:pb-2">
        # {channelName}
      </h1>
      <ul className="flex flex-col gap-0.5 max-md:flex-row max-md:overflow-x-auto">
        {sections.map((section) => {
          const active = pathname === section.href;

          return (
            <li key={section.href}>
              <Link
                href={section.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-9 items-center px-2.5 typography-label-small whitespace-nowrap transition-colors pixel-notch',
                  active
                    ? 'bg-surface-container text-on-surface'
                    : 'text-on-surface-variant hover:bg-surface-container/60 hover:text-on-surface',
                )}
              >
                {section.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
