import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAvailableDevices, startPlayback, transferPlayback } from '../services/spotifyApi';
import { getAccessToken } from '../services/tokenStorage';
import { Track } from '../types/spotify';

// Minimal typings for the Spotify Web Playback SDK
interface SpotifyPlayer {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  pause: () => Promise<void>;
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

/**
 * Diagnoses a persistent 404 from the play endpoint by checking whether the
 * SDK device ever registered with Spotify's Web API.
 */
const describeDeviceProblem = async (deviceId: string): Promise<string> => {
  try {
    const devices = await getAvailableDevices();
    console.error(`Game player device ${deviceId} rejected. Spotify device list:`, devices);

    if (!devices.some((device) => device.id === deviceId)) {
      return devices.length === 0
        ? 'Spotify reports no available playback devices. This browser may not support the ' +
            'Spotify playback SDK — please try Chrome or Firefox.'
        : 'The game player did not register with Spotify. Refresh the page, or try Chrome or Firefox.';
    }

    return 'Spotify did not find the game player. Refresh the page and try again.';
  } catch {
    return 'Spotify did not find the game player. Refresh the page and try again.';
  }
};

/**
 * Plays the current track: full songs via the Web Playback SDK for premium
 * accounts, 30-second previews otherwise (or when the SDK fails).
 */
export const useSpotifyPlayer = (track: Track | null) => {
  const { user } = useAuth();
  const isPremium = user?.product === 'premium';

  const [playing, setPlaying] = useState<boolean>(false);
  const [playerReady, setPlayerReady] = useState<boolean>(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [sdkFailed, setSdkFailed] = useState<boolean>(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const playerRef = useRef<SpotifyPlayer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const usingPreview = !isPremium || sdkFailed || !playerReady;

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
        setSdkFailed(true);
      };

      player.addListener('ready', ({ device_id }) => {
        setDeviceId(device_id);
        setPlayerReady(true);
        setPlaybackError(null);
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
      audio.addEventListener('ended', () => setPlaying(false));
      audioRef.current = audio;
    }

    setPlaybackError(null);

    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlaying(false);
    };
  }, [track]);

  const stop = useCallback(async () => {
    audioRef.current?.pause();

    try {
      await playerRef.current?.pause();
    } catch (error) {
      console.error('Failed to pause player:', error);
    }

    setPlaying(false);
  }, []);

  const playFull = async () => {
    if (!deviceId || !track) return;

    // A freshly connected SDK device can take a few seconds to register with
    // the Web API, in which case the play call 404s ("Device not found").
    // Transfer playback to our device and retry before giving up.
    const MAX_ATTEMPTS = 3;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        await startPlayback(deviceId, track.uri);
        setPlaying(true);
        setPlaybackError(null);
        return;
      } catch (error: any) {
        const status = error?.response?.status;
        const spotifyMessage = error?.response?.data?.error?.message;

        if (status === 404 && attempt < MAX_ATTEMPTS) {
          try {
            await transferPlayback(deviceId);
          } catch {
            // The retried play call below reports the real problem
          }
          await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
          continue;
        }

        if (status === 404) {
          setPlaybackError(await describeDeviceProblem(deviceId));
        } else if (status === 403) {
          setPlaybackError(
            `Playback not permitted${spotifyMessage ? ` (${spotifyMessage})` : ''}. ` +
              'Try logging out and back in to grant the playback permission.'
          );
        } else {
          setPlaybackError(`Playback failed: ${spotifyMessage ?? 'Unknown error'}`);
        }

        return;
      }
    }
  };

  const playPreview = async () => {
    if (!audioRef.current) {
      setPlaybackError('No preview available for this track');
      return;
    }

    try {
      await audioRef.current.play();
      setPlaying(true);
      setPlaybackError(null);
    } catch (error) {
      console.error('Preview playback error:', error);
      setPlaybackError('Failed to play preview');
    }
  };

  const togglePlay = async () => {
    if (playing) {
      await stop();
    } else if (usingPreview) {
      await playPreview();
    } else {
      await playFull();
    }
  };

  const canPlay = usingPreview ? Boolean(track?.preview_url) : true;

  return { playing, canPlay, usingPreview, playbackError, togglePlay, stop };
};
