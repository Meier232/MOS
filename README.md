# Minimal OS

A minimalist phone OS that runs in the browser as an installable PWA: lock screen, widgets, app store, browser, photos, camera, clock and music player. No build step, no dependencies.

## Files

- `index.html` the page
- `style.css` all styles (light and dark themes)
- `app.js` all behavior
- `manifest.webmanifest` PWA install info
- `sw.js` service worker for offline use
- `icons/` app icons

## Run locally

Service workers need http, not file://. From this folder:

    python3 -m http.server 8000

Then open http://localhost:8000.

## Deploy on GitHub Pages

1. Push these files to a GitHub repository.
2. Repository Settings > Pages > Deploy from a branch > `main` and `/ (root)`.
3. Open the Pages link on your phone, then use Share > Add to Home Screen (iOS) or Install app (Android/Chrome).

All paths are relative, so it works from a project URL like `username.github.io/minimal-os/`.

## Notes

- When you change any file, bump `CACHE` in `sw.js` (for example `minimal-os-v2`) so installed copies update.
- Photos and installed apps are saved in the browser's local storage. Music files last for the session only.
- Some websites block being opened inside another page, so they stay blank in the Browser app.
