import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getAvailableDevices,
  getPlaybackState,
  pausePlayback,
  resumePlayback,
  startPlayback,
  transferPlayback,
} from '../services/spotifyApi';
import { getAccessToken } from '../services/tokenStorage';
import { Track } from '../types/spotify';

// Minimal typings for the Spotify Web Playback SDK
interface SpotifyPlayer {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  /** Unlocks the playback element in browsers with strict gesture policies (Safari, mobile). */
  activateElement?: () => Promise<void>;
  addListener: (event: string, callback: (data: any) => void) => boolean;
  /** Local call (no network): null when this device isn't playing. */
  getCurrentState: () => Promise<{ position: number; duration: number; paused: boolean } | null>;
}

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady: () => void;
    Spotify: {
      Player: new (options: {
        name: string;
        getOAuthToken: (cb: (token: string) => void) => void;
        volume: number;
      }) => SpotifyPlayer;
    };
  }
}

const SDK_URL = 'https://sdk.scdn.co/spotify-player.js';
const PLAYER_NAME = 'Hitster Game Player';
const VOLUME = 0.7;
const PREVIEW_DURATION_MS = 30_000;

// The progress bar advances on a local clock and is periodically re-anchored
// against the authoritative source (SDK state or GET /me/player)
const TICK_MS = 500;
const SYNC_INTERVAL_MS = 5000;
// Poll answers issued around a user command are stale — the optimistic local
// state wins inside this window
const COMMAND_GRACE_MS = 2000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Which playback path the current track is running on. */
type PlaybackMode = 'sdk' | 'remote' | 'preview';

/**
 * Plays the current track for premium accounts via a device cascade:
 *   1. the in-browser SDK player (Chrome/Firefox/Edge),
 *   2. any other Spotify Connect device (desktop app, phone) — the reliable
 *      path on Safari, where the SDK device often never registers,
 *   3. the 30-second preview as a last resort.
 * Non-premium accounts always get the preview.
 *
 * Exposes play (from the beginning), pause, resume (continue where paused),
 * restart (back to the beginning) and stop (pause + forget position).
 */
