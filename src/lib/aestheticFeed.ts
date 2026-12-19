// Aesthetic Moodboard Feed:
// Fetches live public channels from Are.na (open designer alternative to Pinterest)
// and falls back to curated, zero-rate-limit Unsplash photography per mood.

export interface AestheticImage {
  id: string;
  title: string;
  url: string;
  source: string;
}

export interface CuratedMood {
  slug: string;
  label: string;
  /** Optional public Are.na channel slug. Leave unset to use the curated photos only (no network call). */
  arenaSlug?: string;
  photos: AestheticImage[];
}

export const CURATED_CHANNELS: CuratedMood[] = [
  {
    slug: 'matcha-calm',
    label: 'Matcha & Calm',
    photos: [
      {
        id: 'm1',
        title: 'Morning Matcha Ritual',
        url: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80',
        source: 'Matcha & Calm',
      },
      {
        id: 'm2',
        title: 'Sunlit Tea Corner',
        url: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80',
        source: 'Matcha & Calm',
      },
      {
        id: 'm3',
        title: 'Oat Linen & Sage',
        url: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=800&q=80',
        source: 'Matcha & Calm',
      },
      {
        id: 'm4',
        title: 'Quiet Greenhouse Cafe',
        url: 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=800&q=80',
        source: 'Matcha & Calm',
      },
      {
        id: 'm5',
        title: 'Warm Ceramic Pour',
        url: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80',
        source: 'Matcha & Calm',
      },
      {
        id: 'm6',
        title: 'Afternoon Journaling',
        url: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80',
        source: 'Matcha & Calm',
      },
    ],
  },
  {
    slug: 'japandi-spaces',
    label: 'Japandi Spaces',
    photos: [
      {
        id: 'j1',
        title: 'Warm Japandi Living',
        url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80',
        source: 'Japandi Spaces',
      },
      {
        id: 'j2',
        title: 'Tatami Sunroom',
        url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
        source: 'Japandi Spaces',
      },
      {
        id: 'j3',
        title: 'Linen Bedroom Sanctuary',
        url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
        source: 'Japandi Spaces',
      },
      {
        id: 'j4',
        title: 'Minimalist Coffee Bar',
        url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
        source: 'Japandi Spaces',
      },
      {
        id: 'j5',
        title: 'Akari Glow Evening',
        url: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=800&q=80',
        source: 'Japandi Spaces',
      },
      {
        id: 'j6',
        title: 'Timber & Calm',
        url: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80',
        source: 'Japandi Spaces',
      },
    ],
  },
  {
    slug: 'lofi-rain',
    label: 'Lo-Fi & Rain',
    photos: [
      {
        id: 'l1',
        title: 'Midnight Vinyl Session',
        url: 'https://images.unsplash.com/photo-1461784121038-f088ca1e7714?auto=format&fit=crop&w=800&q=80',
        source: 'Lo-Fi & Rain',
      },
      {
        id: 'l2',
        title: 'Rainy Window Study',
        url: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=800&q=80',
        source: 'Lo-Fi & Rain',
      },
      {
        id: 'l3',
        title: 'Rainy Cafe Booth',
        url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
        source: 'Lo-Fi & Rain',
      },
      {
        id: 'l4',
        title: 'Late Night Synth Desk',
        url: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=800&q=80',
        source: 'Lo-Fi & Rain',
      },
      {
        id: 'l5',
        title: 'Puddles & Neon Calm',
        url: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=800&q=80',
        source: 'Lo-Fi & Rain',
      },
      {
        id: 'l6',
        title: 'Warm Headphones',
        url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        source: 'Lo-Fi & Rain',
      },
    ],
  },
];

export const FALLBACK_IMAGES: AestheticImage[] = CURATED_CHANNELS[0].photos;

export async function fetchArenaChannel(slug: string): Promise<AestheticImage[]> {
  const mood = CURATED_CHANNELS.find((c) => c.slug === slug) || CURATED_CHANNELS[0];
  // The channel slugs we guessed earlier don't exist (404), so only call Are.na for a verified one
  if (!mood.arenaSlug) return mood.photos;
  try {
    const res = await fetch(`https://api.are.na/v2/channels/${encodeURIComponent(mood.arenaSlug)}?per=8`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const contents = Array.isArray(data.contents) ? data.contents : [];
    const images: AestheticImage[] = contents
      .filter((b: { class?: string; image?: { display?: { url?: string } } }) => b.class === 'Image' && b.image?.display?.url)
      .slice(0, 6)
      .map((b: { id: number; title?: string; image: { display: { url: string } } }) => ({
        id: String(b.id),
        title: b.title || mood.label,
        url: b.image.display.url,
        source: `Are.na / ${mood.label}`,
      }));
    return images.length >= 3 ? images : mood.photos;
  } catch {
    return mood.photos;
  }
}
