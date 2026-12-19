// Spotify OAuth PKCE + QR Relay + Web Playback SDK helper

const TOKEN_KEY = 'vibe_fm_spotify_token';
const VERIFIER_KEY = 'vibe_fm_spotify_verifier';
const CLIENT_ID_KEY = 'vibe_fm_spotify_client_id';
const QR_SESSION_KEY = 'vibe_fm_spotify_qr_session';

function randomString(len: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const arr = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(arr, (x) => chars[x % chars.length]).join('');
}

async function sha256Base64Url(plain: string): Promise<string> {
  const data = new TextEncoder().encode(plain);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function getStoredSpotifyClientId(): string {
  return localStorage.getItem(CLIENT_ID_KEY) || import.meta.env.VITE_SPOTIFY_CLIENT_ID || '';
}

export function saveSpotifyClientId(id: string) {
  localStorage.setItem(CLIENT_ID_KEY, id.trim());
}

export function getSpotifyToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveSpotifyToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function disconnectSpotify() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function startSpotifyAuth(clientId: string, qrSessionId?: string) {
  saveSpotifyClientId(clientId);
  if (qrSessionId) {
    localStorage.setItem(QR_SESSION_KEY, qrSessionId);
  } else {
    localStorage.removeItem(QR_SESSION_KEY);
  }
  const verifier = randomString(64);
  localStorage.setItem(VERIFIER_KEY, verifier);
  const challenge = await sha256Base64Url(verifier);
  const redirectUri = window.location.origin + window.location.pathname;
  const params = new URLSearchParams({
    client_id: clientId.trim(),
    response_type: 'code',
    redirect_uri: redirectUri,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    scope: 'user-read-private user-read-email user-read-playback-state user-modify-playback-state playlist-read-private streaming',
  });
  window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export async function handleSpotifyCallback(): Promise<{ token: string | null; completedViaQr: boolean }> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const verifier = localStorage.getItem(VERIFIER_KEY);
  const clientId = getStoredSpotifyClientId();
  const qrSessionId = localStorage.getItem(QR_SESSION_KEY);

  if (!code || !verifier || !clientId) {
    return { token: getSpotifyToken(), completedViaQr: false };
  }

  const redirectUri = window.location.origin + window.location.pathname;
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: verifier,
    }),
  });

  if (res.ok) {
    const data = await res.json();
    if (data.access_token) {
      window.history.replaceState({}, document.title, window.location.pathname);

      if (qrSessionId) {
        localStorage.removeItem(QR_SESSION_KEY);
        await fetch('/api/spotify-qr/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: qrSessionId,
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
            expiresIn: data.expires_in,
          }),
        });
        return { token: data.access_token, completedViaQr: true };
      }

      saveSpotifyToken(data.access_token);
      return { token: data.access_token, completedViaQr: false };
    }
  }
  return { token: getSpotifyToken(), completedViaQr: false };
}

export async function initSpotifyQrSession(): Promise<{ sessionId: string; lanIp: string }> {
  const [initRes, ipRes] = await Promise.all([
    fetch('/api/spotify-qr/init', { method: 'POST' }),
    fetch('/api/lan-ip'),
  ]);
  const initData = await initRes.json();
  const ipData = await ipRes.json();
  return { sessionId: initData.sessionId, lanIp: ipData.ip || '127.0.0.1' };
}

export async function pollSpotifyQrSession(sessionId: string): Promise<{ status: string; accessToken?: string }> {
  const res = await fetch(`/api/spotify-qr/poll/${encodeURIComponent(sessionId)}`);
  if (!res.ok) return { status: 'expired' };
  const data = await res.json();
  if (data.status === 'completed' && data.tokens?.accessToken) {
    return { status: 'completed', accessToken: data.tokens.accessToken };
  }
  return { status: 'pending' };
}

export interface SpotifyTrackSummary {
  name: string;
  artist: string;
  isPlaying: boolean;
}

export interface SpotifyPlaylistItem {
  id: string;
  name: string;
  uri: string;
  trackCount: number;
}

export async function fetchSpotifyNowPlaying(token: string): Promise<SpotifyTrackSummary | null> {
  const res = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 204 || !res.ok) return null;
  const data = await res.json();
  if (!data?.item) return null;
  return {
    name: data.item.name,
    artist: data.item.artists?.map((a: { name: string }) => a.name).join(', ') || 'Spotify',
    isPlaying: !!data.is_playing,
  };
}

export async function fetchUserSpotifyPlaylists(token: string): Promise<SpotifyPlaylistItem[]> {
  const res = await fetch('https://api.spotify.com/v1/me/playlists?limit=12', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.items || []).map((p: { id: string; name: string; uri: string; tracks?: { total?: number } }) => ({
    id: p.id,
    name: p.name,
    uri: p.uri,
    trackCount: p.tracks?.total || 0,
  }));
}

export async function playSpotifyContextUri(token: string, deviceId: string, contextUri: string): Promise<boolean> {
  const res = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ context_uri: contextUri }),
  });
  return res.ok;
}

// --- Spotify Web Playback SDK ---
declare global {
  interface Window {
    Spotify?: {
      Player: new (opts: {
        name: string;
        getOAuthToken: (cb: (token: string) => void) => void;
        volume?: number;
      }) => {
        connect: () => Promise<boolean>;
        disconnect: () => void;
        togglePlay: () => Promise<void>;
        nextTrack: () => Promise<void>;
        addListener: (event: string, cb: (payload: unknown) => void) => void;
      };
    };
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}

export function initSpotifyWebPlayer(
  token: string,
  onReadyDevice: (deviceId: string) => void,
  onTrackChange: (track: SpotifyTrackSummary | null) => void
): () => void {
  let playerInstance: InstanceType<NonNullable<Window['Spotify']>['Player']> | null = null;
  let cancelled = false;

  const setup = () => {
    if (cancelled || !window.Spotify?.Player) return;
    playerInstance = new window.Spotify.Player({
      name: 'vibe.fm Matcha & Linen',
      getOAuthToken: (cb) => cb(token),
      volume: 0.75,
    });

    playerInstance.addListener('ready', (payload) => {
      const { device_id } = payload as { device_id: string };
      onReadyDevice(device_id);
    });

    playerInstance.addListener('player_state_changed', (payload) => {
      const st = payload as {
        paused?: boolean;
        track_window?: { current_track?: { name: string; artists?: { name: string }[] } };
      } | null;
      const cur = st?.track_window?.current_track;
      if (cur) {
        onTrackChange({
          name: cur.name,
          artist: cur.artists?.map((a) => a.name).join(', ') || 'Spotify',
          isPlaying: !st?.paused,
        });
      }
    });

    playerInstance.connect();
  };

  if (window.Spotify?.Player) {
    setup();
  } else {
    const existing = document.querySelector('script[src="https://sdk.scdn.co/spotify-player.js"]');
    if (!existing) {
      const s = document.createElement('script');
      s.src = 'https://sdk.scdn.co/spotify-player.js';
      s.async = true;
      document.body.appendChild(s);
    }
    window.onSpotifyWebPlaybackSDKReady = setup;
  }

  return () => {
    cancelled = true;
    playerInstance?.disconnect();
  };
}