export const useSpotifyPlayer = (track: Track | null) => {
  const { user } = useAuth();
  const isPremium = user?.product === 'premium';

  const [playing, setPlaying] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [playerReady, setPlayerReady] = useState<boolean>(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  /** State mirror of modeRef so effects can react to mode changes. */
  const [mode, setMode] = useState<PlaybackMode | null>(null);
  /** Playback position for the progress bar; null until a track has started. */
  const [positionMs, setPositionMs] = useState<number | null>(null);

  const playerRef = useRef<SpotifyPlayer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Set when playback runs on another Spotify Connect device (Safari path)
  const remoteDeviceRef = useRef<string | null>(null);
  const modeRef = useRef<PlaybackMode | null>(null);
  // True once the SDK device turned out to be unregistered with the Web API
  // (typical on Safari) — skip the futile attempts on subsequent plays
  const sdkDeviceDeadRef = useRef<boolean>(false);
  // Anchor of the local playback clock: a known position at a known wall time
  const positionBaseRef = useRef<{ positionMs: number; at: number } | null>(null);
  const lastCommandAtRef = useRef<number>(0);
  // True once GET /me/player answered 403 (scope not granted) — local clock only
  const pollDeadRef = useRef<boolean>(false);

  /** Re-anchors the playback clock at a freshly learned position. */
  const rebase = useCallback((ms: number) => {
    positionBaseRef.current = { positionMs: ms, at: Date.now() };
    setPositionMs(ms);
  }, []);

  const usingPreview = !isPremium;

  // SDK lifecycle (premium accounts only)
  useEffect(() => {
    if (!isPremium) return;

    let disposed = false;

    const initPlayer = () => {
      if (disposed) return;

      const player = new window.Spotify.Player({
        name: PLAYER_NAME,
        // Read the token at call time so the SDK always gets a fresh one
        getOAuthToken: (cb) => cb(getAccessToken() ?? ''),
        volume: VOLUME,
      });

      const fail = (message: string) => {
        console.error('Spotify player error:', message);
        setPlayerReady(false);
      };

      player.addListener('ready', ({ device_id }) => {
        sdkDeviceDeadRef.current = false;
        setDeviceId(device_id);
        setPlayerReady(true);
      });
      player.addListener('not_ready', () => setPlayerReady(false));
      player.addListener('player_state_changed', (state) => {
        // Only mirror events while the SDK device owns playback — the pause
        // inside stop() echoes one AFTER stop cleared the clock, and applying
        // it would resurrect the old track's position
        if (state && modeRef.current === 'sdk') {
          setPlaying(!state.paused);
          rebase(state.position);
        }
      });
      player.addListener('initialization_error', ({ message }) => fail(message));
      player.addListener('authentication_error', ({ message }) => fail(message));
      player.addListener('account_error', ({ message }) => fail(message));
      player.addListener('playback_error', ({ message }) =>
        setPlaybackError(`Playback error: ${message}`)
      );

      player.connect().then((success) => {
        if (!success) fail('Failed to connect to Spotify player');
      });

      playerRef.current = player;
    };

    if (window.Spotify) {
      initPlayer();
    } else {
      window.onSpotifyWebPlaybackSDKReady = initPlayer;

      if (!document.querySelector(`script[src="${SDK_URL}"]`)) {
        const script = document.createElement('script');
        script.src = SDK_URL;
        script.async = true;
        document.body.appendChild(script);
      }
    }

    return () => {
      disposed = true;
      playerRef.current?.disconnect();
      playerRef.current = null;
      setPlayerReady(false);
      setDeviceId(null);
    };
  }, [isPremium, rebase]);

  // One preview <audio> element per track
  useEffect(() => {
    if (track?.preview_url) {
      const audio = new Audio(track.preview_url);
      audio.volume = VOLUME;
      audio.addEventListener('ended', () => {
        // Back to the initial state: the next play starts from the beginning
        audio.currentTime = 0;
        setPlaying(false);
        setHasStarted(false);
        positionBaseRef.current = null;
        setPositionMs(null);
      });
      audioRef.current = audio;
    }

    setPlaybackError(null);

    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
      modeRef.current = null;
      setMode(null);
      positionBaseRef.current = null;
      setPositionMs(null);
      pollDeadRef.current = false;
      setPlaying(false);
      setHasStarted(false);
    };
  }, [track]);

  const markStarted = (mode: PlaybackMode) => {
    modeRef.current = mode;
    setMode(mode);
    lastCommandAtRef.current = Date.now();
    rebase(0);
    setHasStarted(true);
    setPlaying(true);
    setPlaybackError(null);
  };

  const pause = useCallback(async () => {
    // Freeze the clock where the user hit pause
    const base = positionBaseRef.current;
    if (modeRef.current === 'preview' && audioRef.current) {
      rebase(audioRef.current.currentTime * 1000);
    } else if (base) {
      rebase(base.positionMs + (Date.now() - base.at));
    }
    lastCommandAtRef.current = Date.now();

    audioRef.current?.pause();

    try {
      await playerRef.current?.pause();
    } catch (error) {
      console.error('Failed to pause player:', error);
    }

    if (remoteDeviceRef.current) {
      try {
        await pausePlayback(remoteDeviceRef.current);
      } catch (error) {
        console.error('Failed to pause remote device:', error);
      }
    }

    setPlaying(false);
  }, [rebase]);

  /** Full stop for track changes: pause and forget the position. */
  const stop = useCallback(async () => {
    await pause();
    modeRef.current = null;
    setMode(null);
    remoteDeviceRef.current = null;
    positionBaseRef.current = null;
    setPositionMs(null);
    pollDeadRef.current = false;
    setHasStarted(false);
  }, [pause]);

  const playPreview = async (): Promise<boolean> => {
    if (!audioRef.current) return false;

    try {
      await audioRef.current.play();
      markStarted('preview');
      return true;
    } catch (error) {
      console.error('Preview playback error:', error);
      return false;
    }
  };

  const tryStartPlayback = async (targetDeviceId: string, trackUri: string): Promise<boolean> => {
    try {
      await startPlayback(targetDeviceId, trackUri);
      return true;
    } catch (error: any) {
      const status = error?.response?.status;
      const spotifyMessage = error?.response?.data?.error?.message;

      // 404 = this device is unknown to Spotify; the caller tries the next one
      if (status === 404) return false;

      if (status === 403) {
        setPlaybackError(
          `Playback not permitted${spotifyMessage ? ` (${spotifyMessage})` : ''}. ` +
            'Try logging out and back in to grant the playback permission.'
        );
      } else {
        setPlaybackError(`Playback failed: ${spotifyMessage ?? 'Unknown error'}`);
      }

      throw error;
    }
  };

  const playFull = async () => {
    if (!track) return;

    try {
      // 1. In-browser SDK player, with one transfer+retry for registration lag
      if (playerReady && deviceId && !sdkDeviceDeadRef.current) {
        if (await tryStartPlayback(deviceId, track.uri)) {
          remoteDeviceRef.current = null;
          markStarted('sdk');
          return;
        }

        try {
          await transferPlayback(deviceId);
          await wait(1000);

          if (await tryStartPlayback(deviceId, track.uri)) {
            remoteDeviceRef.current = null;
            markStarted('sdk');
            return;
          }
        } catch {
          // Transfer failed for the same reason — continue with the fallback
        }

        // The device never registered with the Web API (typical on Safari).
        // Remember that and go straight to Spotify Connect from now on.
        sdkDeviceDeadRef.current = true;
      }

      // 2. Any other Spotify Connect device (desktop app, phone, speaker).
      // A failed device query must not end the cascade silently — treat it
      // as "no devices" so the visible message below is shown.
      let devices: Awaited<ReturnType<typeof getAvailableDevices>> = [];

      try {
        devices = await getAvailableDevices();
      } catch (error) {
        console.error('Failed to query Spotify devices:', error);
      }

      const fallback =
        devices.find((device) => device.is_active && device.id && device.id !== deviceId) ??
        devices.find((device) => device.id && device.id !== deviceId);

      if (fallback?.id && (await tryStartPlayback(fallback.id, track.uri))) {
        remoteDeviceRef.current = fallback.id;
        markStarted('remote');
        return;
      }

      // 3. Last resort: the 30-second preview
      if (await playPreview()) return;

      setPlaybackError(
        'No playback device available. Open Spotify on this computer or your phone, then press play again.'
      );
    } catch (error) {
      // Only tryStartPlayback throws to here, after setting a visible message
      console.error('Playback failed:', error);
    }
  };

  /** Starts the track from the beginning. */
  const play = async () => {
    if (usingPreview) {
      if (!(await playPreview())) {
        setPlaybackError('No preview available for this track');
      }
      return;
    }

    // Safari and mobile browsers require unlocking the playback element
    // synchronously within a user gesture
    playerRef.current?.activateElement?.().catch(() => {});

    await playFull();
  };

  /** Continues where the track was paused. */
  const resume = async () => {
    lastCommandAtRef.current = Date.now();

    try {
      switch (modeRef.current) {
        case 'preview':
          await audioRef.current?.play();
          break;
        case 'sdk':
          await playerRef.current?.resume();
          break;
        case 'remote':
          if (remoteDeviceRef.current) await resumePlayback(remoteDeviceRef.current);
          break;
        default:
          return play();
      }

      // The clock continues from the frozen position, anchored at now
      if (positionBaseRef.current) rebase(positionBaseRef.current.positionMs);
      setPlaying(true);
      setPlaybackError(null);
    } catch (error) {
      console.error('Failed to resume playback:', error);
      setPlaybackError('Failed to continue playback');
    }
  };

  /** Restarts the current track from the beginning on the same device. */
  const restart = async () => {
    lastCommandAtRef.current = Date.now();

    try {
      switch (modeRef.current) {
        case 'preview':
          if (audioRef.current) {
            audioRef.current.currentTime = 0;
            await audioRef.current.play();
          }
          break;
        case 'sdk':
          if (deviceId && track) await startPlayback(deviceId, track.uri);
          break;
        case 'remote':
          if (remoteDeviceRef.current && track) await startPlayback(remoteDeviceRef.current, track.uri);
          break;
        default:
          return play();
      }

      rebase(0);
      setPlaying(true);
      setPlaybackError(null);
    } catch (error) {
      console.error('Failed to restart playback:', error);
      setPlaybackError('Failed to restart playback');
    }
  };

  // Local playback clock: while playing, extrapolate from the last anchor
  // (fixed anchor, no cumulative drift); previews read their audio element
  useEffect(() => {
    if (!playing || !mode) return;

    const tick = () => {
      if (mode === 'preview') {
        if (audioRef.current) rebase(audioRef.current.currentTime * 1000);
        return;
      }

      const base = positionBaseRef.current;
      if (base) setPositionMs(base.positionMs + (Date.now() - base.at));
    };

    tick();
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, [playing, mode, rebase]);

  // Periodic re-anchoring against the authoritative source. SDK: a local
  // getCurrentState call. Remote device: GET /me/player — this also notices
  // pause/seek done on the other device (phone, desktop app).
  useEffect(() => {
    if (!hasStarted || !track || mode === null || mode === 'preview') return;

    const sync = async () => {
      if (mode === 'sdk') {
        const state = await playerRef.current?.getCurrentState();
        if (state) rebase(state.position);
        return;
      }

      if (pollDeadRef.current) return;

      try {
        const state = await getPlaybackState();

        if (!state || Date.now() - lastCommandAtRef.current < COMMAND_GRACE_MS) return;
        // Relinked tracks may report a different id — keep the local clock then
        if (state.itemId !== track.id) return;

        rebase(state.progressMs);
        setPlaying(state.isPlaying);
      } catch (error: any) {
        if (error?.response?.status === 403) {
          // Scope not granted — the local clock keeps working, stop asking
          pollDeadRef.current = true;
        } else {
          console.error('Playback state poll failed:', error);
        }
      }
    };

    const id = setInterval(sync, SYNC_INTERVAL_MS);
    return () => clearInterval(id);
  }, [mode, hasStarted, track, rebase]);

  const paused = hasStarted && !playing;
  const canPlay = usingPreview ? Boolean(track?.preview_url) : true;

  // Previews play a ~30s excerpt — its real length lives on the audio element
  const audio = audioRef.current;
  const durationMs =
    mode === 'preview'
      ? audio && Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration * 1000
        : PREVIEW_DURATION_MS
      : track?.duration_ms ?? null;

  const clampedPositionMs =
    positionMs !== null && durationMs !== null ? Math.min(positionMs, durationMs) : positionMs;

  return {
    playing,
    paused,
    canPlay,
    usingPreview,
    playbackError,
    // hasStarted gate: whatever stray async lands after stop(), the bar stays
    // reset until the next track actually starts
    positionMs: hasStarted ? clampedPositionMs : null,
    durationMs,
    play,
    pause,
    resume,
    restart,
    stop,
  };
};
