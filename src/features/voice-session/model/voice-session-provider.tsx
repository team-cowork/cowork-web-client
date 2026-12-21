'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { type RemoteTrack, Room, RoomEvent, Track } from 'livekit-client';

import { postVoiceJoin } from '@/entities/voice/api/post-voice-join';
import { postVoiceLeave } from '@/entities/voice/api/post-voice-leave';
import { voiceQueries } from '@/entities/voice/api/voice-queries';
import { type VoiceRoomParticipant } from '@/entities/voice/model/voice';
import { createExclusiveQueue } from '@/shared/lib/exclusive-queue';
import {
  applyRemoteVolume,
  canPublishCamera,
  publishDeafened,
  readDeafened,
  type RoomCamera,
  toRoomCameras,
  toRoomParticipants,
  VOICE_STATE_TOPIC,
} from '@/shared/lib/livekit-room';
import { useRemoteAudioToggle } from '@/shared/lib/use-remote-audio-toggle';

export type VoiceSessionStatus = 'idle' | 'connecting' | 'connected';

interface VoiceSessionContextValue {
  channelId: number | null;
  sessionId: string | null;
  connectedAt: string | null;
  status: VoiceSessionStatus;
  participants: VoiceRoomParticipant[];
  /** 카메라를 켠 참가자. 서버는 screen_share 권한이 있을 때만 카메라 송출을 허용한다 */
  cameras: RoomCamera[];
  cameraEnabled: boolean;
  canUseCamera: boolean;
  micEnabled: boolean;
  audioEnabled: boolean;
  /** 브라우저 자동재생 정책 때문에 원격 음성을 재생하지 못하는 상태 */
  audioPlaybackBlocked: boolean;
  join: (channelId: number) => Promise<void>;
  leave: () => Promise<void>;
  toggleMic: () => Promise<void>;
  toggleAudio: () => void;
  /** 사용자 클릭 안에서 호출해야 브라우저가 재생을 허용한다 */
  resumeAudio: () => Promise<void>;
  toggleCamera: () => Promise<void>;
  stopCamera: () => Promise<void>;
}

const VoiceSessionContext = createContext<VoiceSessionContextValue | null>(
  null,
);

export function useVoiceSession() {
  const ctx = useContext(VoiceSessionContext);
  if (!ctx)
    throw new Error(
      'useVoiceSession은 VoiceSessionProvider 내부에서만 사용할 수 있습니다',
    );
  return ctx;
}

