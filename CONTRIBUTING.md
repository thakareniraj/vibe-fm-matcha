# Contributing

Thanks for your interest in Vibe FM Matcha. Contributions that improve the listening room, ambient sound tools, documentation, or accessibility are welcome.

## Getting started

1. Fork the repository and clone your fork.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env` and add the values needed for the features you are testing. Never commit a real `.env` file or any API keys.
4. Start the development server with `npm run dev`.

## Making changes

- Create a branch with a short, descriptive name, such as `fix/player-volume` or `docs/setup-notes`.
- Keep each pull request focused on one change.
- Follow the existing React, TypeScript, and styling patterns in the codebase.
- Update the README or related documentation when your change affects setup or usage.

## Before opening a pull request

1. Run `npm run build` and confirm that it completes without errors.
2. Test the affected pages in a browser, including audio playback controls if you changed them.
3. Describe what changed, why it changed, and how you tested it in the pull request description.
4. Include screenshots for visible interface changes.

## Reporting problems

Open an issue with steps to reproduce the problem, your browser and operating system, and any relevant console errors. Please remove API keys and other secrets from logs and screenshots before posting them.
