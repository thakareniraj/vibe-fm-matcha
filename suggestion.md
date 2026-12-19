# Future Suggestions & Roadmap (`vibe.fm` — Matcha & Linen)

This file tracks recommended enhancements and architectural upgrades for future iterations.

---

## 1. Aesthetic Image Feed Upgrades (Pinterest & More)
- **Why Are.na is used right now:** Pinterest's official API v5 blocks direct browser requests (CORS) and requires OAuth2 + app review, so `src/lib/aestheticFeed.ts` uses **Are.na** (`api.are.na/v2/channels/...`) for zero-key, CORS-friendly curated moodboards plus manual URL pinning.
- **How to add live Pinterest boards later:**
  1. Add a lightweight serverless proxy (e.g., Vercel Edge Function, Cloudflare Worker, or Express endpoint `/api/pinterest?board=...`) that holds your Pinterest OAuth token securely.
  2. Or integrate the **Unsplash API** (`VITE_UNSPLASH_ACCESS_KEY`) for instant keyword search (`matcha`, `lo-fi`, `japanese cafe`, `cozy interior`).
- **Local persistence for pinned images:** Save user-pinned URLs in `localStorage` (or Supabase) so custom pins persist across page reloads.

---

## 2. Music Player Upgrades (Spotify + YouTube)
- **Spotify Web Playback SDK (Full In-Browser Playback):**
  - Currently `src/lib/spotify.ts` handles **OAuth PKCE** login and reads the user's `currently-playing` track.
  - Next step: Load `https://sdk.scdn.co/spotify-player.js` when a Spotify Premium user connects so `vibe.fm` registers as a native Spotify Connect device and can play/pause/skip playlists directly inside the browser.
  - Set `VITE_SPOTIFY_CLIENT_ID` in `.env` so visitors don't have to paste a Client ID manually.
- **YouTube Default Player Enhancements:**
  - Add a **curated playlist drawer** (Chillhop, Jazz Kissa, City Pop, Rainy Study) and **visible mini video / visualizer toggle** when users want to watch the YouTube stream.
  - Add a **master volume slider** that balances YouTube/Spotify volume against the Web Audio `Rain`, `Vinyl`, and `Warm Sub` layers.

---

## 3. Theme & Visual Polish
- **Multi-Theme Switcher (D1–D4):** Add a theme pill in the top bar so visitors can switch between **Matcha & Linen (D2)**, **Obsidian Aurora (D1)**, **Velvet Dusk (D3)**, and **Nordic Cobalt (D4)**.
- **Optional ASCII Mode Toggle:** Add a `[ASCII Mode]` toggle on the **Chill Bunny** and **Cinema Cat** cards to morph the photos into live audio-reactive ASCII art as an Easter egg!
- **Interactive Falling Sand / Toy Box:** Add a dedicated **Toys** tab with a Pomodoro-synced ambient mode, falling-sand canvas, and visitor guestbook.
