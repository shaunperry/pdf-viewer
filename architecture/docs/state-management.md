# State Management — What state exists, and where

## 1. Principle

State is intentionally minimal and lives in **one Zustand store inside the SDK**. The host stays fully decoupled: it passes props in and receives events out, and it never owns viewer/editor state. This keeps the SDK embeddable in any host without state-management assumptions leaking across the boundary.

## 2. State slices

| Slice | Fields | Lives in | Notes |
|---|---|---|---|
| **document** | `source` (bytes/url), `pageCount`, `pageOrder[]`, `rotation{}` (per-page degrees), `pendingOps[]` | SDK store | The loaded document plus accumulated, uncommitted edits. |
| **view** | `currentPage`, `zoom` (number \| `fit-width` \| `fit-viewport`), `scrollMode` (`continuous` \| `spread`), `mode` (`view` \| `edit`) | SDK store | Pure UI/navigation state; no document mutation. |
| **boundary** | in: `document`, `config` · out: `onReady`, `onPageChange`, `onExport`, `onError` | Host ↔ SDK contract | The only state the host sees. |

### Ephemeral / non-store state
Transient rendering artifacts (canvas refs, in-flight render promises, PDF.js page proxies) are **not** in the store — they're component-local or cached in the engine adapter. Only state that multiple modules must agree on lives in the store.

## 3. The deferred-edits model (key decision)

The source PDF is treated as **immutable** for the lifetime of a session.

- Rotate / reorder / merge / extract do **not** rewrite the PDF. They append descriptive operations to `pendingOps` (and update `pageOrder` / `rotation` for preview).
- The **viewer previews** the effect of pending ops (e.g. renders a page rotated, shows reordered thumbnails) without touching source bytes.
- On **export**, the pdf-lib adapter replays the committed ops against the source to produce final bytes.

Why this matters:
- **Deterministic export** — the output is a pure function of (source, ops).
- **Cheap edits** — no per-edit re-serialization of the whole PDF.
- **Natural undo/redo** — an ops list is trivially reversible (roadmap item).
- **Safe** — an edit can never corrupt the loaded document mid-session.

```
EditOp =
  | { type: 'rotate';  page: number; deg: 90 | 180 | 270 }
  | { type: 'reorder'; from: number; to: number }
  | { type: 'merge';   source: DocumentSource; at: number }
  | { type: 'extract'; pages: number[] }
```

## 4. Data flow

```
Host ──props──▶ Store ──▶ Viewer/Editor components ──▶ PdfEngine adapter
  ▲               │                                         │
  │               │  (rendering reads PDF.js per page)      │
  │               │  (edits append to pendingOps)           │
  │               ▼                                         ▼
  └── events ◀── export re-derives bytes ◀── pdf-lib replays committed ops
```

- **Reads:** components subscribe to the store; rendering pulls page data from the PDF.js adapter on demand.
- **Writes:** user intents (dispatched by the Toolbar/Editor) mutate `view` or append to `document.pendingOps`.
- **Events out:** page changes emit `onPageChange`; export emits `onExport` (and triggers download); failures emit `onError`.

## 5. Why Zustand (not Redux / Context)

- **Minimal boilerplate** — a single store, hook-based selectors, no provider ceremony.
- **Self-contained** — the store ships *inside* the SDK, so the host needs no setup.
- **Selective subscription** — components re-render only on the slices they read, which matters when rendering large documents.
