import { type Track } from 'livekit-client';

import { MicIcon, MicOffIcon } from '@team-cowork/design-system';

import { userDisplayName } from '@/entities/user/lib/user-display';
import { type User } from '@/entities/user/model/user';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { HeadphonesOffIcon } from '@/shared/ui/icons/headphones-off-icon';
import { TrackVideo } from '@/shared/ui/track-video';

export interface VoiceParticipantCardProps {
  user?: User;
  fallbackName?: string;
  speaking?: boolean;
  muted?: boolean;
  /** 스피커를 끈 상태. 마이크 아이콘 옆에 사선 그은 헤드셋을 보인다 */
  deafened?: boolean;
  live?: boolean;
  /** 카메라를 켰으면 아바타 대신 영상을 보여 준다 */
  videoTrack?: Track;
  mirrored?: boolean;
  className?: string;
}

export function VoiceParticipantCard({
  user,
  fallbackName,
  speaking = false,
  muted = false,
  deafened = false,
  live = false,
  videoTrack,
  mirrored = false,
  className,
}: VoiceParticipantCardProps) {
  const displayName = userDisplayName(user, fallbackName ?? '알 수 없음');
  const MicStateIcon = muted ? MicOffIcon : MicIcon;
  const liveBadge = live && (
    <span className="shrink-0 bg-error px-1.5 py-0.5 text-[0.6875rem] font-bold text-on-error pixel-notch">
      LIVE
    </span>
  );

  if (videoTrack)
    return (
      <div
        className={cn(
          'relative h-49 w-70 overflow-hidden bg-black outline-3 -outline-offset-3 pixel-notch-md',
          speaking ? 'outline-cowork-green-500' : 'outline-transparent',
          className,
        )}
      >
        <TrackVideo track={videoTrack} fit="cover" mirrored={mirrored} />
        <span className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] items-center gap-1.5 bg-black/60 px-2 py-1 pixel-notch">
          <MicStateIcon
            size={14}
            aria-label={muted ? '마이크 꺼짐' : '마이크 켜짐'}
            className="shrink-0 text-white"
          />
          {deafened && (
            <HeadphonesOffIcon
              size={14}
              aria-label="스피커 꺼짐"
              className="shrink-0 text-white"
            />
          )}
          <span className="truncate typography-subtext-medium text-white">
            {displayName}
          </span>
          {liveBadge}
        </span>
      </div>
    );

  return (
    <div
      className={cn(
        'flex h-49 w-70 flex-col items-center justify-center gap-3.5 bg-surface-container-low pt-6 pb-5 pixel-notch',
        className,
      )}
    >
      <span
        className={cn(
          'inline-flex p-1 outline-3 -outline-offset-3 pixel-notch-md',
          speaking ? 'outline-cowork-green-500' : 'outline-transparent',
        )}
      >
        <Avatar
          src={user?.profile_image_url ?? undefined}
          name={user?.name ?? fallbackName}
          size={80}
        />
      </span>

      <span className="flex items-center gap-1.5">
        <MicStateIcon
          size={16}
          aria-label={muted ? '마이크 꺼짐' : '마이크 켜짐'}
          className={cn(
            'shrink-0',
            muted ? 'text-primary' : 'text-on-surface-variant',
          )}
        />
        {deafened && (
          <HeadphonesOffIcon
            size={16}
            aria-label="스피커 꺼짐"
            className="shrink-0 text-primary"
          />
        )}
        <span className="truncate typography-label-small text-on-surface">
          {displayName}
        </span>
        {liveBadge}
      </span>
    </div>
  );
}