export function VoiceSessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const roomRef = useRef<Room | null>(null);
  const {
    audioEnabled,
    audioEnabledRef,
    toggleAudio: toggleRemoteAudio,
  } = useRemoteAudioToggle(roomRef);
  // 스피커를 끈 원격 참가자의 identity. 내 상태는 audioEnabledRef로 따로 본다
  const remoteDeafenedRef = useRef(new Set<string>());
  const audioTracksRef = useRef(new Set<RemoteTrack>());
  const micEnabledRef = useRef(true);
  const channelIdRef = useRef<number | null>(null);
  const generationRef = useRef(0);

  const [channelId, setChannelId] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [connectedAt, setConnectedAt] = useState<string | null>(null);
  const [status, setStatus] = useState<VoiceSessionStatus>('idle');
  const [participants, setParticipants] = useState<VoiceRoomParticipant[]>([]);
  const [cameras, setCameras] = useState<RoomCamera[]>([]);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [canUseCamera, setCanUseCamera] = useState(false);
  const [micEnabled, setMicEnabled] = useState(true);
  const [audioPlaybackBlocked, setAudioPlaybackBlocked] = useState(false);

  const clearAudio = useCallback(() => {
    audioTracksRef.current.forEach((track) => {
      track.detach().forEach((element) => element.remove());
    });
    audioTracksRef.current.clear();
  }, []);

  const reset = useCallback(() => {
    generationRef.current += 1;
    clearAudio();
    remoteDeafenedRef.current.clear();
    roomRef.current = null;
    channelIdRef.current = null;
    setChannelId(null);
    setSessionId(null);
    setConnectedAt(null);
    setStatus('idle');
    setParticipants([]);
    setCameras([]);
    setCameraEnabled(false);
    setCanUseCamera(false);
    setAudioPlaybackBlocked(false);
  }, [clearAudio]);

  const syncRoom = useCallback(
    (room: Room) => {
      const deafened = new Set(remoteDeafenedRef.current);
      if (!audioEnabledRef.current)
        deafened.add(room.localParticipant.identity);

      setParticipants(toRoomParticipants(room, deafened));
      setCameras(toRoomCameras(room));
      setCameraEnabled(room.localParticipant.isCameraEnabled);
    },
    [audioEnabledRef],
  );

  const [runExclusive] = useState(() => createExclusiveQueue());

  const notifyLeave = useCallback(
    async (leftChannelId: number) => {
      try {
        await postVoiceLeave(leftChannelId);
      } finally {
        await queryClient.invalidateQueries({
          queryKey: voiceQueries.participants(leftChannelId).queryKey,
        });
      }
    },
    [queryClient],
  );

  const disconnect = useCallback(async () => {
    const room = roomRef.current;
    const currentChannelId = channelIdRef.current;

    reset();

    if (room) await room.disconnect();
    if (currentChannelId === null) return;

    await notifyLeave(currentChannelId);
  }, [notifyLeave, reset]);

  const joinChannel = useCallback(
    async (nextChannelId: number) => {
      if (roomRef.current || channelIdRef.current !== null) await disconnect();

      channelIdRef.current = nextChannelId;
      setStatus('connecting');
      setChannelId(nextChannelId);

      const generation = generationRef.current;
      const isCurrent = () => generationRef.current === generation;

      let room: Room | null = null;
      let sessionStarted = false;

      // 입장과 나가기는 같은 대기열에서 순서대로 실행되므로, 입장 도중 세대가 바뀌는
      // 경우는 방 연결이 끊겨 Disconnected 핸들러가 정리하고 퇴장까지 알린 때뿐이다
      const ensureCurrent = () => {
        if (isCurrent()) return;

        sessionStarted = false;
        throw new Error('음성 채널 연결이 끊어졌습니다');
      };

      try {
        const session = await postVoiceJoin(nextChannelId);

        sessionStarted = true;

        room = new Room({ adaptiveStream: true, dynacast: true });
        const boundRoom = room;
        const sync = () => {
          if (isCurrent()) syncRoom(boundRoom);
        };

        room
          .on(RoomEvent.ParticipantConnected, (participant) => {
            applyRemoteVolume(boundRoom, audioEnabledRef.current);
            // 새로 온 참가자는 이전 알림을 받지 못했으므로 스피커를 껐으면 다시 알린다
            if (!audioEnabledRef.current)
              void publishDeafened(boundRoom, true, [participant.identity]);
            sync();
          })
          .on(RoomEvent.ParticipantDisconnected, (participant) => {
            remoteDeafenedRef.current.delete(participant.identity);
            sync();
          })
          .on(RoomEvent.DataReceived, (payload, participant, _kind, topic) => {
            if (topic !== VOICE_STATE_TOPIC || !participant || !isCurrent())
              return;

            const deafened = readDeafened(payload);
            if (deafened === null) return;

            if (deafened) remoteDeafenedRef.current.add(participant.identity);
            else remoteDeafenedRef.current.delete(participant.identity);
            sync();
          })
          .on(RoomEvent.ActiveSpeakersChanged, sync)
          .on(RoomEvent.TrackMuted, sync)
          .on(RoomEvent.TrackUnmuted, sync)
          .on(RoomEvent.LocalTrackPublished, sync)
          .on(RoomEvent.LocalTrackUnpublished, sync)
          .on(RoomEvent.TrackSubscribed, (track) => {
            if (!isCurrent()) return;

            // 마이크 외의 오디오(화면 공유 소리, SIP·봇 참가자)도 들리도록 종류만 확인한다
            if (
              track.kind === Track.Kind.Audio &&
              !audioTracksRef.current.has(track)
            ) {
              const element = track.attach();
              element.hidden = true;
              document.body.appendChild(element);
              audioTracksRef.current.add(track);
              applyRemoteVolume(boundRoom, audioEnabledRef.current);
            }
            sync();
          })
          .on(RoomEvent.TrackUnsubscribed, (track) => {
            if (audioTracksRef.current.delete(track))
              track.detach().forEach((element) => element.remove());
            sync();
          })
          // 팀 역할이 바뀌면 서버가 접속 중에도 카메라 송출 권한을 갱신한다
          .on(RoomEvent.ParticipantPermissionsChanged, (_, participant) => {
            if (!participant.isLocal || !isCurrent()) return;

            setCanUseCamera(canPublishCamera(boundRoom));
            sync();
          })
          .on(RoomEvent.AudioPlaybackStatusChanged, () => {
            if (isCurrent())
              setAudioPlaybackBlocked(!boundRoom.canPlaybackAudio);
          })
          .on(RoomEvent.Disconnected, () => {
            if (!isCurrent()) return;

            const leftChannelId = channelIdRef.current;

            reset();

            if (leftChannelId !== null)
              void notifyLeave(leftChannelId).catch(() => undefined);
          });

        await room.connect(session.livekit_url, session.token);
        ensureCurrent();
        roomRef.current = room;

        try {
          await room.localParticipant.setMicrophoneEnabled(
            micEnabledRef.current,
          );
        } catch {
          micEnabledRef.current = false;
          setMicEnabled(false);
        }

        // 입장 요청과 연결이 길어지면 클릭으로 얻은 재생 허용이 만료돼 startAudio가
        // 거부된다. 입장은 그대로 진행하고 오디오 켜기 버튼(resumeAudio)으로 복구한다
        if (!room.canPlaybackAudio)
          await room.startAudio().catch(() => undefined);
        ensureCurrent();
        setAudioPlaybackBlocked(!room.canPlaybackAudio);
        applyRemoteVolume(room, audioEnabledRef.current);
        // 들어오기 전에 스피커를 껐으면 먼저 와 있던 참가자에게 알린다
        if (!audioEnabledRef.current) void publishDeafened(room, true);

        setCanUseCamera(canPublishCamera(room));
        setSessionId(session.session_id);
        setStatus('connected');
        setConnectedAt(new Date().toISOString());
        sync();

        await queryClient.invalidateQueries({
          queryKey: voiceQueries.participants(nextChannelId).queryKey,
        });
      } catch (error) {
        reset();

        await room?.disconnect();

        if (sessionStarted)
          await notifyLeave(nextChannelId).catch(() => undefined);

        throw error;
      }
    },
    [audioEnabledRef, disconnect, notifyLeave, queryClient, reset, syncRoom],
  );

  const join = useCallback(
    (nextChannelId: number) => runExclusive(() => joinChannel(nextChannelId)),
    [joinChannel, runExclusive],
  );

  const leave = useCallback(
    () => runExclusive(disconnect),
    [disconnect, runExclusive],
  );

  const toggleMic = useCallback(async () => {
    const room = roomRef.current;
    // 다시 렌더되기 전에 연달아 눌러도 직전 클릭을 기준으로 바꾸도록 ref를 쓴다
    const next = !micEnabledRef.current;

    micEnabledRef.current = next;
    setMicEnabled(next);

    if (!room) return;

    try {
      await room.localParticipant.setMicrophoneEnabled(next);
      syncRoom(room);
    } catch (error) {
      micEnabledRef.current = !next;
      setMicEnabled(!next);
      throw error;
    }
  }, [syncRoom]);

  // 스피커 상태는 다른 참가자 화면에도 보이도록 방에 알린다
  const toggleAudio = useCallback(() => {
    toggleRemoteAudio();

    const room = roomRef.current;
    if (!room) return;

    void publishDeafened(room, !audioEnabledRef.current);
    syncRoom(room);
  }, [audioEnabledRef, syncRoom, toggleRemoteAudio]);

  const resumeAudio = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;

    await room.startAudio();
    setAudioPlaybackBlocked(!room.canPlaybackAudio);
  }, []);

  // 브라우저 권한 창을 기다리는 사이 나가기가 먼저 끝나면 새로 만든 카메라
  // 트랙을 정리하지 못하므로, 입장·나가기와 같은 대기열에서 순서대로 처리한다
  const toggleCamera = useCallback(
    () =>
      runExclusive(async () => {
        const room = roomRef.current;
        if (!room) return;

        await room.localParticipant.setCameraEnabled(
          !room.localParticipant.isCameraEnabled,
        );

        if (roomRef.current === room) syncRoom(room);
      }),
    [runExclusive, syncRoom],
  );

  const stopCamera = useCallback(
    () =>
      runExclusive(async () => {
        const room = roomRef.current;
        if (!room?.localParticipant.isCameraEnabled) return;

        await room.localParticipant.setCameraEnabled(false);

        if (roomRef.current === room) syncRoom(room);
      }),
    [runExclusive, syncRoom],
  );

  useEffect(() => {
    return () => {
      clearAudio();
      roomRef.current?.disconnect();
    };
  }, [clearAudio]);

  const value = useMemo(
    () => ({
      channelId,
      sessionId,
      connectedAt,
      status,
      participants,
      cameras,
      cameraEnabled,
      canUseCamera,
      micEnabled,
      audioEnabled,
      audioPlaybackBlocked,
      join,
      leave,
      toggleMic,
      toggleAudio,
      resumeAudio,
      toggleCamera,
      stopCamera,
    }),
    [
      audioEnabled,
      audioPlaybackBlocked,
      cameraEnabled,
      cameras,
      canUseCamera,
      channelId,
      join,
      leave,
      micEnabled,
      participants,
      resumeAudio,
      sessionId,
      connectedAt,
      status,
      stopCamera,
      toggleAudio,
      toggleCamera,
      toggleMic,
    ],
  );

  return (
    <VoiceSessionContext.Provider value={value}>
      {children}
    </VoiceSessionContext.Provider>
  );
}
