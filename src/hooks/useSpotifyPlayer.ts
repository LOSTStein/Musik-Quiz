import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getAvailableDevices,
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

  const playerRef = useRef<SpotifyPlayer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Set when playback runs on another Spotify Connect device (Safari path)
  const remoteDeviceRef = useRef<string | null>(null);
  const modeRef = useRef<PlaybackMode | null>(null);
  // True once the SDK device turned out to be unregistered with the Web API
  // (typical on Safari) — skip the futile attempts on subsequent plays
  const sdkDeviceDeadRef = useRef<boolean>(false);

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
        if (state) setPlaying(!state.paused);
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
  }, [isPremium]);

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
      });
      audioRef.current = audio;
    }

    setPlaybackError(null);

    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
      modeRef.current = null;
      setPlaying(false);
      setHasStarted(false);
    };
  }, [track]);

  const markStarted = (mode: PlaybackMode) => {
    modeRef.current = mode;
    setHasStarted(true);
    setPlaying(true);
    setPlaybackError(null);
  };

  const pause = useCallback(async () => {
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
  }, []);

  /** Full stop for track changes: pause and forget the position. */
  const stop = useCallback(async () => {
    await pause();
    modeRef.current = null;
    remoteDeviceRef.current = null;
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

      setPlaying(true);
      setPlaybackError(null);
    } catch (error) {
      console.error('Failed to resume playback:', error);
      setPlaybackError('Failed to continue playback');
    }
  };

  /** Restarts the current track from the beginning on the same device. */
  const restart = async () => {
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

      setPlaying(true);
      setPlaybackError(null);
    } catch (error) {
      console.error('Failed to restart playback:', error);
      setPlaybackError('Failed to restart playback');
    }
  };

  const paused = hasStarted && !playing;
  const canPlay = usingPreview ? Boolean(track?.preview_url) : true;

  return { playing, paused, canPlay, usingPreview, playbackError, play, pause, resume, restart, stop };
};
