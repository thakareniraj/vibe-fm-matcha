# Accessibility checklist

vibe-fm-matcha is a lo-fi listening room, ambient sound lab, and curated moodboard built with React, TypeScript, and Vite. Use this checklist when you change the interface.

## Keyboard and focus

- Every player and ambient control can be reached and used with the keyboard alone.
- Focus is visible on the matcha background in both light and dark scenes.
- Focus order follows the visual order, and dialogs return focus to the control that opened them.

## Sound and motion

1. Nothing plays sound until the user asks it to.
2. Volume controls have text labels, not only icons, and show the current level.
3. Animations respect the reduced motion preference, and ambient layers can be stopped without reloading.

## Text and contrast

- Track names, mood labels, and button text meet contrast guidance over the moodboard images.
- Images that carry meaning have alt text. Purely decorative images are hidden from assistive technology.
- The layout still works at 200 percent zoom and on a narrow phone screen.

## Before you ship

Test one full session with keyboard only, then with a screen reader, and note the browser and assistive technology versions in the pull request.
