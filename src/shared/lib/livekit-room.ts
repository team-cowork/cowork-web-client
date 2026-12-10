import { type Room, Track } from 'livekit-client';

export interface RoomParticipantSnapshot {
  identity: string;
  userId: number | null;
  speaking: boolean;
  muted: boolean;
  /** 스피커(다른 참가자 소리)를 끈 상태. 참가자가 데이터 메시지로 알려 준다 */
  deafened: boolean;
  isLocal: boolean;
}

// 서버는 LiveKit identity에 사용자 ID를 넣는다. 참여자와 카메라를 같은 규칙으로 묶어야 카드에 영상이 붙는다
export function toUserId(identity: string): number | null {
  const userId = Number.parseInt(identity, 10);

  return Number.isNaN(userId) ? null : userId;
}

// 내 참가자를 맨 앞에 두고 원격 참가자를 잇는다
export function listParticipants(room: Room) {
  return [room.localParticipant, ...room.remoteParticipants.values()];
}

const NO_DEAFENED: ReadonlySet<string> = new Set();

/** deafened에는 스피커를 끈 참가자의 identity를 담는다 */
export function toRoomParticipants(
  room: Room,
  deafened: ReadonlySet<string> = NO_DEAFENED,
): RoomParticipantSnapshot[] {
  return listParticipants(room).map((participant) => ({
    identity: participant.identity,
    userId: toUserId(participant.identity),
    speaking: participant.isSpeaking,
    muted: !participant.isMicrophoneEnabled,
    deafened: deafened.has(participant.identity),
    isLocal: participant.isLocal,
  }));
}

// 스피커 끄기는 내 쪽 음량만 바꾸므로 LiveKit이 다른 참가자에게 알려 주지 않는다.
// 서버 토큰에 참가자 속성을 바꿀 권한이 없어 데이터 메시지로 알린다.
export const VOICE_STATE_TOPIC = 'voice-state';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** to를 주면 그 참가자에게만 보낸다. 데이터 전송 권한이 없는 방에서는 조용히 넘어간다 */
export async function publishDeafened(
  room: Room,
  deafened: boolean,
  to?: string[],
) {
  await room.localParticipant
    .publishData(encoder.encode(JSON.stringify({ deafened })), {
      reliable: true,
      topic: VOICE_STATE_TOPIC,
      destinationIdentities: to,
    })
    .catch(() => undefined);
}

/** 형식이 맞지 않으면 null */
export function readDeafened(payload: Uint8Array): boolean | null {
  try {
    const value: unknown = JSON.parse(decoder.decode(payload));

    return typeof value === 'object' &&
      value !== null &&
      'deafened' in value &&
      typeof value.deafened === 'boolean'
      ? value.deafened
      : null;
  } catch {
    return null;
  }
}

export interface RoomCamera {
  identity: string;
  userId: number | null;
  track: Track;
  isLocal: boolean;
}

export function toRoomCameras(room: Room): RoomCamera[] {
  return listParticipants(room).flatMap((participant) => {
    const publication = participant.getTrackPublication(Track.Source.Camera);
    // 카메라를 끄면 발행은 남기고 음소거만 하므로 꺼진 트랙은 뺀다
    if (!publication?.track || publication.isMuted) return [];

    return [
      {
        identity: participant.identity,
        userId: toUserId(participant.identity),
        track: publication.track,
        isLocal: participant.isLocal,
      },
    ];
  });
}

export function applyRemoteVolume(room: Room, enabled: boolean) {
  const volume = enabled ? 1 : 0;

  room.remoteParticipants.forEach((participant) => {
    participant.setVolume(volume);
    participant.setVolume(volume, Track.Source.ScreenShareAudio);
  });
}

// 서버는 screen_share 권한이 있을 때만 토큰에 카메라 송출을 넣는다
export function canPublishCamera(room: Room) {
  const permissions = room.localParticipant.permissions;

  if (!permissions?.canPublish) return false;

  const sources = permissions.canPublishSources;

  return (
    sources.length === 0 ||
    sources.includes(Track.sourceToProto(Track.Source.Camera))
  );
}
