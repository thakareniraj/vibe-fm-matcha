import { useEffect, useState } from 'react';
import { CloudRain, Play, Sparkles, Timer, Piano, CheckCircle2, X, Code2, Mail } from 'lucide-react';
import { ambientAudio } from './lib/ambientAudio';
import { AestheticImage, fetchArenaChannel, FALLBACK_IMAGES } from './lib/aestheticFeed';
import {
  disconnectSpotify,
  fetchSpotifyNowPlaying,
  fetchUserSpotifyPlaylists,
  getSpotifyToken,
  getStoredSpotifyClientId,
  handleSpotifyCallback,
  initSpotifyWebPlayer,
  playSpotifyContextUri,
  saveSpotifyClientId,
  SpotifyPlaylistItem,
  SpotifyTrackSummary,
  startSpotifyAuth,
} from './lib/spotify';
import { SpotifyQrLogin } from './components/SpotifyQrLogin';
import { YouTubeQrLogin } from './components/YouTubeQrLogin';
import {
  clearYouTubeToken,
  fetchMyYouTubePlaylists,
  fetchPlaylistTracks,
  getStoredGoogleClientId,
  getStoredYouTubeToken,
  requestYouTubeToken,
  YouTubePlaylist,
  YouTubeTrack,
} from './lib/youtubeAuth';
import {
  MusicPlayerDock,
  parseSpotifyEmbedUrl,
  parseYouTubeInput,
  YouTubePreset,
} from './components/MusicPlayerDock';
import { SoundLabView } from './components/SoundLabView';
import { GalleryFeedView } from './components/GalleryFeedView';

type Tab = 'home' | 'sound' | 'gallery';

