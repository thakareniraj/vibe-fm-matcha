import { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipForward, CloudRain, Disc, Waves, Link2 } from 'lucide-react';
import { ambientAudio } from '../lib/ambientAudio';
import { SpotifyTrackSummary } from '../lib/spotify';

export interface YouTubePreset {
  id: string;
  title: string;
  subtitle: string;
  isPlaylist?: boolean;
}

export const YOUTUBE_PRESETS: YouTubePreset[] = [
  { id: 'jfKfPfyJRdk', title: 'Lofi Hip Hop Radio — Beats to Relax/Study', subtitle: 'YouTube Default Stream' },
  { id: '4xDzrJKXOOY', title: 'Synthwave Radio — Chill / Retro Beats', subtitle: 'YouTube Synth Stream' },
  { id: 'DWcJFNfaw9c', title: 'Warm Night Ambient — Cozy Study Mix', subtitle: 'YouTube Ambient Stream' },
];

interface Props {
  spotifyToken: string | null;
  spotifyTrack: SpotifyTrackSummary | null;
  spotifyEmbedUrl: string | null;
  onClearSpotifyEmbed: () => void;
  onOpenConnectModal: (initialTab: 'youtube' | 'spotify') => void;
  onLoadSpotifyUrl: (url: string) => boolean;
  ytConnected: boolean;
  selectedVideo: YouTubePreset | null;
  onClearSelectedVideo: () => void;
  rainOn: boolean;
  onToggleRain: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          height: string;
          width: string;
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: () => void;
            onStateChange?: (e: { data: number }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => {
        playVideo: () => void;
        pauseVideo: () => void;
        loadVideoById: (id: string) => void;
        loadPlaylist: (opts: { listType: 'playlist'; list: string; index?: number; startSeconds?: number }) => void;
        destroy: () => void;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function parseYouTubeInput(input: string): { type: 'video' | 'playlist'; id: string } | null {
  const trimmed = input.trim();
  const listMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (listMatch) return { type: 'playlist', id: listMatch[1] };
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return { type: 'video', id: trimmed };
  const vidMatch = trimmed.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
  if (vidMatch) return { type: 'video', id: vidMatch[1] };
  return null;
}

export function parseSpotifyEmbedUrl(input: string): string | null {
  const match = input.trim().match(/open\.spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/);
  if (!match) return null;
  return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`;
}

export function MusicPlayerDock({
  spotifyToken,
  spotifyTrack,
  spotifyEmbedUrl,
  onClearSpotifyEmbed,
  onOpenConnectModal,
  onLoadSpotifyUrl,
  ytConnected,
  selectedVideo,
  onClearSelectedVideo,
  rainOn,
  onToggleRain,
}: Props) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [customUrl, setCustomUrl] = useState('');
  const [ytPlaying, setYtPlaying] = useState(false);
  const [ytReady, setYtReady] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);
  const [vinylOn, setVinylOn] = useState(false);
  const [subOn, setSubOn] = useState(false);

  const playerRef = useRef<InstanceType<NonNullable<Window['YT']>['Player']> | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pendingPlayRef = useRef(false);
  const pendingVideoIdRef = useRef<string | null>(null);

  const currentPreset = selectedVideo || YOUTUBE_PRESETS[presetIdx];

  useEffect(() => {
    const initPlayer = () => {
      if (!mountRef.current || !window.YT?.Player || playerRef.current) return;
      playerRef.current = new window.YT.Player(mountRef.current, {
        height: '112',
        width: '186',
        videoId: YOUTUBE_PRESETS[0].id,
        playerVars: {
          autoplay: 0,
          controls: 1,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
          rel: 0,
        },
        events: {
          onReady: () => {
            setYtReady(true);
            setYtError(null);
            if (pendingVideoIdRef.current) {
              const vid = pendingVideoIdRef.current;
              pendingVideoIdRef.current = null;
              pendingPlayRef.current = false;
              playerRef.current?.loadVideoById(vid);
              setYtPlaying(true);
            } else if (pendingPlayRef.current) {
              pendingPlayRef.current = false;
              playerRef.current?.playVideo();
            }
          },
          onStateChange: (e) => {
            setYtPlaying(e.data === 1);
            if (e.data === 1) setYtError(null);
          },
          onError: () => {
            setYtError('Stream unavailable — try Next Stream or paste any link');
            setYtPlaying(false);
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existing) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
      window.onYouTubeIframeAPIReady = initPlayer;
    }

    return () => {
      playerRef.current?.destroy();
      playerRef.current = null;
      setYtReady(false);
    };
  }, []);

  useEffect(() => {
    if (!selectedVideo || !playerRef.current || !ytReady) return;
    setYtError(null);
    if (selectedVideo.isPlaylist) {
      playerRef.current.loadPlaylist({ listType: 'playlist', list: selectedVideo.id });
    } else {
      playerRef.current.loadVideoById(selectedVideo.id);
    }
    setYtPlaying(true);
  }, [selectedVideo, ytReady]);

  const togglePlay = () => {
    if (spotifyEmbedUrl) onClearSpotifyEmbed();
    if (!playerRef.current || !ytReady) {
      pendingPlayRef.current = true;
      return;
    }
    if (ytPlaying) {
      playerRef.current.pauseVideo();
      setYtPlaying(false);
    } else {
      playerRef.current.playVideo();
      setYtPlaying(true);
    }
  };

  const nextPreset = () => {
    if (spotifyEmbedUrl) onClearSpotifyEmbed();
    if (selectedVideo) onClearSelectedVideo();
    const next = (presetIdx + 1) % YOUTUBE_PRESETS.length;
    setPresetIdx(next);
    setYtError(null);
    const nextId = YOUTUBE_PRESETS[next].id;
    if (playerRef.current && ytReady) {
      playerRef.current.loadVideoById(nextId);
      setYtPlaying(true);
    } else {
      pendingVideoIdRef.current = nextId;
    }
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;

    // 1) Check if it's a Spotify link (zero-login embed!)
    if (onLoadSpotifyUrl(customUrl)) {
      playerRef.current?.pauseVideo();
      setYtPlaying(false);
      setYtError(null);
      setCustomUrl('');
      return;
    }

    // 2) Otherwise check if it's a YouTube Playlist or Video link (zero-login!)
    const ytParsed = parseYouTubeInput(customUrl);
    if (!ytParsed) {
      setYtError('Paste a YouTube video/playlist link or a Spotify link');
      return;
    }
    onClearSpotifyEmbed();
    setYtError(null);
    if (playerRef.current && ytReady) {
      if (ytParsed.type === 'playlist') {
        playerRef.current.loadPlaylist({ listType: 'playlist', list: ytParsed.id });
      } else {
        playerRef.current.loadVideoById(ytParsed.id);
      }
      setYtPlaying(true);
      setCustomUrl('');
    }
  };

  const isSpotifyConnected = Boolean(spotifyToken && spotifyTrack);

  return (
    <footer className="glass-card player-dock">
      <div className="album-art" style={spotifyEmbedUrl ? { width: 280, height: 152 } : undefined}>
        {spotifyEmbedUrl && (
          <iframe
            src={spotifyEmbedUrl}
            width="280"
            height="152"
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            title="Spotify Player"
          />
        )}
        <div style={{ display: spotifyEmbedUrl ? 'none' : 'block', width: '100%', height: '100%' }}>
          <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
        </div>
      </div>

      <div className="player-body">
        <div className="player-kicker">
          {spotifyEmbedUrl
            ? 'NOW PLAYING · SPOTIFY EMBED (ZERO-LOGIN)'
            : isSpotifyConnected
              ? 'NOW PLAYING · SPOTIFY CONNECTED'
              : ytError
                ? `PLAYER NOTICE · ${ytError}`
                : `NOW PLAYING · ${currentPreset.subtitle}${ytReady ? '' : ' (LOADING...)'}`}
        </div>
        <div className="player-title">
          {spotifyEmbedUrl
            ? 'Your Pasted Spotify Playlist / Track'
            : isSpotifyConnected
              ? `${spotifyTrack!.name} — ${spotifyTrack!.artist}`
              : currentPreset.title}
        </div>

        <div className="player-controls">
          <button className="btn-primary" onClick={togglePlay}>
            {ytPlaying ? <Pause size={15} /> : <Play size={15} />}
            {ytPlaying ? 'Pause' : ytReady ? 'Play YouTube' : 'Loading...'}
          </button>

          <button className="btn-glass" onClick={nextPreset}>
            <SkipForward size={15} />
            Next Stream
          </button>

          <button className={`btn-glass ${rainOn ? 'active' : ''}`} onClick={onToggleRain}>
            <CloudRain size={15} />
            Rain
          </button>

          <button
            className={`btn-glass ${vinylOn ? 'active' : ''}`}
            onClick={() => setVinylOn(ambientAudio.toggle('vinyl'))}
          >
            <Disc size={15} />
            Vinyl
          </button>

          <button
            className={`btn-glass ${subOn ? 'active' : ''}`}
            onClick={() => setSubOn(ambientAudio.toggle('sub'))}
          >
            <Waves size={15} />
            Warm Sub
          </button>

          <button className={`btn-glass ${ytConnected ? 'active' : ''}`} onClick={() => onOpenConnectModal('youtube')}>
            <Link2 size={14} />
            YouTube
          </button>

          <button className={`btn-glass ${spotifyToken || spotifyEmbedUrl ? 'active' : ''}`} onClick={() => onOpenConnectModal('spotify')}>
            <Link2 size={14} />
            Spotify
          </button>

          <form onSubmit={handlePasteSubmit} style={{ display: 'flex', gap: 6 }}>
            <input
              className="input-glass"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="Paste any YouTube or Spotify link..."
            />
          </form>

          <div className="eq-wave" aria-hidden="true">
            {[0.1, 0.35, 0.2, 0.45, 0.15, 0.3, 0.05].map((delay, i) => (
              <div
                key={i}
                className={`eq-bar ${ytPlaying || spotifyTrack?.isPlaying ? '' : 'paused'}`}
                style={{ animationDelay: `${delay}s` }}
              />
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
