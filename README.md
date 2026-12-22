# vibe.fm — Matcha & Linen

An aesthetic lo-fi listening room, ambient sound lab, and curated moodboard built with React, TypeScript, and Vite.

**Live Demo:** https://thakareniraj.github.io/vibe-fm-matcha/

---

## What It Does Today

- **Ambient Sound Lab:** Layer Web Audio ambient soundscapes (rain, vinyl crackle, warm sub) while you work or study.
- **YouTube Player:** Paste any YouTube video or playlist URL to play it directly in the dock.
- **YouTube QR Login (Local Relay):** Scan a QR code to connect your YouTube account and browse your own playlists using Google's Device Code flow (`server/relay.mjs`).
- **Aesthetic Moodboard:** Curated visual feed powered by Are.na channels plus manual image pinning.

---

## Vision & Roadmap

We're building **vibe.fm** into a calm, open-source focus & music space. Key directions we're heading:

1. **Hosted Relay & Public YouTube Login**
   - Move `server/relay.mjs` to serverless functions and complete Google OAuth verification so any visitor can use QR login on the live site (see [`docs/youtube-login-launch-plan.md`](docs/youtube-login-launch-plan.md)).
2. **Spotify Integration**
   - Replace the "Coming soon" placeholder with full Spotify Web Playback SDK support and OAuth PKCE.
3. **Player & Audio Upgrades**
   - Curated playlist drawer (Chillhop, Jazz Kissa, City Pop, Rainy Study).
   - Master volume mixer balancing YouTube/Spotify playback against ambient sound layers.
   - Optional mini video / audio-reactive visualizer toggle.
4. **Themes & Interactive Toys**
   - Multi-theme switcher (Matcha & Linen, Obsidian Aurora, Velvet Dusk, Nordic Cobalt).
   - Pomodoro-synced ambient mode, interactive toys, and persistent moodboard pins (`localStorage`).

See [`suggestion.md`](suggestion.md) for more architectural notes.

---

## Run Locally

```bash
git clone https://github.com/thakareniraj/vibe-fm-matcha.git
cd vibe-fm-matcha
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`. Pasting YouTube links, the Sound Lab, and the Moodboard work with no extra setup.

### Optional: YouTube QR Login Relay

To test YouTube QR login locally:

1. Copy `.env.example` to `.env` and fill in `GOOGLE_TV_CLIENT_ID` and `GOOGLE_TV_CLIENT_SECRET` (from a Google Cloud **TVs and Limited Input devices** OAuth client with **YouTube Data API v3** enabled).
2. Start the relay in a second terminal:
   ```bash
   npm run relay
   ```

---

## Contributing

Contributions are very welcome!

1. Check the **Issues** tab for open tasks (look for `good first issue` or `help wanted`), or open a new issue to propose an idea.
2. Fork the repo and create a feature branch (`git checkout -b feat/your-feature`).
3. Make your changes and verify `npm run build` passes.
4. Open a Pull Request describing what you changed.

---

## License

[MIT](LICENSE)
