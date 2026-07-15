# PDF Viewer SDK

An embeddable **PDF viewer/editor SDK** (React + TypeScript) plus a demo **host
app** that integrates it — inspired by the reference video where a viewer is
launched from a document/attachment list. Fully **client-side**, no backend.

## Quick start

```bash
cd A
npm install      # installs deps + generates sample PDFs
npm run dev      # → http://localhost:5173
```

Click any **PDF** row (e.g. `AUXILIARYWATERLAW (1).pdf`) to open the viewer.

## Repository layout

The three top-level folders follow the brief's required **A / B / C** structure.

| Folder | Contents | Brief |
|---|---|---|
| [`A/`](./A/) | Working MVP — the SDK (`packages/pdf-viewer`) + demo host (`apps/demo-host`) | **A** |
| [`B/`](./B/) | Architecture & design docs (diagram, state, tradeoffs, roadmap) | **B** |
| [`C/`](./C/) | Plan, "what I changed from AI output", and validation write-up | **C** |

## Features

- **View & navigate** — high-fidelity PDF.js rendering + text layer, page nav,
  zoom (in/out, fit-to-width, fit-to-viewport), continuous & per-spread scroll,
  thumbnail rail, progressive/range loading.
- **Edit** — rotate, reorder (drag & drop), import/merge, extract, delete pages.
- **Export & print** — export edited PDF and save to local (pdf-lib); browser print.

See [`A/README.md`](./A/README.md) for the SDK API and details, and
[`B/docs/`](./B/docs/) for the design.

## Tech stack

React 18 · TypeScript · Vite · PDF.js (render) · pdf-lib (edit/export) ·
Zustand · npm workspaces.

## Notes

- Built with **Claude Code** (the brief's Cursor requirement was waived by
  agreement); see [`C/`](./C/).
- Bonus WASM annotations (redaction/text/signatures/bookmarks) are scoped as
  roadmap, not implemented — see
  [`B/docs/tradeoffs-and-roadmap.md`](./B/docs/tradeoffs-and-roadmap.md).
