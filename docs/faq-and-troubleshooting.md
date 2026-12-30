# FAQ and troubleshooting

Common questions for Vibe FM Matcha, the lo-fi listening room, ambient sound lab and curated moodboard built with React, TypeScript and Vite.

## FAQ

### How do I run the project locally?

Install dependencies from the repository root, copy .env.example to a local environment file if the README asks for one, then start the Vite development server with the package script shown in package.json.

### Why does audio not start automatically?

Browsers usually block sound until the user interacts with the page. Click or tap a play control once, then check the site volume and the device output.

### Can I change the ambient mix?

Use the ambient sound controls in the listening room. If a layer seems missing, reset the mix and raise one layer at a time so overlapping sounds are easier to identify.

### Which browsers work best?

A current desktop or mobile browser with Web Audio support is recommended. If playback or layout looks wrong, note the browser and version in your report.

## Troubleshooting

### The development server fails to start

Confirm the Node version, remove stale local settings only if you know they are safe to regenerate, reinstall dependencies, and read the first Vite error. Check that the port is not already in use.

### A track or ambient sound does not play

Check the browser console for blocked media or network errors, confirm the asset path exists in public or the configured source, and test with browser extensions disabled.

### Sound plays but the visuals stutter

Close heavy tabs, reduce other GPU work, and test in a fresh browser profile. Note the device, browser and whether the problem follows a specific moodboard or animation.

### Environment values seem ignored

Restart the development server after editing local environment files. In Vite, client exposed variables must use the expected prefix, and secrets must never be committed.

### The production build fails

Run the TypeScript and Vite build steps separately if the scripts allow it, then fix the first error. Include the command and full error output in an issue.

## Reporting a problem

Include the commit, browser and version, device, steps to reproduce, expected behaviour, actual behaviour and any console errors. For audio issues, name the track or ambient layer involved.
