# Key Tradeoffs & Roadmap

## 1. Library choices

**PDF.js (render) + pdf-lib (edit), two libraries behind one adapter** — vs. a single WASM-native engine (MuPDF / PDFium).
- *Chose:* two mature, well-documented libraries. PDF.js is the de-facto standard for browser rendering with a selectable text layer; pdf-lib is reliable for structural edits and export — both realistic within the timebox.
- *Cost:* rendering and editing use different representations of the document, reconciled at export time.
- *Mitigation:* the `PdfEngine` interface hides both, so a WASM-native engine can replace them later without touching the UI.

**Zustand** — vs. Redux / React Context.
- *Chose:* minimal boilerplate, ships inside the SDK, selective subscription for render performance.
- *Cost:* less ecosystem tooling (devtools/middleware) than Redux — acceptable for this scope.

## 2. Performance

**Client-side only** — vs. a server-assisted pipeline.
- *Chose:* zero backend — privacy-friendly (documents never leave the browser) and trivial to demo.
- *On linearized/range loading:* PDF.js streams documents via HTTP range requests when given a URL, and the Vite dev server honors them — verified with `curl` returning `206 Partial Content` / `Accept-Ranges: bytes` on `big.pdf`. So progressive loading **works in the demo**. The remaining production gap is a genuinely *linearized* (web-optimized) PDF served from a CDN tuned for range traffic; the loading path is written so that transport swaps in without code changes.

**Deferred edit operations** — vs. live mutation of the PDF on every edit.
- *Chose:* edits accumulate as ops; the PDF is serialized once, at export.
- *Cost:* the viewer must *simulate* pending ops in preview (e.g. render rotated, reorder thumbnails) rather than reading them back from a mutated file.

**On-demand per-page rendering.**
- *Chose:* render pages as needed rather than all upfront.
- *Cost / next step:* for very large documents, a **virtualized** render window (recycle off-screen canvases) is needed to bound memory — called out in the roadmap.

## 3. Accessibility

- **Selectable, AT-readable text:** PDF.js renders a real text layer over the canvas, so content is selectable and reachable by screen readers — not just pixels.
- **Semantic controls:** toolbar actions are real `<button>`s with labels/titles, usable by keyboard and assistive tech.
- **Honest gaps (roadmap):** full keyboard-driven page navigation, ARIA live-region announcements on page change, and focus management between view/edit modes are not in the MVP. They're explicitly scoped for the accessibility pass below.

## 4. Scope tradeoff

**Minimal-but-recognizable host** — vs. a faithful clone of the reference attachment screen.
- *Chose:* a host that clearly shows the integration (a file list that launches the viewer) without pixel-cloning the reference.
- *Rationale:* the SDK is the deliverable; effort concentrates there. The host exists to prove embedding, not to be a product itself.

---

## 5. "If I had 1 more day" — roadmap

1. Swap in a **WASM-native engine (MuPDF / PDFium)** behind the adapter for higher-fidelity rendering and native annotation support.
2. Full **annotation suite**: text notes, redaction, signatures, and form widgets.
3. Real **linearized streaming** via a range-request-capable server plus web-worker prefetch.
4. **Bookmarks / outline** read + write, surfaced in a sidebar.
5. **Accessibility pass**: complete keyboard navigation, ARIA on the toolbar, screen-reader page announcements, focus management across modes.
6. **Virtualized page rendering** (render window + canvas recycling) for very large documents.
7. **Undo / redo** stack built on the deferred edit-operations list.
8. **Automated tests** around the engine adapter and export round-trip correctness.
