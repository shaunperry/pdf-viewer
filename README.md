# PDF Viewer SDK

An embeddable **PDF viewer/editor SDK** (React + TypeScript) plus a demo **host
app** that integrates it — inspired by the reference video where a viewer is
launched from a document/attachment list. Fully **client-side**, no backend.

## Quick start

```bash
cd mvp
npm install      # installs deps + generates sample PDFs
npm run dev      # → http://localhost:5173
```

Click any **PDF** row (e.g. `AUXILIARYWATERLAW (1).pdf`) to open the viewer.

## Repository layout

Folders use descriptive names; the mapping to the brief's required **A / B / C**
is noted below.

| Folder | Contents | Brief |
|---|---|---|
| [`mvp/`](./mvp/) | Working MVP — the SDK (`packages/pdf-viewer`) + demo host (`apps/demo-host`) | **A** |
| [`architecture/`](./architecture/) | Architecture & design docs (diagram, state, tradeoffs, roadmap) | **B** |
| [`ai-log/`](./ai-log/) | Plan, "what I changed from AI output", and validation write-up | **C** |

## Features

- **View & navigate** — high-fidelity PDF.js rendering + text layer, page nav,
  zoom (in/out, fit-to-width, fit-to-viewport), continuous & per-spread scroll,
  thumbnail rail, progressive/range loading.
- **Edit** — rotate, reorder (drag & drop), import/merge, extract, delete pages.
- **Export & print** — export edited PDF and save to local (pdf-lib); browser print.

See [`mvp/README.md`](./mvp/README.md) for the SDK API and details, and
[`architecture/docs/`](./architecture/docs/) for the design.

## Tech stack

React 18 · TypeScript · Vite · PDF.js (render) · pdf-lib (edit/export) ·
Zustand · npm workspaces.

## Notes

- Built with **Claude Code** (the brief's Cursor requirement was waived by
  agreement); see [`ai-log/`](./ai-log/).
- Bonus WASM annotations (redaction/text/signatures/bookmarks) are scoped as
  roadmap, not implemented — see
  [`architecture/docs/tradeoffs-and-roadmap.md`](./architecture/docs/tradeoffs-and-roadmap.md).
