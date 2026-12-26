# Contributing to vibe-fm-matcha

Thanks for helping with vibe-fm-matcha, a lo-fi listening room, ambient
sound lab and curated moodboard built with React, TypeScript and Vite.
Small, focused changes are the easiest to review.

## Before you start

- Look through the open issues. If one matches what you want to do, leave a
  comment saying you would like to take it.
- For a new feature or a visual change, open an issue first so the direction
  can be agreed before you spend time on it.
- Found a bug? Open an issue with steps to reproduce it, your browser, and a
  screenshot if it is a display problem.

## Set up your copy

You need Node.js and npm. The project uses Vite 6, React 19 and
TypeScript 5, so use a current Node.js LTS release.

1. Fork this repository and clone your fork.
2. Create a branch from `feat/matcha-linen-site`, for example
   `fix-ambient-volume`.
3. Install dependencies:

   ```bash
   npm install
   ```

4. If you need local configuration, copy `.env.example` to `.env` and fill
   in your own values. Never commit `.env` or any API keys.

## Run it locally

```bash
npm run dev
```

This starts the Vite dev server. Open the local address it prints.

If your change touches the relay in `server/`, run it in a second terminal:

```bash
npm run relay
```

## Check your change

There is no test script yet, so the production build is the main check. It
runs the TypeScript compiler first, then Vite:

```bash
npm run build
```

Please make sure `npm run build` passes before opening a pull request, and
click through the parts of the room you changed in the dev server. For
visual changes, take a before and after screenshot.

To preview the production build locally:

```bash
npm run preview
```

## Where things live

| Path | What is in it |
| --- | --- |
| `src/` | React components, styles and app logic |
| `server/` | The relay server started by `npm run relay` |
| `public/` | Static assets served as they are |
| `docs/` | Project notes and documentation |
| `index.html` | Vite entry page |

## Style

- Match the style of the file you are editing. TypeScript is strict, so keep
  types explicit where the surrounding code does.
- Keep each pull request to one change.
- Do not commit `node_modules/`, `dist/`, `.env` or editor files.
- If you add a dependency, say why in the pull request and commit the
  updated `package-lock.json` with it.

## Open a pull request

1. Push your branch to your fork.
2. Open a pull request against `feat/matcha-linen-site` and fill in the
   template: what changed, how you tested it, and screenshots for visual
   changes.
3. Link the issue it fixes, for example `Closes #8`.

That is it. If anything here is unclear, open an issue and ask.
