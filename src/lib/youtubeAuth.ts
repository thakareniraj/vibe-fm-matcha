// Google Identity Services (GIS) + YouTube Data API v3 client-side helper

const YT_CLIENT_ID_KEY = 'vibe_fm_google_client_id';
const YT_TOKEN_KEY = 'vibe_fm_yt_token';
const SCOPES = 'https://www.googleapis.com/auth/youtube.readonly';

export interface YouTubePlaylist {
  id: string;
  title: string;
  itemCount: number;
  thumbnail?: string;
}

export interface YouTubeTrack {
  id: string;
  title: string;
  channel: string;
  thumbnail?: string;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (cfg: {
            client_id: string;
            scope: string;
            callback: (res: { access_token?: string; error?: string }) => void;
          }) => {
            requestAccessToken: (opts?: { prompt?: string }) => void;
          };
          revoke: (token: string, done: () => void) => void;
        };
      };
    };
  }
}

export function getStoredGoogleClientId(): string {
  return localStorage.getItem(YT_CLIENT_ID_KEY) || import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
}

export function saveGoogleClientId(id: string) {
  localStorage.setItem(YT_CLIENT_ID_KEY, id.trim());
}

export function getStoredYouTubeToken(): string | null {
  return localStorage.getItem(YT_TOKEN_KEY);
}

export function clearYouTubeToken() {
  localStorage.removeItem(YT_TOKEN_KEY);
}

export function loadGoogleGis(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
    document.body.appendChild(script);
  });
}

export async function requestYouTubeToken(clientId: string): Promise<string> {
  saveGoogleClientId(clientId);
  await loadGoogleGis();
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      reject(new Error('Google Identity Services unavailable'));
      return;
    }
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: SCOPES,
      callback: (res) => {
        if (res.error || !res.access_token) {
          reject(new Error(res.error || 'Authorization failed'));
          return;
        }
        localStorage.setItem(YT_TOKEN_KEY, res.access_token);
        resolve(res.access_token);
      },
    });
    client.requestAccessToken({ prompt: 'consent' });
  });
}

export async function fetchMyYouTubePlaylists(token: string): Promise<YouTubePlaylist[]> {
  const res = await fetch(
    'https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&mine=true&maxResults=25',
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to fetch playlists');
  return (data.items || []).map((p: {
    id: string;
    snippet: { title: string; thumbnails?: { medium?: { url: string } } };
    contentDetails: { itemCount: number };
  }) => ({
    id: p.id,
    title: p.snippet.title,
    itemCount: p.contentDetails.itemCount,
    thumbnail: p.snippet.thumbnails?.medium?.url,
  }));
}

export async function fetchPlaylistTracks(token: string, playlistId = 'LL'): Promise<YouTubeTrack[]> {
  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${encodeURIComponent(playlistId)}&maxResults=25`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Failed to fetch tracks');
  return (data.items || [])
    .filter((item: { contentDetails?: { videoId?: string } }) => item.contentDetails?.videoId)
    .map((item: {
      contentDetails: { videoId: string };
      snippet: {
        title: string;
        videoOwnerChannelTitle?: string;
        channelTitle?: string;
        thumbnails?: { medium?: { url: string } };
      };
    }) => ({
      id: item.contentDetails.videoId,
      title: item.snippet.title,
      channel: item.snippet.videoOwnerChannelTitle || item.snippet.channelTitle || 'YouTube',
      thumbnail: item.snippet.thumbnails?.medium?.url,
    }));
}
