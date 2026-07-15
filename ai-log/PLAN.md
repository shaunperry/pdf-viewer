# PDF Viewer SDK — Build Plan

> **Status:** Finalized plan, pre-build.
> **Timebox:** 2–3 human hours. Priority: a clean MVP of the four required categories over breadth.
> **Decisions locked:** Build in Claude Code (Cursor requirement waived by owner) · React + TypeScript + Vite · Viewer-first, annotations as stretch.

---

## 1. Goal

Build a **PDF viewer SDK** — a reusable, embeddable viewer/editor component — plus a small **demo host app** that integrates it, mirroring the reference video where the viewer is launched from a document-management screen. The SDK is the product; the host proves the integration story.

---

## 2. What the reference shows (inferred requirements)

The video is incomplete, so we infer from the three stills:

| Frame | What it is | What we learn |
|---|---|---|
| **Screenshot 1** | Host app: "Attachment – Main" file table (Name / Format / Uploaded On / Uploaded By / Action), buttons S-scan · Download All · Add Tab | The SDK is **embedded in a client app** and launched by clicking a file row. |
| **Screenshot 2** | Viewer, **view mode**: Edit · bookmark · print · download · `‹ 1 ›` · `1/29` · thumbnails · zoom−/+ · 125% · rotate↺↻; a **yellow highlight/redaction** on the page | Core viewing + navigation + zoom + rotate; annotations exist in the product. |
| **Screenshot 3** | Viewer, **edit mode**: grid/thumbnail view · print · download · edit · rotate · **import/upload** · page nav · zoom | A distinct **document-editor mode** with page-manipulation tools. |

**Inferred requirement statements** (documented in deliverable B):
1. Viewer opens over a host document list; host passes a document reference in, gets events back.
2. Two explicit modes: **View** and **Edit**, with different toolbars.
3. Large documents are expected (`big.pdf` appears in the list) → fast/progressive loading matters.
4. Annotation/redaction is part of the product surface (yellow highlight).

---

## 3. Tech stack & rationale

| Concern | Choice | Why |
|---|---|---|
| Framework | **React + TypeScript + Vite** | Natural fit for an embeddable component + demo host; `npm run dev` works instantly (deliverable D). |
| Rendering / text layer | **PDF.js** (`pdfjs-dist`) | Mature, high-fidelity, text selection, worker-based, supports **range/linearized** loading. Uses WASM internally for image codecs (honest partial WASM story). |
| Structural editing + export | **pdf-lib** | Pure-JS rotate / reorder / merge / extract / save. Reliable within the timebox. |
| Print | **Browser print** | Requirement explicitly allows it. |
| State | **Zustand** (inside the SDK) | Small, unopinionated; keeps host decoupled. |
| Monorepo | **npm workspaces** | Clean SDK ↔ host separation without extra tooling. |

**Engine adapter** — PDF.js and pdf-lib sit behind a single `PdfEngine` interface so the backend is swappable (e.g. to a WASM-native engine later). This is both good design and the centerpiece tradeoff in doc B.

---

## 4. Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Demo Host App  (apps/demo-host)                         │
│  Attachment list (screenshot 1) → click row → open       │
│     mounts  <PdfViewer document={ref} config onEvent/>   │
└───────────────────────────┬─────────────────────────────┘
                            │ props in / events out
┌───────────────────────────▼─────────────────────────────┐
│  PDF Viewer SDK  (packages/pdf-viewer)                   │
│                                                          │
│   ┌── Toolbar (View mode ⇄ Edit mode) ──────────────┐   │
│   │                                                  │   │
│   ├── Viewer core ──────────┐   ┌── Editor core ─────┤   │
│   │  render · nav · zoom    │   │  rotate · reorder  │   │
│   │  scroll modes · thumbs  │   │  merge · extract   │   │
│   │  text layer             │   │  export/save       │   │
│   └────────────┬────────────┘   └─────────┬──────────┘   │
│                │                           │              │
│   ┌────────────▼───────────────────────────▼──────────┐  │
│   │  Store (Zustand): document · view · edit ops       │  │
│   └────────────┬───────────────────────────┬──────────┘  │
│                │                           │              │
│   ┌────────────▼───────────┐   ┌───────────▼──────────┐  │
│   │  PdfEngine adapter      │   │  PdfEngine adapter    │  │
│   │  → PDF.js (render)      │   │  → pdf-lib (edit)     │  │
│   └─────────────────────────┘   └───────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## 5. Repo structure (deliverable D)

