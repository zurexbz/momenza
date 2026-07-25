# Memory Mosaic

Memory Mosaic is a privacy-friendly browser photo booth. Capture three or four frames, solve an adaptive sliding puzzle, decorate the result, and export a high-resolution keepsake. The complete demo works without a camera.

## Highlights

- Camera capture with MediaPipe hand tracking plus touch, mouse, keyboard, and on-screen alternatives
- Solvable 2×2, 3×3, and 4×4 sliding puzzles with explainable next-round recommendations
- Layered captions, dates, moods, stickers, shapes, freehand drawing, and optional voice notes
- High-resolution PNG, square, and printable strip exports using the Canvas API
- Device-local IndexedDB project archive and a live privacy dashboard
- PWA manifest, offline shell caching, high-contrast mode, reduced-motion support, and responsive layouts

Photos and recordings are not uploaded. Camera, puzzle, editing, persistence, and export work remain separated in `app/lib` and stage components.

## Requirements

- Node.js 22.13 or newer

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by the development server.

## Verify

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:e2e
npm run build
```

The end-to-end test uses the installed Microsoft Edge channel on Windows. On other platforms, Playwright uses its configured default browser.
