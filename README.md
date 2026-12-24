# ATLASCEND Kinesiology (BETA v0.4.1)

[更新履歴 / Release notes](release-notes.html)

**On the Shoulders of Giants. Beyond the Atlas.**

巨人の肩に立ち、知の地図のその先へ。

ATLASCEND Kinesiology is a browser-based 3D teaching tool for exploring human anatomy and kinesiology. It is intended for students and educators in free, non-commercial teaching and independent study.

## What the application does

- **Mode 1 — Anatomy:** explore the whole body or focus on a selected region, then show or hide individual structures.
- **Mode 2 — Joint Kinesiology:** inspect selected joint positions and illustrative movement of bones, muscles, ligaments, and cartilage.
- **Browser-based:** runs on desktop and mobile browsers and can be added to a device home screen. The 3D anatomy models are fetched from a pinned upstream revision, so an internet connection is required.

This is a beta educational visualization. It does not calculate measured muscle force or tissue strain and is not a clinical assessment, diagnostic, or treatment tool.

## Distribution and access

The published site has no sign-in or class-level access control. Anyone with its URL may be able to open it; `noindex` settings do not make it private. The preferred audience is students and educators, while actual access follows the hosting configuration.

The original application code, original teaching material, and ATLASCEND branding are not offered under an open-source or general reuse license. Their public visibility does not grant permission to modify, republish, redistribute, or reuse those original portions. Third-party components keep their own licenses; see the credits and notices.

See [LICENSE.md](LICENSE.md) for the rights by component, [TERMS_OF_USE.md](TERMS_OF_USE.md) for the purpose and conditions of use, and [CREDITS_AND_LICENSES.md](CREDITS_AND_LICENSES.md) for source, changes, and third-party notices. The user-facing [Credits & use page](credits.html) is included in the app.

## Anatomy model sources

The app fetches only `skeletal.glb`, `joints.glb`, and `muscular.glb` from the pinned `nqwrc/3d-anatomy` revision in [`config/model-assets.js`](config/model-assets.js). It checks file size and SHA-256 before loading. The full upstream model collection has additional components and restrictions; its other models are not requested by this application. `assets/ankle-motion/` contains ankle trajectories derived from the selected models and carries its own source notice.

## Run locally

Install Node.js, run `npm ci`, then start the local server:

```powershell
npm run serve
```

Open <http://127.0.0.1:8080/>. Do not open `index.html` directly as a `file://` URL; the browser must serve it over HTTP or HTTPS for module loading and model verification.

## Build the student site

Run `npm run build:student`. It prepares `dist/student-site/`. Deploy the contents of that folder together at the site root. Keep the credits page and all license/notice files with the application. The models are fetched from upstream at runtime; do not add the complete upstream model library to the package without reviewing its separate licenses.

## Project and release notes

This is the `kharuyama-lab/kinesiology-atlas` project. The public release and local development sources are distinct from the separate Brain and Hip projects. Past implementation and verification notes are under `docs/`; they are historical records and do not replace the current license files.
