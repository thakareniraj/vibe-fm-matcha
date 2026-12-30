# Support

Thanks for using vibe.fm. This page explains where to look first and what to include when you need help.

## Start here

- For what the app does today, the live demo and how to run it locally, see the [README](README.md).
- For the YouTube login plan, see [docs/youtube-login-launch-plan.md](docs/youtube-login-launch-plan.md).
- For architectural notes, see [suggestion.md](suggestion.md).

## Before opening an issue

1. Try the live demo and note whether the problem also happens there, or only in a local run.
2. For a local run, start again with `npm install` and `npm run dev`, then open `http://localhost:5173`.
3. Note which part is affected: the Ambient Sound Lab, the YouTube player, the YouTube QR login relay or the moodboard.
4. Pasting YouTube links, the Sound Lab and the moodboard work with no extra setup. The QR login relay is optional and needs its own `.env` values and a second terminal running `npm run relay`.
5. Search the open and closed issues for the same message or behaviour.
6. Never paste your Google client secret, access tokens or the contents of your `.env` file into an issue.

## What to include

- Whether you used the live demo or a local run, and the commit if local.
- Your operating system, browser and version, and Node.js version for a local run.
- What you expected, what happened instead and the steps that reproduce it.
- For a YouTube problem, whether the link was a video or a playlist, without sharing private playlist links.
- For a moodboard problem, whether the image was pinned manually or came from an Are.na channel.
- A screenshot or short recording if the layout, theme or visualiser is part of the problem.
- Any browser console error exactly as shown, with secrets removed.

## Feature requests

Describe the listening workflow you want to improve and how you would know the feature is working. Check the roadmap in the README first, because hosted relay login, Spotify integration, player upgrades and themes are already planned directions.
