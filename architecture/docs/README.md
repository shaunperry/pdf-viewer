# Architecture & Design — PDF Viewer SDK

This is the **Architecture & Design** deliverable (folder `architecture/`, mapping to the brief's "B") for the PDF Viewer SDK.

## What we're building

A reusable, embeddable **PDF viewer/editor SDK** plus a demo **host app** that integrates it. The SDK is the product; the host demonstrates the integration story from the reference video — a document/attachment list that launches the viewer over a selected file. Everything runs **client-side**; there is no backend.

The design is inferred from an incomplete reference video (three stills): a host attachment list, a viewer in **view mode** (page nav, zoom, rotate, a highlight annotation), and the viewer in **edit mode** (page-manipulation toolbar). Inferred requirements are documented in [architecture.md](./architecture.md).

## How to read these docs

| Doc | Covers | Maps to requirement |
|---|---|---|
| [architecture.md](./architecture.md) | Components/modules, the module diagram, the SDK public API, data flow, inferred requirements | "1 diagram showing components/modules" |
| [state-management.md](./state-management.md) | What state exists, where it lives, the deferred-edits model, data flow | "State management approach (what state exists and where)" |
| [tradeoffs-and-roadmap.md](./tradeoffs-and-roadmap.md) | Library / performance / accessibility tradeoffs, and the "1 more day" roadmap | "Key tradeoffs" + "If I had 1 more day" |

## Stack at a glance

| Concern | Choice |
|---|---|
| Framework | React + TypeScript + Vite |
| Rendering / text layer | PDF.js (`pdfjs-dist`) |
| Structural editing + export | pdf-lib |
| Print | Browser print |
| State | Zustand (inside the SDK) |
| Monorepo | npm workspaces (SDK ↔ host) |
