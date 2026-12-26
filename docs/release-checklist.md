# Release checklist

Use this checklist before publishing a Vibe FM Matcha release.

## Before tagging

- [ ] Confirm the version in `package.json` matches the intended release.
- [ ] Run `npm run build` and fix any TypeScript or bundling errors.
- [ ] Check the YouTube player, playback controls and track changes.
- [ ] Test the ambient sound lab, moodboard and focus controls on desktop and mobile widths.
- [ ] Confirm the matcha cafe scenes, artwork and QR relay flow load without broken assets.

## After publishing

- [ ] Open the deployed site and complete one full listening session.
- [ ] Verify the live URL in `README.md` still points to the current deployment.
- [ ] Publish release notes for user visible changes.
