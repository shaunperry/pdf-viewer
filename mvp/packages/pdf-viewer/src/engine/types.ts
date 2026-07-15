// Public engine-layer types. UI and store speak these, never PDF.js/pdf-lib
// directly — that's what keeps the backend swappable (see architecture/docs/architecture.md).

export type DocumentSource = File | ArrayBuffer | Uint8Array | string;

/** One page in the working document: which source doc it came from, its
 *  original index there, and any user-applied rotation (added on top of the
 *  page's intrinsic rotation). */
export interface PageRef {
  id: string;
  docKey: string;
  pageIndex: number; // 0-based index within its source document
  rotation: number; // user rotation in degrees, normalized 0/90/180/270
}

export interface LoadedMeta {
  docKey: string;
  pageCount: number;
  title?: string;
}

export interface RenderedPage {
  width: number;
  height: number;
}
