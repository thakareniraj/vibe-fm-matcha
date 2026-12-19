import { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';

interface Props {
  /** Optional overrides; normally the relay's .env holds the Google credentials. */
  tvClientId?: string;
  tvClientSecret?: string;
  onSuccess: (session: { accessToken: string; refreshToken?: string | null; expiresIn?: number }) => void;
}

interface InitResponse {
  error?: string;
  userCode?: string;
  verificationUrl?: string;
  interval?: number;
  deviceCode?: string;
  expiresIn?: number;
}

export function YouTubeQrLogin({ tvClientId = '', tvClientSecret = '', onSuccess }: Props) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [userCode, setUserCode] = useState('');
  const [verifyUrl, setVerifyUrl] = useState('https://www.google.com/device');
  const [status, setStatus] = useState('Generating YouTube QR code...');
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Latest callback in a ref so a new inline function from the parent doesn't restart the flow.
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  useEffect(() => {
    let pollTimer: number | undefined;
    let expiryTimer: number | undefined;
    let cancelled = false;

    // Debounce so typing a Client ID in setup doesn't fire a request per keystroke
    const startTimer = window.setTimeout(async () => {
      try {
        setError(null);
        setExpired(false);
        setQrDataUrl(null);
        setUserCode('');
        setStatus('Generating YouTube QR code...');

        const res = await fetch('/api/youtube-qr/init', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: tvClientId.trim() }),
        });
        const raw = await res.text();
        let data: InitResponse = {};
        try {
          data = raw ? JSON.parse(raw) : {};
        } catch {
          throw new Error('The login relay is not running. Start it with `npm run relay` and try again.');
        }
        if (!res.ok || !data.verificationUrl || !data.userCode || !data.deviceCode) {
          throw new Error(data.error || 'Failed to start YouTube QR login');
        }
        if (cancelled) return;

        // Google says the verification URL must not be modified, so the QR is the plain URL and the code is typed in
        const target = data.verificationUrl;
        setUserCode(data.userCode);
        setVerifyUrl(target);
        const dataUrl = await QRCode.toDataURL(target, {
          width: 220,
          margin: 2,
          color: { dark: '#1B2A22', light: '#FFFDF8' },
        });
        if (cancelled) return;
        setQrDataUrl(dataUrl);
        setStatus('Scan with your phone, enter the code below on the Google page, then approve. This page connects automatically.');

        expiryTimer = window.setTimeout(() => {
          if (cancelled) return;
          window.clearInterval(pollTimer);
          setExpired(true);
          setQrDataUrl(null);
          setStatus('This code expired.');
        }, (data.expiresIn || 1800) * 1000);

        const intervalMs = Math.max(5, data.interval || 5) * 1000;
        let polling = false;
        pollTimer = window.setInterval(async () => {
          if (polling || cancelled) return;
          polling = true;
          try {
            const pr = await fetch('/api/youtube-qr/poll', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                clientId: tvClientId.trim(),
                clientSecret: tvClientSecret.trim(),
                deviceCode: data.deviceCode,
              }),
            });
            const pData: {
              status?: string;
              accessToken?: string;
              refreshToken?: string | null;
              expiresIn?: number;
              error?: string;
            } = await pr.json().catch(() => ({}));
            if (cancelled) return;
            if (pData.status === 'completed' && pData.accessToken) {
              window.clearInterval(pollTimer);
              window.clearTimeout(expiryTimer);
              setStatus('Connected! Loading your playlists...');
              onSuccessRef.current({
                accessToken: pData.accessToken,
                refreshToken: pData.refreshToken,
                expiresIn: pData.expiresIn,
              });
            } else if (!pr.ok && pData.error) {
              window.clearInterval(pollTimer);
              window.clearTimeout(expiryTimer);
              setError(pData.error);
            }
          } catch {
            // relay hiccup: try again on the next tick
          } finally {
            polling = false;
          }
        }, intervalMs);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'YouTube QR unavailable');
      }
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      window.clearTimeout(expiryTimer);
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [tvClientId, tvClientSecret, attempt]);

  const regenerate = useCallback(() => setAttempt((n) => n + 1), []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '8px 0' }}>
      {error && (
        <div className="card-sub" style={{ color: 'var(--terracotta)', textAlign: 'center' }}>
          <p>{error}</p>
          <button className="btn-glass" style={{ marginTop: 8 }} onClick={regenerate}>Try again</button>
        </div>
      )}
      {qrDataUrl && (
        <img
          src={qrDataUrl}
          alt="Scan to connect your YouTube account"
          style={{ borderRadius: 18, border: '2px solid var(--glass-border)', boxShadow: 'var(--shadow)' }}
        />
      )}
      {!error && <p className="card-sub" style={{ textAlign: 'center' }}>{status}</p>}
      {expired && (
        <button className="btn-primary" onClick={regenerate}>Generate new QR</button>
      )}
      {userCode && !expired && (
        <div className="pill-row" style={{ alignItems: 'center' }}>
          <code style={{ fontSize: 22, fontWeight: 800, letterSpacing: 3, padding: '6px 14px', background: 'var(--glass-strong)', borderRadius: 12 }}>
            {userCode}
          </code>
          <button className="btn-glass" onClick={() => navigator.clipboard?.writeText(userCode)}>
            Copy Code
          </button>
        </div>
      )}
      {userCode && !expired && (
        <a href={verifyUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--matcha)', fontWeight: 600 }}>
          Or open the sign-in page on this device →
        </a>
      )}
    </div>
  );
}
