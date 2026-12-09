# Drainage Field Book

An offline field form for roadside drainage assessments, built as an installable Progressive Web App (PWA). It's a single page with no server, no account and no tracking.

- **Four sheets:**
  - Road drainage (per segment)
  - Culvert inventory
  - Outfall checklist (15 items)
  - Photo log
- **Phone features:** photos from the camera or gallery, numbered automatically and logged. GPS fix or typed coordinates. Two site names, editable under *Export & setup*.
- **Storage:** all data stays on the device in IndexedDB. Nothing is uploaded.
- **Export:**
  - CSV for each sheet or combined
  - JSON backup with full-size photos (it can be imported again)
  - printable HTML report
  - on phones that support it, share the files via the share sheet

## Install on Android (Chrome)
1. Open the app's URL in Chrome while you have a signal.
2. Tap the **⋮** menu, then **Install app**. Older Chrome versions call it **Add to Home screen**.
3. Open it from the home-screen icon. It runs full-screen and works offline after the first visit.

On iPhone, open the URL in Safari, tap **Share**, then **Add to Home Screen**.

## Good practice
- Export a JSON backup at the end of each site. Uninstalling the app or clearing Chrome's site data deletes the records on the phone.
- After an update is published, open the app once with a signal so it picks up the new version.

## Files
- `index.html`: the app (self-contained HTML, CSS and JS)
- `manifest.webmanifest`: install metadata
- `sw.js`: service worker that caches the app for offline use. Bump `VERSION` when any file changes.
- `icons/`: app icons (192, 512, maskable 512)
