import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { initSpotifyQrSession, pollSpotifyQrSession, saveSpotifyToken } from '../lib/spotify';

interface Props {
  clientId: string;
  onSuccess: (token: string) => void;
}

export function SpotifyQrLogin({ clientId, onSuccess }: Props) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [status, setStatus] = useState<string>('Generating QR code...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clientId.trim()) return;
    let pollTimer: number | undefined;
    let cancelled = false;

    (async () => {
      try {
        setError(null);
        const { sessionId, lanIp } = await initSpotifyQrSession();
        if (cancelled) return;

        const port = window.location.port ? `:${window.location.port}` : '';
        const host = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
          ? `${lanIp}${port}`
          : window.location.host;
        const targetUrl = `${window.location.protocol}//${host}/?qrSession=${encodeURIComponent(sessionId)}&clientId=${encodeURIComponent(clientId.trim())}`;
        setQrUrl(targetUrl);

        const dataUrl = await QRCode.toDataURL(targetUrl, {
          width: 210,
          margin: 2,
          color: { dark: '#1B2A22', light: '#FFFDF8' },
        });
        if (cancelled) return;
        setQrDataUrl(dataUrl);
        setStatus('Scan with your phone camera to log in to Spotify');

        pollTimer = window.setInterval(async () => {
          const res = await pollSpotifyQrSession(sessionId);
          if (res.status === 'completed' && res.accessToken) {
            window.clearInterval(pollTimer);
            saveSpotifyToken(res.accessToken);
            onSuccess(res.accessToken);
          } else if (res.status === 'expired') {
            window.clearInterval(pollTimer);
            setStatus('QR expired — reopen to refresh');
          }
        }, 2000);
      } catch {
        if (!cancelled) {
          setError('QR Relay server offline. Run `npm run relay` on port 3001.');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [clientId, onSuccess]);

  if (!clientId.trim()) {
    return (
      <p className="card-sub">
        To enable QR login, enter your Spotify Client ID under Site Owner Setup below (with Redirect URI set to your LAN/site URL).
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '8px 0' }}>
      {error && <p className="card-sub" style={{ color: 'var(--terracotta)' }}>{error}</p>}
      {qrDataUrl && (
        <img
          src={qrDataUrl}
          alt="Scan to log in to Spotify"
          style={{ borderRadius: 18, border: '2px solid var(--glass-border)', boxShadow: 'var(--shadow)' }}
        />
      )}
      <p className="card-sub" style={{ textAlign: 'center' }}>{status}</p>
      {qrUrl && (
        <code style={{ fontSize: 11, color: 'var(--muted)', wordBreak: 'break-all', textAlign: 'center' }}>
          {qrUrl}
        </code>
      )}
    </div>
  );
}