Folders use descriptive names; the mapping to the brief's required A/B/C is noted inline.

```
/                      repo root
├── mvp/               MVP CODE                         (brief: "A")
│   ├── package.json          (npm workspaces root)
│   ├── README.md             (setup + `npm install && npm run dev`)
│   ├── packages/
│   │   └── pdf-viewer/        the SDK
│   │       ├── src/
│   │       │   ├── PdfViewer.tsx        public component
│   │       │   ├── engine/              PdfEngine interface + adapters
│   │       │   │   ├── types.ts
│   │       │   │   ├── pdfjsEngine.ts   render/nav/zoom
│   │       │   │   └── pdflibEngine.ts  edit/export
│   │       │   ├── store.ts             Zustand store
│   │       │   ├── components/          Toolbar, ViewerCanvas, ThumbnailRail…
│   │       │   └── index.ts             public API exports
│   │       └── package.json
│   └── apps/
│       └── demo-host/         attachment-list host embedding the SDK
├── architecture/      ARCHITECTURE & DESIGN            (brief: "B")
│   └── docs/                  diagram · state model · tradeoffs · roadmap
└── ai-log/            AI USAGE LOG                     (brief: "C")
    ├── PLAN.md                this plan
    ├── changes-from-ai.md     "what I changed from AI output and why"
    └── validation.md          "how I validated correctness"
```

---

## 6. Feature breakdown & acceptance criteria

Each maps to a requirement line; ✅ = target for MVP, 🟡 = stretch.

### 6.1 Viewing & Navigation ✅
- **Render** PDF pages to canvas with PDF.js text layer overlay.
- **Page nav** — prev/next, jump-to-page input, `current / total` display.
- **Zoom** — in / out, **fit-to-width**, **fit-to-viewport**, explicit % readout.
- **Scroll modes** — **continuous** (vertical stream) vs **per-spread** (one page/spread at a time).
- **Thumbnail rail** for quick jump.
- 🟡 **Linearized/progressive loading** — enable PDF.js range requests; demo with a large PDF. *Caveat:* dev server range support is limited → document behavior + fallback.

**Accept:** open a 29-page PDF; navigate, zoom to fit-width and fit-viewport, toggle scroll modes, jump via thumbnail.

### 6.2 Editing / Document Editor ✅
- **Edit mode** toggle with its own toolbar (screenshot 3).
- **Rotate** page(s) 90°.
- **Reorder** pages (drag in thumbnail grid).
- **Import / merge** another PDF into the current doc.
- **Extract** selected pages into a new doc.

**Accept:** rotate a page, reorder two pages, merge a second PDF, extract a page range — all reflected in the preview.

### 6.3 Printing ✅
- **Print** action → browser print of the current document.

**Accept:** print dialog opens with the document.

### 6.4 Export & Conversion ✅
- **Export** with operations applied (kept pages, merged imports, rotations).
- **Save to local** (download the resulting bytes).

**Accept:** apply edits, export, reopen the downloaded file → edits persisted.

### 6.5 Bonus (WASM-gated) 🟡
- **Highlight/redaction** rectangle annotation (matches yellow block).
- **Bookmarks** read/write.
- *(Not attempting: signatures/form widgets, WASM-native engine.)*

---

## 7. SDK public API (design for doc B)

```ts
<PdfViewer
  document={File | ArrayBuffer | string /* url */}
  config={{
    initialMode?: 'view' | 'edit',
    scrollMode?: 'continuous' | 'spread',
    zoom?: number | 'fit-width' | 'fit-viewport',
    toolbar?: Partial<ToolbarConfig>,   // show/hide actions
  }}
  onReady={(meta) => void}
  onPageChange={(page: number) => void}
  onExport={(bytes: Uint8Array) => void}
  onError={(err: Error) => void}
/>
```