export function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [rainOn, setRainOn] = useState(false);
  const [feedPreview, setFeedPreview] = useState<AestheticImage[]>(FALLBACK_IMAGES);

  // Curiosity "peek inside" & ad-free support state
  const [peekOpen, setPeekOpen] = useState(false);
  const [supportTier, setSupportTier] = useState<'1' | '9' | '19' | 'custom'>('9');
  const [customAmount, setCustomAmount] = useState('');
  const [supportNotice, setSupportNotice] = useState<string | null>(null);

  // Under-development bar & modals state
  const [devModal, setDevModal] = useState<'contribute' | 'suggestion' | null>(null);
  const [suggestionSender, setSuggestionSender] = useState('');
  const [suggestionText, setSuggestionText] = useState('');
  const [devNotice, setDevNotice] = useState<string | null>(null);

  // Music connection state
  const [connectTab, setConnectTab] = useState<'spotify' | 'youtube' | null>(null);
  const [quickPaste, setQuickPaste] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);

  // Spotify state
  const [spotifyToken, setSpotifyToken] = useState<string | null>(getSpotifyToken());
  const [spotifyTrack, setSpotifyTrack] = useState<SpotifyTrackSummary | null>(null);
  const [spotifyEmbedUrl, setSpotifyEmbedUrl] = useState<string | null>(null);
  const [spotifyClientId, setSpotifyClientId] = useState(getStoredSpotifyClientId());
  const [spotifyDeviceId, setSpotifyDeviceId] = useState<string | null>(null);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<SpotifyPlaylistItem[]>([]);
  const [qrDoneOnMobile, setQrDoneOnMobile] = useState(false);

  // YouTube state
  const [ytToken, setYtToken] = useState<string | null>(getStoredYouTubeToken());
  const [googleClientId, setGoogleClientId] = useState(getStoredGoogleClientId());
  const [tvClientId, setTvClientId] = useState(
    localStorage.getItem('vibe_fm_google_tv_id') || import.meta.env.VITE_GOOGLE_TV_CLIENT_ID || ''
  );
  const [tvClientSecret, setTvClientSecret] = useState(
    localStorage.getItem('vibe_fm_google_tv_secret') || ''
  );
  const [ytPlaylists, setYtPlaylists] = useState<YouTubePlaylist[]>([]);
  const [ytTracks, setYtTracks] = useState<YouTubeTrack[]>([]);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytAuthError, setYtAuthError] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<YouTubePreset | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qrSession = params.get('qrSession');
    const urlClientId = params.get('clientId');
    if (qrSession && urlClientId) {
      startSpotifyAuth(urlClientId, qrSession);
      return;
    }

    handleSpotifyCallback().then(({ token, completedViaQr }) => {
      if (completedViaQr) {
        setQrDoneOnMobile(true);
        return;
      }
      if (token) setSpotifyToken(token);
    });
    fetchArenaChannel('matcha-calm').then((imgs) => setFeedPreview(imgs.slice(0, 4)));
  }, []);

  useEffect(() => {
    if (!spotifyToken) {
      setSpotifyTrack(null);
      setSpotifyPlaylists([]);
      setSpotifyDeviceId(null);
      return;
    }
    fetchUserSpotifyPlaylists(spotifyToken).then(setSpotifyPlaylists);
    const cleanupSdk = initSpotifyWebPlayer(
      spotifyToken,
      (devId) => setSpotifyDeviceId(devId),
      (track) => track && setSpotifyTrack(track)
    );
    const poll = () => fetchSpotifyNowPlaying(spotifyToken).then((t) => t && setSpotifyTrack(t));
    poll();
    const id = setInterval(poll, 10000);
    return () => {
      cleanupSdk();
      clearInterval(id);
    };
  }, [spotifyToken]);

  const toggleRain = () => setRainOn(ambientAudio.toggle('rain'));

  const loadSpotifyUrl = (url: string): boolean => {
    const embed = parseSpotifyEmbedUrl(url);
    if (!embed) return false;
    setSpotifyEmbedUrl(embed);
    return true;
  };

  const loadYouTubeLibrary = async (token: string, playlistId = 'LL') => {
    setYtLoading(true);
    setYtAuthError(null);
    try {
      const [pls, tracks] = await Promise.all([
        fetchMyYouTubePlaylists(token),
        fetchPlaylistTracks(token, playlistId),
      ]);
      setYtPlaylists(pls);
      setYtTracks(tracks);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load YouTube library';
      setYtAuthError(msg);
      if (msg.toLowerCase().includes('invalid') || msg.toLowerCase().includes('credential')) {
        clearYouTubeToken();
        setYtToken(null);
      }
    } finally {
      setYtLoading(false);
    }
  };

  useEffect(() => {
    if (ytToken) loadYouTubeLibrary(ytToken, 'LL');
  }, [ytToken]);

  const handleConnectYouTube = async () => {
    if (!googleClientId.trim()) {
      setYtAuthError('Site owner has not configured VITE_GOOGLE_CLIENT_ID yet.');
      return;
    }
    setYtAuthError(null);
    try {
      const token = await requestYouTubeToken(googleClientId);
      setYtToken(token);
    } catch (err) {
      setYtAuthError(err instanceof Error ? err.message : 'YouTube sign-in failed');
    }
  };

  const handleQuickPasteModal = (e: React.FormEvent) => {
    e.preventDefault();
    setPasteError(null);
    if (connectTab === 'spotify') {
      if (loadSpotifyUrl(quickPaste)) {
        setQuickPaste('');
        setConnectTab(null);
      } else {
        setPasteError('Please paste a valid open.spotify.com track, album, or playlist link.');
      }
    } else if (connectTab === 'youtube') {
      const parsed = parseYouTubeInput(quickPaste);
      if (parsed) {
        setSpotifyEmbedUrl(null);
        setSelectedVideo({
          id: parsed.id,
          title: parsed.type === 'playlist' ? 'Your YouTube Playlist' : 'Your YouTube Track',
          subtitle: 'YouTube Link',
          isPlaylist: parsed.type === 'playlist',
        });
        setQuickPaste('');
        setConnectTab(null);
      } else {
        setPasteError('Please paste a valid YouTube video or playlist link.');
      }
    }
  };

  if (qrDoneOnMobile) {
    return (
      <div className="app-wrap" style={{ minHeight: '80vh', justifyContent: 'center', alignItems: 'center' }}>
        <div className="glass-card modal-card" style={{ textAlign: 'center' }}>
          <h1 className="card-title">Spotify Connected!</h1>
          <p className="card-sub">Your desktop player is now logged in. You can close this tab on your phone.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-wrap">
      <header className="glass-card top-nav">
        <div className="brand-group">
          <div className="brand-orb" aria-hidden="true" />
          <span className="brand-name">vibe.fm</span>
        </div>

        <nav className="nav-pills" aria-label="Main navigation">
          <button className={`nav-pill ${tab === 'home' ? 'active' : ''}`} onClick={() => setTab('home')}>
            Home
          </button>
          <button className={`nav-pill ${tab === 'sound' ? 'active' : ''}`} onClick={() => setTab('sound')}>
            Sound Lab
          </button>
          <button className={`nav-pill ${tab === 'gallery' ? 'active' : ''}`} onClick={() => setTab('gallery')}>
            Moodboard
          </button>
        </nav>

        <div className="nav-actions">
          <button
            className={`peek-pill ${peekOpen && tab === 'home' ? 'active' : ''}`}
            onClick={() => {
              setSupportNotice(null);
              if (tab !== 'home') {
                setTab('home');
                setPeekOpen(true);
              } else {
                setPeekOpen((prev) => !prev);
              }
            }}
          >
            <span className="peek-dot-wrap" aria-hidden="true">
              <span className="peek-dot-ping" />
              <span className="peek-dot" />
            </span>
            <span>peek inside</span>
            <span aria-hidden="true">👀</span>
          </button>

          <button
            className={`status-chip ${spotifyToken || ytToken ? 'connected' : ''}`}
            onClick={() => setConnectTab('spotify')}
          >
            {spotifyToken || ytToken ? <CheckCircle2 size={15} /> : <Sparkles size={15} />}
            {spotifyToken ? 'Spotify Linked' : ytToken ? 'YouTube Linked' : 'Link Your Music'}
          </button>
        </div>
      </header>

      {tab === 'home' && (
        <>
          <main className="home-bento">
            <section className="glass-card hero-card">
              <div className="photo-frame tall">
                <img src="/images/chill-bunny.jpg" alt="Chill Bunny on couch with sunglasses and pizza" />
                <span className="photo-badge">● CHILL MODE</span>
              </div>
              <h1 className="card-title">Sunday Couch Session</h1>
              <p className="card-sub">Lo-Fi Beats · Ambient Rain · 24/7 Chill Stream</p>
              <div className="pill-row">
                <button className="btn-primary" onClick={() => setTab('sound')}>
                  <Play size={14} /> Open Sound Lab
                </button>
                <button className={`btn-glass ${rainOn ? 'active' : ''}`} onClick={toggleRain}>
                  <CloudRain size={14} /> {rainOn ? 'Rain Active' : '+ Add Rain FX'}
                </button>
              </div>
            </section>

            <div className="right-stack">
              {peekOpen ? (
                <section className="glass-card hero-card peek-reveal-card" aria-label="Support vibe.fm ad-free">
                  <div className="peek-header">
                    <span className="peek-badge">✨ YOU PEEKED!</span>
                    <button
                      className="btn-glass"
                      style={{ padding: '6px 10px' }}
                      onClick={() => {
                        setPeekOpen(false);
                        setSupportNotice(null);
                      }}
                      aria-label="Close peek card"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div>
                    <h2 className="card-title">Why we ask instead of showing ads 🌿</h2>
                    <p className="card-sub" style={{ marginTop: 6, lineHeight: 1.45 }}>
                      No loud mid-song ads, no popups, no trackers — just pure lo-fi, rain, and a calm premium experience.
                    </p>
                  </div>

                  <div className="peek-compare">
                    <div className="peek-compare-box">
                      <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 2 }}>Typical Sites 😵‍💫</div>
                      <div>Popups, trackers, mid-song ads</div>
                    </div>
                    <div className="peek-compare-box highlight">
                      <div style={{ fontWeight: 800, marginBottom: 2 }}>vibe.fm 🍵</div>
                      <div>Zero ads, calm UI, pure focus</div>
                    </div>
                  </div>

                  <div className="peek-tiers">
                    {[
                      { id: '1' as const, price: '$1', label: 'Tiny Sip 🍵' },
                      { id: '9' as const, price: '$9', label: 'Ad-Free 🎧' },
                      { id: '19' as const, price: '$19', label: 'Backer ✨' },
                      { id: 'custom' as const, price: 'Custom', label: 'Your Choice 💛' },
                    ].map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        className={`peek-tier-btn ${supportTier === tier.id ? 'selected' : ''}`}
                        onClick={() => {
                          setSupportTier(tier.id);
                          setSupportNotice(null);
                        }}
                      >
                        <span className="peek-tier-price">{tier.price}</span>
                        <span className="peek-tier-label">{tier.label}</span>
                      </button>
                    ))}
                  </div>

                  {supportTier === 'custom' && (
                    <div className="peek-custom-row">
                      <span className="peek-currency">$</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        className="input-glass"
                        style={{ flex: 1 }}
                        value={customAmount}
                        onChange={(e) => {
                          setCustomAmount(e.target.value);
                          setSupportNotice(null);
                        }}
                        placeholder="Enter custom amount (e.g. 5)"
                      />
                    </div>
                  )}

                  {supportNotice && (
                    <p className="card-sub" style={{ color: 'var(--matcha-deep)', fontSize: 12.5 }}>
                      {supportNotice}
                    </p>
                  )}

                  <div className="pill-row" style={{ alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => {
                        const amount =
                          supportTier === 'custom' ? Number(customAmount) : Number(supportTier);
                        if (!amount || Number.isNaN(amount) || amount <= 0) {
                          setSupportNotice('Please enter a valid dollar amount greater than $0.');
                          return;
                        }
                        setSupportNotice(
                          `Ready for $${amount} support! Connect your Stripe or BuyMeACoffee checkout link here.`
                        );
                      }}
                    >
                      Keep vibe.fm Ad-Free (
                      {supportTier === 'custom'
                        ? customAmount && Number(customAmount) > 0
                          ? `$${customAmount}`
                          : 'Custom'
                        : `$${supportTier}`}
                      ) →
                    </button>
                    <button
                      type="button"
                      className="btn-glass"
                      onClick={() => {
                        setPeekOpen(false);
                        setSupportNotice(null);
                      }}
                    >
                      Back to vibes
                    </button>
                  </div>
                </section>
              ) : (
                <section className="glass-card hero-card">
                  <div className="photo-frame wide">
                    <img src="/images/cinema-cat.jpg" alt="Cinema Cat with sunglasses and iced coffee" />
                    <span className="photo-badge amber">● LATE NIGHT</span>
                  </div>
                  <h2 className="card-title">Midnight Cinema &amp; Iced Coffee</h2>
                </section>
              )}

              <section className="glass-card toys-card">
                <h2 className="card-title" style={{ fontSize: 18 }}>Interactive Toys &amp; Soundscapes</h2>
                <div className="pill-row">
                  <button className={`btn-glass ${rainOn ? 'active' : ''}`} onClick={toggleRain}>
                    <CloudRain size={14} /> Rain Mixer
                  </button>
                  <button className="btn-glass" onClick={() => setTab('sound')}>
                    <Piano size={14} /> Synth Pad
                  </button>
                  <button className="btn-glass" onClick={() => setTab('sound')}>
                    <Timer size={14} /> Focus Timer
                  </button>
                </div>
                <div className="swatch-row">
                  <span>D2: Warm Oat Linen + Matcha Sage &amp; Terracotta</span>
                  <span className="swatch-dot" style={{ background: '#F4EFE6' }} />
                  <span className="swatch-dot" style={{ background: '#84A98C' }} />
                  <span className="swatch-dot" style={{ background: '#3A5A40' }} />
                  <span className="swatch-dot" style={{ background: '#BC6C25' }} />
                </div>
              </section>
            </div>
          </main>

          <section className="glass-card feed-card">
            <div className="feed-header">
              <div>
                <h2 className="card-title" style={{ fontSize: 18 }}>Curated Cozy Aesthetic Feed</h2>
                <p className="card-sub">Live calm &amp; matcha inspiration — click Moodboard to browse or pin your own</p>
              </div>
              <button className="btn-glass" onClick={() => setTab('gallery')}>
                Explore Full Moodboard →
              </button>
            </div>
            <div className="feed-grid">
              {feedPreview.map((img) => (
                <div key={img.id} className="feed-item">
                  <img src={img.url} alt={img.title} loading="lazy" />
                  <div className="feed-item-meta">{img.title}</div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === 'sound' && <SoundLabView />}
      {tab === 'gallery' && <GalleryFeedView />}

      <MusicPlayerDock
        spotifyToken={spotifyToken}
        spotifyTrack={spotifyTrack}
        spotifyEmbedUrl={spotifyEmbedUrl}
        onClearSpotifyEmbed={() => setSpotifyEmbedUrl(null)}
        onOpenConnectModal={(t) => {
          setPasteError(null);
          setConnectTab(t);
        }}
        onLoadSpotifyUrl={loadSpotifyUrl}
        ytConnected={Boolean(ytToken)}
        selectedVideo={selectedVideo}
        onClearSelectedVideo={() => setSelectedVideo(null)}
        rainOn={rainOn}
        onToggleRain={toggleRain}
      />

      <div className="glass-card dev-bar" role="region" aria-label="Development status">
        <div className="dev-bar-left">
          <span className="dev-badge">🚧 IN DEVELOPMENT</span>
          <span className="dev-text">
            We&apos;re still polishing vibe.fm — help shape the interface or send us an idea.
          </span>
        </div>
        <div className="dev-actions">
          <button
            type="button"
            className="btn-glass"
            style={{ padding: '7px 14px', fontSize: 12.5 }}
            onClick={() => {
              setDevNotice(null);
              setDevModal('contribute');
            }}
          >
            <Code2 size={14} /> Contribute to Interface
          </button>
          <button
            type="button"
            className="btn-primary"
            style={{ padding: '7px 14px', fontSize: 12.5 }}
            onClick={() => {
              setDevNotice(null);
              setDevModal('suggestion');
            }}
          >
            <Mail size={14} /> Send Suggestion
          </button>
        </div>
      </div>

      {/* User-Centric Zero-Friction Music Connect Modal */}
      {connectTab && (
        <div className="modal-backdrop" onClick={() => setConnectTab(null)}>
          <div className="glass-card modal-card" style={{ maxWidth: 560, maxHeight: '85vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="pill-row">
              <button className={`btn-glass ${connectTab === 'spotify' ? 'active' : ''}`} onClick={() => { setConnectTab('spotify'); setPasteError(null); }}>
                Spotify
              </button>
              <button className={`btn-glass ${connectTab === 'youtube' ? 'active' : ''}`} onClick={() => { setConnectTab('youtube'); setPasteError(null); }}>
                YouTube
              </button>
            </div>

            {connectTab === 'spotify' ? (
              <>
                {!spotifyToken ? (
                  <>
                    <h2 className="card-title">Log in to Spotify via QR or Link</h2>
                    <SpotifyQrLogin
                      clientId={spotifyClientId}
                      onSuccess={(tok) => {
                        setSpotifyToken(tok);
                        setConnectTab(null);
                      }}
                    />

                    {spotifyClientId && (
                      <div className="pill-row" style={{ justifyContent: 'center' }}>
                        <button className="btn-primary" onClick={() => startSpotifyAuth(spotifyClientId)}>
                          Or Continue with Spotify in This Browser
                        </button>
                      </div>
                    )}

                    <hr style={{ border: 'none', borderTop: '1px solid rgba(58,90,64,0.15)' }} />
                    <p className="card-sub">
                      Or paste any Spotify Playlist / Track link (works without logging in):
                    </p>
                    <form onSubmit={handleQuickPasteModal} className="pill-row">
                      <input
                        className="input-glass"
                        style={{ flex: 1 }}
                        value={quickPaste}
                        onChange={(e) => setQuickPaste(e.target.value)}
                        placeholder="https://open.spotify.com/playlist/..."
                      />
                      <button className="btn-glass" type="submit">Load Link</button>
                    </form>
                    {pasteError && <p className="card-sub" style={{ color: 'var(--terracotta)' }}>{pasteError}</p>}
                  </>
                ) : (
                  <>
                    <h2 className="card-title">Your Spotify Library {spotifyDeviceId ? '(Player Ready)' : '(Connecting Player...)'}</h2>
                    <div className="pill-row">
                      <button
                        className="btn-glass"
                        onClick={() => {
                          disconnectSpotify();
                          setSpotifyToken(null);
                        }}
                      >
                        Disconnect Spotify
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {spotifyPlaylists.map((pl) => (
                        <button
                          key={pl.id}
                          className="btn-glass"
                          style={{ justifyContent: 'space-between', borderRadius: 14, padding: '8px 12px' }}
                          onClick={async () => {
                            if (spotifyDeviceId) {
                              await playSpotifyContextUri(spotifyToken, spotifyDeviceId, pl.uri);
                              setConnectTab(null);
                            }
                          }}
                        >
                          <span>▶ {pl.name}</span>
                          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{pl.trackCount} tracks</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <details style={{ fontSize: 12, color: 'var(--muted)' }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Site Owner Setup (Spotify Client ID for QR &amp; OAuth)</summary>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <input
                      className="input-glass"
                      style={{ flex: 1 }}
                      value={spotifyClientId}
                      onChange={(e) => {
                        setSpotifyClientId(e.target.value);
                        saveSpotifyClientId(e.target.value);
                      }}
                      placeholder="VITE_SPOTIFY_CLIENT_ID"
                    />
                  </div>
                </details>
              </>
            ) : (
              <>
                <h2 className="card-title">Log in to YouTube via QR or Link</h2>
                {!ytToken && (
                  <YouTubeQrLogin
                    tvClientId={tvClientId}
                    tvClientSecret={tvClientSecret}
                    onSuccess={(tok) => setYtToken(tok)}
                  />
                )}

                {googleClientId && !ytToken && (
                  <div className="pill-row" style={{ justifyContent: 'center' }}>
                    <button className="btn-glass" onClick={handleConnectYouTube}>
                      Or Continue with Google in This Browser
                    </button>
                  </div>
                )}

                {!ytToken && (
                  <>
                    <hr style={{ border: 'none', borderTop: '1px solid rgba(58,90,64,0.15)' }} />
                    <p className="card-sub">
                      Or paste any YouTube Playlist / Video link (works without logging in):
                    </p>
                    <form onSubmit={handleQuickPasteModal} className="pill-row">
                      <input
                        className="input-glass"
                        style={{ flex: 1 }}
                        value={quickPaste}
                        onChange={(e) => setQuickPaste(e.target.value)}
                        placeholder="https://youtube.com/playlist?list=..."
                      />
                      <button className="btn-primary" type="submit">Load Stream</button>
                    </form>
                    {pasteError && <p className="card-sub" style={{ color: 'var(--terracotta)' }}>{pasteError}</p>}
                  </>
                )}

                {ytToken && (
                  <>
                    <div className="pill-row">
                      <button className="btn-glass active" onClick={() => loadYouTubeLibrary(ytToken, 'LL')}>
                        Liked Music
                      </button>
                      {ytPlaylists.map((pl) => (
                        <button key={pl.id} className="btn-glass" onClick={() => loadYouTubeLibrary(ytToken, pl.id)}>
                          {pl.title}
                        </button>
                      ))}
                      <button className="btn-glass" onClick={() => { clearYouTubeToken(); setYtToken(null); setYtPlaylists([]); setYtTracks([]); }}>
                        Sign Out
                      </button>
                    </div>
                    {ytLoading && <p className="card-sub">Loading your playlists...</p>}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {ytTracks.map((t) => (
                        <button
                          key={t.id}
                          className="btn-glass"
                          style={{ justifyContent: 'space-between', borderRadius: 14, padding: '8px 12px' }}
                          onClick={() => {
                            setSpotifyEmbedUrl(null);
                            setSelectedVideo({ id: t.id, title: t.title, subtitle: t.channel });
                            setConnectTab(null);
                          }}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>▶ {t.title}</span>
                          <span style={{ fontSize: 12, color: 'var(--muted)', flexShrink: 0 }}>{t.channel}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {ytAuthError && <p className="card-sub" style={{ color: 'var(--terracotta)' }}>{ytAuthError}</p>}

                <details style={{ fontSize: 12, color: 'var(--muted)' }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Site Owner Setup (Google OAuth IDs for QR &amp; Browser)</summary>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                    <input
                      className="input-glass"
                      value={tvClientId}
                      onChange={(e) => {
                        setTvClientId(e.target.value);
                        localStorage.setItem('vibe_fm_google_tv_id', e.target.value.trim());
                      }}
                      placeholder="Google TV/Device Client ID (for QR login)"
                    />
                    <input
                      className="input-glass"
                      type="password"
                      value={tvClientSecret}
                      onChange={(e) => {
                        setTvClientSecret(e.target.value);
                        localStorage.setItem('vibe_fm_google_tv_secret', e.target.value.trim());
                      }}
                      placeholder="Google TV/Device Client Secret (optional if using .env)"
                    />
                    <input
                      className="input-glass"
                      value={googleClientId}
                      onChange={(e) => setGoogleClientId(e.target.value)}
                      placeholder="Web Client ID (optional for browser popup)"
                    />
                  </div>
                </details>
              </>
            )}

            <div className="pill-row">
              <button className="btn-glass" onClick={() => setConnectTab(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {/* Under-Development Contribute & Mail Suggestion Modal */}
      {devModal && (
        <div className="modal-backdrop" onClick={() => setDevModal(null)}>
          <div className="glass-card modal-card" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="peek-header">
              <span className="dev-badge">
                {devModal === 'contribute' ? '🧩 INTERFACE CONTRIBUTION' : '💌 DIRECT SUGGESTION'}
              </span>
              <button
                type="button"
                className="btn-glass"
                style={{ padding: '6px 10px' }}
                onClick={() => setDevModal(null)}
                aria-label="Close modal"
              >
                <X size={14} />
              </button>
            </div>

            {devModal === 'contribute' ? (
              <>
                <h2 className="card-title">Contribute to the Website Interface</h2>
                <p className="card-sub" style={{ lineHeight: 1.5 }}>
                  Want to help design or build new UI components, themes, or soundscape widgets for vibe.fm?
                  We welcome pull requests and design ideas while the site is in active development.
                </p>
                <div className="peek-compare-box highlight" style={{ fontSize: 13 }}>
                  <div style={{ fontWeight: 800, marginBottom: 4 }}>How to jump in:</div>
                  <div>• Share UI/UX tweaks, accessibility fixes, or new cozy widgets</div>
                  <div>• Add your GitHub repo or contribution link here once ready</div>
                </div>
                {devNotice && (
                  <p className="card-sub" style={{ color: 'var(--matcha-deep)', fontSize: 12.5 }}>
                    {devNotice}
                  </p>
                )}
                <div className="pill-row">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() =>
                      setDevNotice('Repository link not added yet — share your GitHub URL whenever ready!')
                    }
                  >
                    <Code2 size={14} /> Open Contribution Guide
                  </button>
                  <button
                    type="button"
                    className="btn-glass"
                    onClick={() => {
                      setDevNotice(null);
                      setDevModal('suggestion');
                    }}
                  >
                    Or send a UI idea via Mail
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="card-title">Write a Suggestion Directly to Our Mail</h2>
                <p className="card-sub" style={{ lineHeight: 1.5 }}>
                  Got a feature request, bug report, or vibe idea? Write it below and send it straight to our inbox.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!suggestionText.trim()) {
                      setDevNotice('Please write a suggestion before sending.');
                      return;
                    }
                    const recipient = 'YOUR_EMAIL_HERE';
                    const subject = encodeURIComponent('vibe.fm Suggestion');
                    const body = encodeURIComponent(
                      `${suggestionText.trim()}${
                        suggestionSender.trim() ? `\n\nFrom: ${suggestionSender.trim()}` : ''
                      }`
                    );
                    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
                    setDevNotice(
                      'Opening your email app! (Replace YOUR_EMAIL_HERE with your email address when ready.)'
                    );
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  <input
                    className="input-glass"
                    value={suggestionSender}
                    onChange={(e) => setSuggestionSender(e.target.value)}
                    placeholder="Your name or email (optional)"
                  />
                  <textarea
                    className="input-glass"
                    rows={4}
                    style={{ resize: 'vertical', borderRadius: 16 }}
                    value={suggestionText}
                    onChange={(e) => {
                      setSuggestionText(e.target.value);
                      setDevNotice(null);
                    }}
                    placeholder="Share your suggestion for vibe.fm..."
                  />
                  {devNotice && (
                    <p className="card-sub" style={{ color: 'var(--matcha-deep)', fontSize: 12.5 }}>
                      {devNotice}
                    </p>
                  )}
                  <div className="pill-row">
                    <button type="submit" className="btn-primary">
                      <Mail size={14} /> Send via Mail →
                    </button>
                    <button type="button" className="btn-glass" onClick={() => setDevModal(null)}>
                      Close
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
