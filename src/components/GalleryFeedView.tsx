import { useEffect, useState } from 'react';
import { RefreshCw, Plus } from 'lucide-react';
import {
  AestheticImage,
  CURATED_CHANNELS,
  FALLBACK_IMAGES,
  fetchArenaChannel,
} from '../lib/aestheticFeed';

export function GalleryFeedView() {
  const [channel, setChannel] = useState(CURATED_CHANNELS[0].slug);
  const [images, setImages] = useState<AestheticImage[]>(FALLBACK_IMAGES);
  const [loading, setLoading] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [customTitle, setCustomTitle] = useState('');

  const loadChannel = async (slug: string) => {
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

    const isUrl = /^https?:\/\//i.test(raw) || raw.startsWith('/');
    if (!isUrl) return;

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
            Dynamically generated cozy, matcha, Japandi &amp; lo-fi visuals — refresh for new scenes or type any vibe below.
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
          placeholder="Type a cozy vibe (e.g. rainy Kyoto cafe) or paste image URL..."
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

      <div className="feed-grid">
        {images.map((item) => (
          <article key={item.id} className="feed-item">
            <img src={item.url} alt={item.title} loading="lazy" />
            <div className="feed-item-meta" title={item.title}>
              {item.title} · {item.source}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