Host stays decoupled: it hands in a document + config and listens to events; it never touches PDF.js/pdf-lib directly.

---

## 8. State management

| Slice | Fields | Owner |
|---|---|---|
| **document** | source, page count, page order[], per-page rotation{}, pending ops | SDK store |
| **view** | current page, zoom (value or mode), scroll mode, mode (view/edit) | SDK store |
| **host↔SDK** | props in (`document`, `config`); events out (`onReady/onPageChange/onExport/onError`) | boundary |

Rendering reads from PDF.js; edits accumulate as ops and are **committed via pdf-lib only on export** (source PDF stays immutable during a session).

---

## 9. Build phases & task checklist (~2.5 hr)

- [ ] **P0 · Scaffold (~20m)** — npm workspaces, Vite + TS, SDK/host wiring, sample PDF loads end-to-end.
- [ ] **P1 · Viewer (~50m)** — render + text layer, page nav, zoom (in/out/fit-width/fit-viewport), scroll modes, thumbnail rail.
- [ ] **P2 · Editor (~40m)** — edit-mode toolbar, rotate, reorder, import/merge, extract, export + save-local via pdf-lib.
- [ ] **P3 · Print + host (~20m)** — print action; attachment-list host embedding the viewer.
- [ ] **P4 · Docs (~20m)** — A README, B ARCHITECTURE.md, C logs.
- [ ] **P5 · Stretch (leftover)** — highlight annotation, bookmarks, linearized-loading demo.

---

## 10. Key tradeoffs (for doc B)

1. **PDF.js + pdf-lib (two libs) vs. one WASM engine** — chose two mature libs for reliability within the timebox; adapter keeps a WASM swap open. Cost: rendering and editing use different representations, reconciled at export.
2. **Edits as deferred ops vs. live mutation** — deferred keeps source immutable and export deterministic; cost: preview must simulate ops.
3. **Client-only vs. server** — fully client-side (privacy, zero backend, easy demo); cost: true linearized range loading needs a range-capable server, so it's demoed/documented, not productionized.
4. **Faithful host clone vs. minimal host** — minimal-but-recognizable host so effort concentrates on the SDK.

---

## 11. Risks & mitigations

| Risk | Mitigation |
|---|---|
| PDF.js worker/Vite config friction | Use documented `pdfjs-dist` worker setup; verify in P0. |
| Range requests unsupported on dev server | Document behavior; ship a fast normal load + note the linearization path. |
| Timebox overrun | Phases are ordered by requirement priority; stretch is last and droppable. |
| Editor ↔ viewer state drift | Single store; export always re-derives from committed ops. |

---

## 12. "If I had one more day" (roadmap, for doc B)

1. Swap in a WASM-native engine (MuPDF/PDFium) behind the adapter for higher fidelity + native annotations.
2. Full annotation suite: text notes, signatures, form widgets.
3. Real linearized streaming via a range-request-capable server + web worker prefetch.
4. Bookmarks/outline read + write with a sidebar.
5. Accessibility pass: keyboard nav, ARIA on toolbar, screen-reader page announcements.
6. Virtualized page rendering for very large docs (render window + recycling).
7. Undo/redo stack for edit operations.
8. Unit/integration tests around the engine adapter and export correctness.

---

## 13. Validation approach (deliverable C)

- **Manual E2E per feature** against the acceptance criteria in §6.
- **Export round-trip:** apply edits → export → reopen the downloaded file → confirm edits persisted.
- **Cross-file:** test on a small text PDF, a scanned/image PDF, and a large multi-page PDF.
- Notes captured in `ai-log/validation.md`.

---

## 14. Deliverables checklist

- [ ] **A** — working MVP, `npm install && npm run dev` runs.
- [ ] **B** — ARCHITECTURE.md: diagram, state model, tradeoffs, 1-more-day roadmap.
- [ ] **C** — plan (this file), AI-usage log, changes-from-AI, validation notes.
- [ ] **D** — GitHub repo with the three folders (`mvp/`, `architecture/`, `ai-log/`, mapping to the brief's A/B/C) + README setup instructions.
