'use client';

import { UsersIcon } from '@team-cowork/design-system';

import { useVoiceChannelParticipants } from '@/features/voice-session/model/use-voice-channel-participants';
import { cn } from '@/shared/lib/cn';

export interface VoiceParticipantBadgeProps {
  channelId: number;
  className?: string;
}

export function VoiceParticipantBadge({
  channelId,
  className,
}: VoiceParticipantBadgeProps) {
  const { participants } = useVoiceChannelParticipants(channelId);
  const count = participants?.length;

  if (count === undefined) return null;

  return (
    <span
      className={cn(
        'flex shrink-0 items-center gap-[5px] bg-surface-container px-2 py-[3px] pixel-notch',
        className,
      )}
    >
      <UsersIcon size={14} className="shrink-0 text-on-surface-variant" />
      <span className="typography-subtext-small text-on-surface-variant">
        {count}
      </span>
    </span>
  );
}
