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
  // First entry is the default: a regular (non-live) upload, which embeds far more reliably than live streams
  { id: 'lTRiuFIWV54', title: '1 A.M Study Session — Lofi Hip Hop Mix', subtitle: 'YouTube Default Mix' },
  { id: '5qap5aO4i9A', title: 'Lofi Hip Hop Radio — Beats to Relax/Study', subtitle: 'YouTube Live Stream' },
  { id: 'jfKfPfyJRdk', title: 'Lofi Hip Hop Radio — Beats to Sleep/Chill', subtitle: 'YouTube Live Stream' },
  { id: '4xDzrJKXOOY', title: 'Synthwave Radio — Chill / Retro Beats', subtitle: 'YouTube Synth Stream' },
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
        loadVideoById: (opts: { videoId: string; suggestedQuality?: string }) => void;
        loadPlaylist: (opts: { listType: 'playlist'; list: string; index?: number; startSeconds?: number; suggestedQuality?: string }) => void;
        nextVideo: () => void;
        destroy: () => void;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function parseYouTubeInput(input: string): { type: 'video' | 'playlist'; id: string } | null {
  const trimmed = input.trim();
    const listMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  const vidMatch = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/);
  // Mix lists (RD...) often fail to load as playlists, so play the video instead
  if (listMatch && !(vidMatch && listMatch[1].startsWith('RD'))) return { type: 'playlist', id: listMatch[1] };
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return { type: 'video', id: trimmed };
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
  const [pastedItem, setPastedItem] = useState<YouTubePreset | null>(null);
  const [ytPlaying, setYtPlaying] = useState(false);
  const [ytReady, setYtReady] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);
  const [vinylOn, setVinylOn] = useState(false);
  const [subOn, setSubOn] = useState(false);

  const playerRef = useRef<InstanceType<NonNullable<Window['YT']>['Player']> | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pendingPlayRef = useRef(false);
  const pendingItemRef = useRef<YouTubePreset | null>(null);
  const autoSkipsRef = useRef(0);
  const onPresetRef = useRef<(() => void) | null>(null);

  const selectedVideoRef = useRef(selectedVideo);
  selectedVideoRef.current = selectedVideo;
  const pastedRef = useRef(pastedItem);
  pastedRef.current = pastedItem;
  const currentPreset = pastedItem || selectedVideo || YOUTUBE_PRESETS[presetIdx];

  // Small frame -> ask for 360p instead of letting YouTube pick 720p (a hint; YouTube may ignore it)
  const startItem = (player: NonNullable<typeof playerRef.current>, item: YouTubePreset) => {
    if (item.isPlaylist) player.loadPlaylist({ listType: 'playlist', list: item.id, suggestedQuality: 'medium' });
    else player.loadVideoById({ videoId: item.id, suggestedQuality: 'medium' });
  };

  const loadItem = (item: YouTubePreset) => {
    const player = playerRef.current;
    if (!player || !ytReady) {
      pendingItemRef.current = item;
      return;
    }
    startItem(player, item);
  };

  useEffect(() => {
    let cancelled = false;
    // The YT API replaces the element it is given with an iframe and removes it on destroy().
    // Give it a throwaway child so React's own mount node survives StrictMode remounts.
    const host = document.createElement('div');
    host.style.cssText = 'width:100%;height:100%';
    mountRef.current?.appendChild(host);

    const initPlayer = () => {
      if (cancelled || !window.YT?.Player || playerRef.current) return;
      playerRef.current = new window.YT.Player(host, {
        height: '100%',
        width: '100%',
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
            if (cancelled) return;
            setYtReady(true);
            setYtError(null);
            const player = playerRef.current;
            const pending = pendingItemRef.current;
            if (pending && player) {
              pendingItemRef.current = null;
              pendingPlayRef.current = false;
              startItem(player, pending);
            } else if (pendingPlayRef.current) {
              pendingPlayRef.current = false;
              player?.playVideo();
            }
          },
          onStateChange: (e) => {
            if (cancelled) return;
            // 1 = playing, 3 = buffering; everything else (paused, ended, cued, unstarted) shows "Play"
            setYtPlaying(e.data === 1 || e.data === 3);
            if (e.data === 1) {
              setYtError(null);
              autoSkipsRef.current = 0;
            }
          },
          onError: () => {
            if (cancelled) return;
            setYtPlaying(false);
            // A broken preset shouldn't strand the user: hop to the next one automatically
            if (autoSkipsRef.current < YOUTUBE_PRESETS.length - 1 && onPresetRef.current) {
              autoSkipsRef.current += 1;
              onPresetRef.current();
              return;
            }
            setYtError('Video unavailable — try Next Stream or paste another link');
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        initPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.onerror = () => setYtError('Could not load YouTube. Check your connection or ad blocker, then reload');
        document.body.appendChild(tag);
      }
    }

    return () => {
      cancelled = true;
      playerRef.current?.destroy();
      playerRef.current = null;
      host.remove();
      setYtReady(false);
      setYtPlaying(false);
    };
  }, []);

  // Always point at the latest closure (it reads the current presetIdx / ytReady)
  useEffect(() => {
    onPresetRef.current = autoSkipPreset;
  });

  useEffect(() => {
    if (!spotifyEmbedUrl) return;
    pendingPlayRef.current = false;
    pendingItemRef.current = null;
    if (ytReady) playerRef.current?.pauseVideo();
  }, [spotifyEmbedUrl, ytReady]);

  // A video chosen from the connect modal (library or pasted link) wins over presets
  useEffect(() => {
    if (!selectedVideo) return;
    autoSkipsRef.current = 0;
    setPastedItem(null);
    setYtError(null);
    loadItem(selectedVideo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVideo, ytReady]);

  const togglePlay = () => {
    if (spotifyEmbedUrl) onClearSpotifyEmbed();
    const player = playerRef.current;
    if (!player || !ytReady) {
      pendingPlayRef.current = true;
      return;
    }
    if (ytPlaying) player.pauseVideo();
    else player.playVideo();
  };

  // Keyboard shortcuts: Space = play/pause, M = mute ambient audio.
  // No dependency array, so the listener always sees the latest player state.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target instanceof HTMLElement ? e.target : null;
      // Don't trigger while the user is typing
      if (target?.isContentEditable || target?.closest('input, textarea, select')) return;

      if (e.code === 'Space') {
        // Leave Space alone on buttons and links, and while the Spotify embed is open
        if (target?.closest('button, a') || spotifyEmbedUrl) return;
        e.preventDefault(); // stop the page from scrolling
        if (!e.repeat) togglePlay();
      } else if (e.key.toLowerCase() === 'm' && !e.repeat) {
        ambientAudio.toggleMute();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const autoSkipPreset = () => {
    if (selectedVideoRef.current || pastedRef.current) {
      setYtError('Video unavailable — try Next Stream or paste another link');
      return;
    }
    nextPreset();
  };

  const nextPreset = () => {
    if (spotifyEmbedUrl) onClearSpotifyEmbed();
    if (selectedVideo) onClearSelectedVideo();
    setPastedItem(null);
    const next = (presetIdx + 1) % YOUTUBE_PRESETS.length;
    setPresetIdx(next);
    setYtError(null);
    loadItem(YOUTUBE_PRESETS[next]);
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;

    // 1) Spotify link (zero-login embed)
    if (onLoadSpotifyUrl(customUrl)) {
      playerRef.current?.pauseVideo();
      setYtError(null);
      setCustomUrl('');
      return;
    }

    // 2) YouTube playlist or video link (zero-login)
    const ytParsed = parseYouTubeInput(customUrl);
    if (!ytParsed) {
      setYtError('Paste a YouTube video/playlist link or a Spotify link');
      return;
    }
    onClearSpotifyEmbed();
    if (selectedVideo) onClearSelectedVideo();
    setYtError(null);
    const item: YouTubePreset = {
      id: ytParsed.id,
      title: ytParsed.type === 'playlist' ? 'Your YouTube Playlist' : 'Your YouTube Track',
      subtitle: 'YouTube Link',
      isPlaylist: ytParsed.type === 'playlist',
    };
    autoSkipsRef.current = 0;
    setPastedItem(item);
    loadItem(item);
    setCustomUrl('');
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
          {ytError
            ? `PLAYER NOTICE · ${ytError}`
            : spotifyEmbedUrl
              ? 'NOW PLAYING · SPOTIFY EMBED (ZERO-LOGIN)'
              : isSpotifyConnected
                ? 'NOW PLAYING · SPOTIFY CONNECTED'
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
          <button className="btn-primary" onClick={togglePlay} aria-label={ytPlaying ? 'Pause' : 'Play'}>
            {ytPlaying ? <Pause size={15} /> : <Play size={15} />}
            {ytPlaying ? 'Pause' : ytReady ? 'Play YouTube' : 'Loading...'}
          </button>

          <button className="btn-glass" onClick={nextPreset} aria-label="Next stream">
            <SkipForward size={15} />
            Next Stream
          </button>

          <button className={`btn-glass ${rainOn ? 'active' : ''}`} onClick={onToggleRain} aria-label="Toggle rain sound" aria-pressed={rainOn}>
            <CloudRain size={15} />
            Rain
          </button>

          <button
            className={`btn-glass ${vinylOn ? 'active' : ''}`}
            onClick={() => setVinylOn(ambientAudio.toggle('vinyl'))}
            aria-label="Toggle vinyl sound"
            aria-pressed={vinylOn}
          >
            <Disc size={15} />
            Vinyl
          </button>

          <button
            className={`btn-glass ${subOn ? 'active' : ''}`}
            onClick={() => setSubOn(ambientAudio.toggle('sub'))}
            aria-label="Toggle warm sub sound"
            aria-pressed={subOn}
          >
            <Waves size={15} />
            Warm Sub
          </button>

          <button className={`btn-glass ${ytConnected ? 'active' : ''}`} onClick={() => onOpenConnectModal('youtube')} aria-label="Connect YouTube">
            <Link2 size={14} />
            YouTube
          </button>

          <button className={`btn-glass ${spotifyToken || spotifyEmbedUrl ? 'active' : ''}`} onClick={() => onOpenConnectModal('spotify')} aria-label="Connect Spotify">
            <Link2 size={14} />
            Spotify
          </button>

          <form onSubmit={handlePasteSubmit} style={{ display: 'flex', gap: 6 }}>
            <input
              aria-label="Paste a YouTube or Spotify link"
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
