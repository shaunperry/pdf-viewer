# PDF Viewer SDK — MVP (Deliverable A)

An embeddable **PDF viewer/editor SDK** (React) plus a demo **host app** that
integrates it — inspired by the reference video where a viewer is launched from
a document/attachment list. Everything runs **client-side**; there is no backend.

## Quick start

```bash
cd A
npm install      # installs deps + generates sample PDFs (postinstall)
npm run dev      # starts the demo host at http://localhost:5173
```

Open the app, then click any **PDF** row (e.g. `AUXILIARYWATERLAW (1).pdf`) to
launch the viewer. `npm run build` produces a production build.

> `npm install` runs `scripts/gen-samples.mjs`, which writes three sample PDFs
> into `apps/demo-host/public/samples/` (a 29-page doc, a 4-page appendix for
> merge tests, and a 120-page `big.pdf`). No network or manual step needed.

## What's implemented

**Viewing & navigation**
- High-fidelity rendering via **PDF.js** with a selectable text layer
- Page navigation (prev/next, jump-to-page, `current / total`)
- Zoom in/out, **fit-to-width**, **fit-to-viewport**, live % readout
- **Continuous** scroll and **per-spread** modes
- Thumbnail rail for quick jump
- Progressive/range loading from URLs (PDF.js streams; the dev server serves
  HTTP range requests — verified `206 Partial Content`)

**Editing (document editor mode)**
- Dedicated editor toolbar + page grid
- Page **rotate**, **reorder** (drag & drop), **import/merge** another PDF,
  **extract** selected pages, delete pages
- **Export** the edited PDF and **save to local** (via **pdf-lib**)

**Printing**
- Print action (renders current document to a hidden iframe → browser print)

Edits are modeled as **deferred operations** on an immutable source and are only
serialized at export — see [architecture/docs/state-management.md](../architecture/docs/state-management.md).

## Project structure

```
A/
├── packages/pdf-viewer/     the SDK (reusable)
│   └── src/
│       ├── PdfViewer.tsx         public component
│       ├── index.ts             public API
│       ├── store.ts             Zustand store (document · view · edit ops)
│       ├── engine/              PdfEngine adapters
│       │   ├── pdfjsEngine.ts       rendering (PDF.js)
│       │   └── pdflibEngine.ts      editing/export (pdf-lib)
│       └── components/          Toolbar, ViewerCanvas, EditorGrid, …
└── apps/demo-host/          the client app that embeds the SDK
    └── src/                 AttachmentList (screenshot 1) → PdfViewer
```

## Using the SDK

```tsx
import { PdfViewer } from '@pdf-viewer/core';

<PdfViewer
  document={urlOrFileOrArrayBuffer}
  fileName="report.pdf"
  config={{ scrollMode: 'continuous', zoom: 1.25 }}
  onReady={(m) => console.log(m.pageCount)}
  onExport={(bytes) => save(bytes)}
  onError={(e) => report(e)}
/>
```

The host passes a document + config and listens to events; it never touches
PDF.js/pdf-lib directly. Full API in
[packages/pdf-viewer/src/types.ts](packages/pdf-viewer/src/types.ts).

## Tech stack

React 18 · TypeScript · Vite · PDF.js (render) · pdf-lib (edit/export) ·
Zustand (state) · npm workspaces.

## Notes & limitations

- **Bonus annotations** (redaction, text notes, signatures, bookmarks) are not
  implemented in this timebox — scoped as roadmap in
  [architecture/docs/tradeoffs-and-roadmap.md](../architecture/docs/tradeoffs-and-roadmap.md).
- Text layer is rendered for unrotated pages (keeps the overlay aligned); a
  rotated page still renders correctly, just without the selectable overlay.
- Sample PDFs are generated, not real-world scans, so text is synthetic.
