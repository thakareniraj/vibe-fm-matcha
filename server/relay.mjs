import express from 'express';
import crypto from 'node:crypto';
import os from 'node:os';

const app = express();
const PORT = 3001;

app.use(express.json());

// In-memory store for short-lived QR login sessions (10 min TTL)
const sessions = new Map();
const SESSION_TTL_MS = 10 * 60 * 1000;

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

setInterval(() => {
  const now = Date.now();
  for (const [id, sess] of sessions.entries()) {
    if (now - sess.createdAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
}, 60 * 1000);

app.get('/api/lan-ip', (_req, res) => {
  res.json({ ip: getLanIp() });
});

app.post('/api/spotify-qr/init', (_req, res) => {
  const sessionId = crypto.randomBytes(12).toString('hex');
  sessions.set(sessionId, {
    status: 'pending',
    tokens: null,
    createdAt: Date.now(),
  });
  res.json({ sessionId });
});

app.post('/api/spotify-qr/complete', (req, res) => {
  const { sessionId, accessToken, refreshToken, expiresIn } = req.body || {};
  if (!sessionId || !accessToken) {
    return res.status(400).json({ error: 'Missing sessionId or accessToken' });
  }
  const sess = sessions.get(sessionId);
  if (!sess) {
    return res.status(404).json({ error: 'Session expired or not found' });
  }
  sess.status = 'completed';
  sess.tokens = { accessToken, refreshToken: refreshToken || null, expiresIn: expiresIn || 3600 };
  res.json({ ok: true });
});

app.get('/api/spotify-qr/poll/:sessionId', (req, res) => {
  const sess = sessions.get(req.params.sessionId);
  if (!sess) {
    return res.status(404).json({ error: 'Session expired or not found' });
  }
  if (sess.status === 'completed' && sess.tokens) {
    const tokens = sess.tokens;
    sessions.delete(req.params.sessionId);
    return res.json({ status: 'completed', tokens });
  }
  return res.json({ status: 'pending' });
});

// --- YouTube / Google Official Device Code Flow (TVs & Limited-Input Devices) ---
app.post('/api/youtube-qr/init', async (req, res) => {
  const clientId = (req.body?.clientId || process.env.GOOGLE_TV_CLIENT_ID || '').trim();
  if (!clientId) {
    return res.status(400).json({ error: 'Missing Google TV/Device OAuth Client ID' });
  }
  try {
    const r = await fetch('https://oauth2.googleapis.com/device/code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        scope: 'https://www.googleapis.com/auth/youtube.readonly',
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      return res.status(r.status).json({ error: data.error_description || data.error || 'Failed to start device flow' });
    }
    res.json({
      deviceCode: data.device_code,
      userCode: data.user_code,
      verificationUrl: data.verification_url || 'https://www.google.com/device',
      expiresIn: data.expires_in || 1800,
      interval: data.interval || 5,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Device flow init failed' });
  }
});

app.post('/api/youtube-qr/poll', async (req, res) => {
  const clientId = (req.body?.clientId || process.env.GOOGLE_TV_CLIENT_ID || '').trim();
  const clientSecret = (req.body?.clientSecret || process.env.GOOGLE_TV_CLIENT_SECRET || '').trim();
  const deviceCode = req.body?.deviceCode;
  if (!clientId || !deviceCode) {
    return res.status(400).json({ error: 'Missing clientId or deviceCode' });
  }
  try {
    const body = new URLSearchParams({
      client_id: clientId,
      device_code: deviceCode,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
    });
    if (clientSecret) body.set('client_secret', clientSecret);

    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const data = await r.json();
    if (data.access_token) {
      return res.json({ status: 'completed', accessToken: data.access_token });
    }
    if (data.error === 'authorization_pending' || data.error === 'slow_down') {
      return res.json({ status: 'pending' });
    }
    return res.status(400).json({ error: data.error_description || data.error || 'Authorization failed' });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Poll failed' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Spotify QR Relay listening on http://0.0.0.0:${PORT} (LAN IP: ${getLanIp()})`);
});
