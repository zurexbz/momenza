# Momenza

Momenza is a privacy-friendly browser photo playground: **Snap it. Play it. Keep it.** Capture three or four frames in Momenza Cam, solve a 3×3, 4×4, or 5×5 Puzzle Rush, decorate and filter the result in Remix Studio and Vibe Lab, then export a high-resolution keepsake. The complete demo works without a camera.

## Highlights

- Momenza Cam capture with MediaPipe hand tracking plus touch, mouse, keyboard, and on-screen alternatives
- Vibe Check live calibration across pinch, open-palm, and movement-range steps
- Solvable 3×3, 4×4, and 5×5 sliding puzzles with explainable next-round recommendations
- Canonical photo reordering via drag-and-drop, touch selection, keyboard-friendly buttons, and undo
- Layered captions, dates, moods, stickers, shapes, freehand drawing, Vibe Lab filters, and optional voice notes
- High-resolution PNG, square, and printable strip exports using the Canvas API
- Device-local Moment Vault and a live Privacy Hub
- PWA manifest, offline shell caching, high-contrast mode, reduced-motion support, and responsive layouts

Photos and recordings are not uploaded. The IndexedDB database retains its original internal name so projects saved before the Momenza rebrand remain available.

## Requirements

- Node.js 22.13 or newer

## Run locally

```bash
npm install
npm run dev
```

## Verify

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:e2e
npm run build
```
