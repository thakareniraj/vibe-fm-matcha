# Local development checklist

Use this checklist when setting up vibe.fm Matcha and Linen locally.

## Basic setup

1. Clone the repository and move into the project folder.
2. Run `npm install`.
3. Run `npm run dev` and open `http://localhost:5173`.
4. Paste a YouTube video or playlist URL into the dock and confirm playback starts.
5. Try the Ambient Sound Lab layers, including rain, vinyl crackle, and warm sub.
6. Open the moodboard and confirm the curated feed loads.

## Optional YouTube QR login

1. Copy `.env.example` to `.env`.
2. Fill in `GOOGLE_TV_CLIENT_ID` and `GOOGLE_TV_CLIENT_SECRET` from a Google Cloud TVs and Limited Input devices OAuth client.
3. Make sure YouTube Data API v3 is enabled for that project.
4. Start the relay in a second terminal with `npm run relay`.
5. Keep `.env` out of commits and screenshots.

## Before opening a pull request

- Run `npm run build` and fix any TypeScript or Vite errors.
- Test the player, sound layers, and moodboard at a mobile width as well as desktop.
- Describe any change to the relay, OAuth flow, or environment variables in the pull request.
