# Architecture — Components & Modules

## 1. Inferred requirements (from the reference video)

The video is incomplete, so the product surface is inferred from three stills:

| Frame | What it shows | Inferred requirement |
|---|---|---|
| Host attachment list | File table (Name · Format · Uploaded On · Uploaded By · Action) with S-scan / Download All / Add Tab | The viewer is **embedded in a client app** and launched by selecting a file row. |
| Viewer — **view mode** | Edit · bookmark · print · download · `‹ 1 ›` · `1/29` · thumbnails · zoom−/+ · 125% · rotate↺↻; a yellow highlight on the page | Core **viewing, navigation, zoom, rotate**; annotations exist in the product. |
| Viewer — **edit mode** | Grid/thumbnail view · print · download · edit · rotate · import/upload · page nav · zoom | A distinct **document-editor mode** with page-manipulation tools. |

Additional inference: `big.pdf` appears in the list → **large documents are expected**, so fast/progressive loading is a first-class concern.

## 2. Component diagram

```
┌──────────────────────────────────────────────────────────────┐
│  Demo Host App  (apps/demo-host)                              │
│  ─ Attachment list (Name · Format · Uploaded On · Action)     │
│  ─ Click a row → open viewer                                  │
│        mounts  <PdfViewer document config onEvent … />        │
└───────────────────────────────┬──────────────────────────────┘
                                │  props in  /  events out
┌───────────────────────────────▼──────────────────────────────┐
│  PDF Viewer SDK  (packages/pdf-viewer)                        │
│                                                               │
│   ┌── Toolbar ──────────────────────────────────────────┐    │
│   │   View mode  ⇄  Edit mode   (context-specific tools) │    │
│   └──────────────────────────────────────────────────────┘    │
│                                                               │
│   ┌── Viewer core ───────────┐   ┌── Editor core ─────────┐   │
│   │  render (canvas+text)    │   │  rotate · reorder      │   │
│   │  page nav · zoom modes   │   │  merge/import · extract│   │
│   │  scroll modes · thumbs   │   │  export / save-local   │   │
│   └────────────┬─────────────┘   └───────────┬───────────┘   │
│                │                              │               │
│   ┌────────────▼──────────────────────────────▼───────────┐   │
│   │  Store (Zustand):  document · view · edit-ops          │   │
│   └────────────┬──────────────────────────────┬───────────┘   │
│                │                              │               │
│   ┌────────────▼─────────────┐   ┌────────────▼───────────┐   │
│   │  PdfEngine adapter        │   │  PdfEngine adapter      │  │
│   │   → PDF.js  (rendering)   │   │   → pdf-lib  (editing)  │  │
│   └───────────────────────────┘   └─────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

## 3. Module responsibilities

| Module | Responsibility | Depends on |
|---|---|---|
| **Host app** | Owns the document list; hands a document + config to the SDK; reacts to SDK events. Never imports PDF.js/pdf-lib directly. | SDK public API only |
| **Toolbar** | Renders the active mode's actions (View vs Edit); dispatches intents to the store. | Store |
| **Viewer core** | Page rendering, text layer, navigation, zoom modes, scroll modes, thumbnail rail. | Store, PDF.js adapter |
| **Editor core** | Page rotate / reorder / merge / extract; export + save-to-local. | Store, pdf-lib adapter |
| **Store** | Single source of truth: document, view, pending edit ops. | — |
| **PdfEngine adapter** | Interface that hides the PDF backend. Two implementations: PDF.js (render), pdf-lib (edit/export). Enables a future WASM-native engine swap without touching UI. | PDF.js / pdf-lib |

## 4. The engine adapter (why it's the centerpiece)

Rendering and editing are two different problems solved by two different libraries. Rather than let the UI call each library directly, both sit behind a single `PdfEngine` interface:

```ts
interface PdfEngine {
  // rendering (PDF.js today)
  load(src: DocumentSource): Promise<LoadedDoc>;
  renderPage(index: number, opts: RenderOpts): Promise<RenderedPage>;
  getTextLayer(index: number): Promise<TextLayer>;

  // editing (pdf-lib today)
  applyOps(doc: LoadedDoc, ops: EditOp[]): Promise<Uint8Array>;
}
```

Benefits:
- **UI is backend-agnostic** — components speak `PdfEngine`, not PDF.js/pdf-lib.
- **Swappable** — a WASM-native engine (MuPDF/PDFium) can replace the two adapters behind the same interface (see roadmap).
- **Testable** — the adapter boundary is the natural seam for export round-trip tests.

## 5. SDK public API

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

The host hands in a document + config and listens to events; it never touches the PDF libraries. This is what makes it an **SDK** rather than a page.

## 6. Data flow

```
Host ──props──▶ Store ──▶ Viewer/Editor ──▶ PdfEngine adapter ──▶ PDF.js / pdf-lib
  ▲                                                                    │
  └──────────────── events (onReady/onPageChange/onExport/onError) ◀───┘
```

- **Rendering** reads from the PDF.js adapter on demand (per page).
- **Editing** never mutates the source; it appends to `pendingOps`.
- **Export** re-derives final bytes from committed ops via the pdf-lib adapter, then emits `onExport` and triggers save-to-local.
