import { useEffect, useState } from 'react';
import { RefreshCw, Plus } from 'lucide-react';
import {
  AestheticImage,
  CURATED_CHANNELS,
  FALLBACK_IMAGES,
  fetchArenaChannel,
} from '../lib/aestheticFeed';

function isImageUrl(value: string) {
  if (!/^https?:\/\//i.test(value) && !value.startsWith('/')) return false;
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function GalleryFeedView() {
  const [channel, setChannel] = useState(CURATED_CHANNELS[0].slug);
  const [images, setImages] = useState<AestheticImage[]>(FALLBACK_IMAGES);
  const [loading, setLoading] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [imageError, setImageError] = useState('');

  const loadChannel = async (slug: string) => {
    setImageError('');
    setLoading(true);
    const items = await fetchArenaChannel(slug);
    setImages(items);
    setLoading(false);
  };

  useEffect(() => {
    loadChannel(channel);
  }, [channel]);

  const handleRefresh = () => {
    loadChannel(channel);
  };

  const addCustomPin = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = customInput.trim();
    if (!raw) return;

    if (!isImageUrl(raw)) {
      setImageError('Enter an HTTP or HTTPS image URL or a path starting with /.');
      return;
    }

    setImageError('');
    setImages((prev) => [
      {
        id: `custom-${Date.now()}`,
        title: customTitle.trim() || 'Pinned Inspiration',
        url: raw,
        source: 'Custom Pin',
      },
      ...prev,
    ]);
    setCustomInput('');
    setCustomTitle('');
  };

  return (
    <section className="glass-card feed-card">
      <div className="feed-header">
        <div>
          <h2 className="card-title">Cozy Aesthetic Moodboard (Live Feed)</h2>
          <p className="card-sub">
            Refresh for new scenes or pin an image using its URL below.
          </p>
        </div>

        <div className="pill-row">
          {CURATED_CHANNELS.map((c) => (
            <button
              key={c.slug}
              className={`btn-glass ${channel === c.slug ? 'active' : ''}`}
              onClick={() => setChannel(c.slug)}
            >
              {c.label}
            </button>
          ))}
          <button className="btn-glass" onClick={handleRefresh}>
            <RefreshCw size={14} /> {loading ? 'Loading...' : 'Refresh Vibes'}
          </button>
        </div>
      </div>

      <form onSubmit={addCustomPin} className="pill-row">
        <input
          className="input-glass"
          style={{ flex: 1, minWidth: 220 }}
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          placeholder="Paste an image URL..."
        />
        <input
          className="input-glass"
          value={customTitle}
          onChange={(e) => setCustomTitle(e.target.value)}
          placeholder="Caption (optional)"
        />
        <button className="btn-primary" type="submit">
          <Plus size={15} /> Add to Board
        </button>
      </form>
      {imageError && <p className="card-sub" role="alert">{imageError}</p>}

      <div className="feed-grid">
        {images.map((item) => (
          <article key={item.id} className="feed-item">
            <img
              src={item.url}
              alt={item.title}
              loading="lazy"
              onError={() => {
                setImages((prev) => prev.filter((image) => image.id !== item.id));
                setImageError('Could not load the image. Try a direct image link.');
              }}
            />
            <div className="feed-item-meta" title={item.title}>
              {item.title} · {item.source}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
