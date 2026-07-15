# How I Validated Correctness

Validation was **empirical** — the app was driven end-to-end in a real browser
and the exported output was re-parsed to confirm edits actually persisted, rather
than assuming the code was correct because it compiled.

## 1. Build & serve

- `npm run build` — Vite production build succeeds (261 modules, no errors).
- `npm install && npm run dev` — dev server serves the host (`HTTP 200`) and all
  three sample PDFs (`HTTP 200`).

## 2. Progressive / range loading (linearization path)

Verified the transport PDF.js relies on for fast large-document display:

```
curl -D - -H "Range: bytes=0-99" .../samples/big.pdf
→ HTTP/1.1 206 Partial Content
  Content-Range: bytes 0-99/121275
  Accept-Ranges: bytes
```

So progressive loading works in the demo (not just in theory).

## 3. Headless browser smoke test (Playwright + system Chrome)

Drove the actual UI and asserted rendered state:

| # | Check | Result |
|---|---|---|
| 1 | Host loads, open PDF | ✅ |
| 2 | First page renders (PDF.js canvas non-zero) | ✅ 765×990 |
| 3 | Page count | ✅ `/ 29` |
| 4 | Zoom in + fit-to-width | ✅ 125% → 150% → 199% |
| 5 | Next page | ✅ → page 2 |
| 6 | Edit-mode grid | ✅ 29 thumbnails |
| 7 | Rotate + extract 2 selected | ✅ → 2 pages, rotation persisted across mode switch |
| 8 | No runtime console/page errors | ✅ clean |

## 4. Export round-trip (the key correctness proof)

The strongest check: perform edits, **export**, capture the downloaded file, and
re-parse it with pdf-lib to confirm the operations were truly applied:

| Check | Result |
|---|---|
| Opens 29-page document | ✅ PASS |
| Import/merge appends pages (29 + 4 = 33) | ✅ PASS |
| Extract keeps only the 2 selected pages | ✅ PASS |
| **Exported PDF has 2 pages** | ✅ PASS |
| **Exported page 1 rotation persisted = 90°** | ✅ PASS |
| Saved to local as a `.pdf` file | ✅ PASS (`AUXILIARYWATERLAW (1).pdf`) |
| No runtime errors during the flow | ✅ PASS |

This proves the deferred-edits model produces a correct file: merge, extract, and
rotation all survive serialization and reopen exactly as expected.

## 5. Visual confirmation

Captured screenshots of both **view mode** (thumbnail rail, toolbar, rotated page
rendering) and **edit mode** (page grid with per-tile rotate/delete/select), and
compared the toolbars against the reference stills — close match in both modes.

## What was NOT automatically tested (honest gaps)

- **Print** — triggers the browser's print dialog via a hidden iframe; verified
  manually (dialog opens with the document), not asserted headlessly.
- **Drag-to-reorder** — exercised manually; the smoke test covers rotate/extract/
  merge but not the drag interaction.
- **Cross-file variety** — tested on the generated samples (synthetic text +
  markers), not on real-world scanned/image-heavy PDFs.

## Reproduce

The two Playwright scripts used are committed under [`mvp/e2e/`](../mvp/e2e/):

```bash
cd mvp && npm install && npm run dev          # terminal 1: start the app

# terminal 2 (needs Playwright + pdf-lib + a local Chrome):
npm i -D playwright pdf-lib
node e2e/smoke.mjs        # the 8-step UI smoke test (section 3)
node e2e/validate.mjs     # the export round-trip verification (section 4)
```

