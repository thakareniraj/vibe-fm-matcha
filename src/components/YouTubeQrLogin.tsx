import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface Props {
  tvClientId: string;
  tvClientSecret: string;
  onSuccess: (accessToken: string) => void;
}

export function YouTubeQrLogin({ tvClientId, tvClientSecret, onSuccess }: Props) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [userCode, setUserCode] = useState<string>('');
  const [verifyUrl, setVerifyUrl] = useState<string>('https://www.google.com/device');
  const [status, setStatus] = useState<string>('Generating YouTube QR code...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tvClientId.trim()) return;
    let pollTimer: number | undefined;
    let cancelled = false;

    (async () => {
      try {
        setError(null);
        const res = await fetch('/api/youtube-qr/init', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: tvClientId.trim() }),
        });
        const raw = await res.text();
        let data: { error?: string; userCode?: string; verificationUrl?: string; interval?: number; deviceCode?: string } = {};
        try {
          data = raw ? JSON.parse(raw) : {};
        } catch {
          throw new Error(`Relay returned non-JSON (${res.status}). Is \`npm run relay\` running?`);
        }
        if (!res.ok || !data.verificationUrl || !data.userCode || !data.deviceCode) {
          throw new Error(data.error || 'Failed to start YouTube QR');
        }
        if (cancelled) return;

        setUserCode(data.userCode);
        setVerifyUrl(data.verificationUrl);
        const dataUrl = await QRCode.toDataURL(data.verificationUrl, {
          width: 200,
          margin: 2,
          color: { dark: '#1B2A22', light: '#FFFDF8' },
        });
        if (cancelled) return;
        setQrDataUrl(dataUrl);
        setStatus('Scan QR with your phone and enter the code below:');

        const intervalMs = Math.max(5, data.interval || 5) * 1000;
        pollTimer = window.setInterval(async () => {
          const pr = await fetch('/api/youtube-qr/poll', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              clientId: tvClientId.trim(),
              clientSecret: tvClientSecret.trim(),
              deviceCode: data.deviceCode,
            }),
          });
          const pRaw = await pr.text();
          let pData: { status?: string; accessToken?: string; error?: string } = {};
          try {
            pData = pRaw ? JSON.parse(pRaw) : {};
          } catch {
            return;
          }
          if (pData.status === 'completed' && pData.accessToken) {
            window.clearInterval(pollTimer);
            localStorage.setItem('vibe_fm_yt_token', pData.accessToken);
            onSuccess(pData.accessToken);
          } else if (!pr.ok && pData.error) {
            window.clearInterval(pollTimer);
            setError(pData.error);
          }
        }, intervalMs);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'YouTube QR unavailable');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [tvClientId, tvClientSecret, onSuccess]);

  if (!tvClientId.trim()) {
    return (
      <p className="card-sub">
        To enable YouTube QR login, add a <b>TVs &amp; Limited Input devices</b> Google OAuth Client ID under Site Owner Setup below.
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '8px 0' }}>
      {error && <p className="card-sub" style={{ color: 'var(--terracotta)' }}>{error}</p>}
      {qrDataUrl && (
        <img
          src={qrDataUrl}
          alt="Scan to log in to YouTube"
          style={{ borderRadius: 18, border: '2px solid var(--glass-border)', boxShadow: 'var(--shadow)' }}
        />
      )}
      <p className="card-sub" style={{ textAlign: 'center' }}>{status}</p>
      {userCode && (
        <div className="pill-row" style={{ alignItems: 'center' }}>
          <code style={{ fontSize: 22, fontWeight: 800, letterSpacing: 3, padding: '6px 14px', background: 'var(--glass-strong)', borderRadius: 12 }}>
            {userCode}
          </code>
          <button className="btn-glass" onClick={() => navigator.clipboard?.writeText(userCode)}>
            Copy Code
          </button>
        </div>
      )}
      <a href={verifyUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--matcha)', fontWeight: 600 }}>
        Or open {verifyUrl} directly →
      </a>
    </div>
  );
}
