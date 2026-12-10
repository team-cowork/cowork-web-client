'use client';

import { notFound } from 'next/navigation';

import { TeamAppletSettings } from '@/features/applet-install/ui/team-applet-settings';
import { useRouteIds } from '@/shared/lib/use-route-ids';

export default function TeamSettingsAppsPage() {
  const { teamId } = useRouteIds();

  if (teamId === null) notFound();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="typography-title-medium text-on-surface">앱</h1>
      <TeamAppletSettings teamId={teamId} />
    </div>
  );
}
