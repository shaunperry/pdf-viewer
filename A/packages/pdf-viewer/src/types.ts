// Public props for the <PdfViewer> SDK component.
import type { DocumentSource } from './engine/types';
import type { ScrollMode, ViewMode } from './store';

export interface PdfViewerConfig {
  initialMode?: ViewMode;
  scrollMode?: ScrollMode;
  /** Initial zoom scale (1 = 100%). Ignored if a fit mode is chosen in-app. */
  zoom?: number;
}

export interface PdfViewerProps {
  /** The document to open: a File, ArrayBuffer/Uint8Array, or a URL string. */
  document: DocumentSource;
  /** File name used when exporting/saving to local. */
  fileName?: string;
  config?: PdfViewerConfig;
  /** Optional "back" affordance rendered in the toolbar. */
  onBack?: () => void;
  onReady?: (meta: { pageCount: number; title?: string }) => void;
  onPageChange?: (page: number) => void;
  onExport?: (bytes: Uint8Array) => void;
  onError?: (err: Error) => void;
}

export type { DocumentSource } from './engine/types';
