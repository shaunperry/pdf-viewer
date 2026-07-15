# What I Changed From the AI Output — and Why

The AI (Claude) generated the plan, the SDK, and the host app. This is a record
of the notable places where the output was **directed, corrected, or overridden**
rather than accepted as-is — the decisions that shaped the result.

## Architecture & scope decisions

1. **Two libraries behind one adapter, not a single engine.**
   Rather than reach for one all-in-one engine, I kept **PDF.js for rendering**
   and **pdf-lib for editing/export** behind a `PdfEngine` interface. Reason:
   both are mature and low-risk within the timebox, and the adapter preserves a
   clean swap path to a WASM-native engine later. This shaped the whole module
   layout.

2. **Deferred edit operations over mutating the source.**
   Edits (rotate/reorder/merge/extract) accumulate as an ordered `PageRef[]` on
   an **immutable source**, serialized only at export. Reason: deterministic
   export, cheap edits, and a natural path to undo/redo. The store and both
   engine adapters were designed around this instead of round-tripping bytes on
   every edit.

3. **Viewer-first, annotations deferred.**
   The bonus WASM annotation suite was consciously left out and moved to the
   roadmap. Reason: the brief says "do not overbuild" in a 2–3h window; the four
   required categories done cleanly beats a half-working annotation engine.

4. **Descriptive folder names instead of literal `A/B/C`.**
   Renamed to `mvp/`, `architecture/`, `ai-log/` for readability, with the A/B/C
   mapping documented in each README and the root. Reason: clarity — with an
   explicit note so a reviewer can still follow the brief's structure.

## Corrections to the AI's first output

5. **Fixed the PDF.js `--scale-factor` warning.**
   The initial render code painted the canvas and text layer but did **not** set
   the `--scale-factor` CSS variable PDF.js requires to position text spans. The
   console showed repeated warnings and the text overlay could misalign. Added
   `style={{ '--scale-factor': scale }}` on the page container. Verified the
   warnings disappeared.

6. **Text layer only for unrotated pages.**
   Overlaying the selectable text layer on a rotated page left it misaligned.
   Changed `PageView` to skip the text layer when `rotation % 360 !== 0` (the
   page still renders correctly, just without the selectable overlay). A
   pragmatic accuracy-over-feature call.

7. **Corrected the linearization/range-loading claim after testing.**
   The plan/docs initially assumed the dev server couldn't serve HTTP range
   requests, so "linearized loading" would only be conceptual. Empirical `curl`
   showed the Vite dev server returns `206 Partial Content` / `Accept-Ranges`,
   so PDF.js progressive loading genuinely works in the demo. Updated the B docs
   to state the verified behavior rather than the assumption.

8. **Simplified the host build to guarantee `npm run dev`.**
   The generated host `build` script chained `tsc -b && vite build`, which risks
   TypeScript project-reference friction. Dropped `tsc -b` (dev/build now runs
   Vite only) so `npm install && npm run dev` works with no extra setup — a hard
   requirement of the brief.

9. **Aliased the SDK to source instead of a workspace build step.**
   To avoid the "workspace deps in node_modules aren't transpiled" pitfall, the
   host Vite config aliases `@pdf-viewer/core` to the SDK's TS source. Reason:
   zero build step for the SDK, instant HMR, and a reliable first-run.

10. **Generated sample PDFs via a script, committed the generator not just files.**
    Added `scripts/gen-samples.mjs` (run on `postinstall`) so the demo has a
    29-page doc, a 4-page appendix for merge tests, and a 120-page `big.pdf`
    without depending on any external download. Reason: reproducible, offline,
    and `npm install` alone makes the demo fully functional.
