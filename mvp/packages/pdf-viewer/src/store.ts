// Single source of truth for the SDK: document (source bytes + ordered page
// refs), view state, and edit selection. See architecture/docs/state-management.md.
import { create } from 'zustand';
import type { DocumentSource, PageRef } from './engine/types';
import * as pdfjs from './engine/pdfjsEngine';
import { exportPages } from './engine/pdflibEngine';

export type ScrollMode = 'continuous' | 'spread';
export type ViewMode = 'view' | 'edit';
export type ZoomMode = 'custom' | 'fit-width' | 'fit-viewport';

export interface ViewerCallbacks {
  onReady?: (meta: { pageCount: number; title?: string }) => void;
  onPageChange?: (page: number) => void;
  onExport?: (bytes: Uint8Array) => void;
  onError?: (err: Error) => void;
}

interface ViewerState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  error?: string;

  sources: Record<string, Uint8Array>;
  pages: PageRef[];
  title?: string;

  mode: ViewMode;
  scrollMode: ScrollMode;
  zoom: number;
  zoomMode: ZoomMode;
  currentPage: number; // 1-based, index into `pages`
  selected: string[]; // page ref ids selected in edit mode

  callbacks: ViewerCallbacks;

  init: (source: DocumentSource, cfg: InitConfig, cb: ViewerCallbacks) => Promise<void>;
  setMode: (m: ViewMode) => void;
  setScrollMode: (m: ScrollMode) => void;
  setZoom: (z: number, mode?: ZoomMode) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  goToPage: (p: number) => void;
  nextPage: () => void;
  prevPage: () => void;

  rotatePage: (id: string, deg: number) => void;
  rotateSelected: (deg: number) => void;
  reorder: (from: number, to: number) => void;
  removePage: (id: string) => void;
  toggleSelect: (id: string) => void;
  clearSelect: () => void;
  extractSelected: () => void;
  mergeDocument: (source: DocumentSource, label?: string) => Promise<void>;
  exportBytes: () => Promise<Uint8Array>;
}

interface InitConfig {
  initialMode?: ViewMode;
  scrollMode?: ScrollMode;
  zoom?: number;
}

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 5;
const ZOOM_STEP = 0.25;

function uid(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `id-${Math.random().toString(36).slice(2)}`;
  }
}

async function sourceToBytes(source: DocumentSource): Promise<Uint8Array> {
  if (typeof source === 'string') {
    const res = await fetch(source);
    if (!res.ok) throw new Error(`Failed to fetch ${source}: ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
  }
  if (source instanceof File) return new Uint8Array(await source.arrayBuffer());
  if (source instanceof ArrayBuffer) return new Uint8Array(source);
  return source;
}

const clampZoom = (z: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

export const useViewerStore = create<ViewerState>((set, get) => ({
  status: 'idle',
  sources: {},
  pages: [],
  mode: 'view',
  scrollMode: 'continuous',
  zoom: 1.25,
  zoomMode: 'custom',
  currentPage: 1,
  selected: [],
  callbacks: {},

  async init(source, cfg, cb) {
    set({ status: 'loading', callbacks: cb, error: undefined });
    try {
      const docKey = 'main';
      // Render engine loads (may stream from URL); store bytes for pdf-lib too.
      const [meta, bytes] = await Promise.all([
        pdfjs.loadDocument(docKey, source),
        sourceToBytes(source),
      ]);
      const pages: PageRef[] = Array.from({ length: meta.pageCount }, (_, i) => ({
        id: uid(),
        docKey,
        pageIndex: i,
        rotation: 0,
      }));
      set({
        status: 'ready',
        sources: { [docKey]: bytes },
        pages,
        title: meta.title,
        currentPage: 1,
        selected: [],
        mode: cfg.initialMode ?? 'view',
        scrollMode: cfg.scrollMode ?? 'continuous',
        zoom: cfg.zoom ?? 1.25,
        zoomMode: 'custom',
      });
      cb.onReady?.({ pageCount: meta.pageCount, title: meta.title });
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      set({ status: 'error', error: err.message });
      cb.onError?.(err);
    }
  },

  setMode: (mode) => set({ mode, selected: [] }),
  setScrollMode: (scrollMode) => set({ scrollMode }),

  setZoom: (z, mode = 'custom') => set({ zoom: clampZoom(z), zoomMode: mode }),
  zoomIn: () => set((s) => ({ zoom: clampZoom(s.zoom + ZOOM_STEP), zoomMode: 'custom' })),
  zoomOut: () => set((s) => ({ zoom: clampZoom(s.zoom - ZOOM_STEP), zoomMode: 'custom' })),

  goToPage: (p) => {
    const { pages, currentPage, callbacks } = get();
    const next = Math.min(pages.length, Math.max(1, Math.floor(p)));
    if (next !== currentPage) {
      set({ currentPage: next });
      callbacks.onPageChange?.(next);
    }
  },
  nextPage: () => get().goToPage(get().currentPage + 1),
  prevPage: () => get().goToPage(get().currentPage - 1),

  rotatePage: (id, deg) =>
    set((s) => ({
      pages: s.pages.map((p) =>
        p.id === id ? { ...p, rotation: (((p.rotation + deg) % 360) + 360) % 360 } : p,
      ),
    })),

  rotateSelected: (deg) => {
    const { selected } = get();
    const target = selected.length ? new Set(selected) : null;
    set((s) => ({
      pages: s.pages.map((p) =>
        !target || target.has(p.id)
          ? { ...p, rotation: (((p.rotation + deg) % 360) + 360) % 360 }
          : p,
      ),
    }));
  },

  reorder: (from, to) =>
    set((s) => {
      if (from === to || from < 0 || to < 0 || from >= s.pages.length || to >= s.pages.length) {
        return {};
      }
      const pages = s.pages.slice();
      const [moved] = pages.splice(from, 1);
      pages.splice(to, 0, moved);
      return { pages };
    }),

  removePage: (id) =>
    set((s) => {
      if (s.pages.length <= 1) return {}; // never leave an empty document
      const pages = s.pages.filter((p) => p.id !== id);
      return { pages, selected: s.selected.filter((x) => x !== id) };
    }),

  toggleSelect: (id) =>
    set((s) => ({
      selected: s.selected.includes(id)
        ? s.selected.filter((x) => x !== id)
        : [...s.selected, id],
    })),

  clearSelect: () => set({ selected: [] }),

  extractSelected: () =>
    set((s) => {
      if (!s.selected.length) return {};
      const keep = new Set(s.selected);
      const pages = s.pages.filter((p) => keep.has(p.id));
      return { pages, selected: [], currentPage: 1 };
    }),

  async mergeDocument(source, label) {
    try {
      const docKey = label ? `merge:${label}:${uid()}` : `merge:${uid()}`;
      const [meta, bytes] = await Promise.all([
        pdfjs.loadDocument(docKey, source),
        sourceToBytes(source),
      ]);
      const added: PageRef[] = Array.from({ length: meta.pageCount }, (_, i) => ({
        id: uid(),
        docKey,
        pageIndex: i,
        rotation: 0,
      }));
      set((s) => ({
        sources: { ...s.sources, [docKey]: bytes },
        pages: [...s.pages, ...added],
      }));
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      get().callbacks.onError?.(err);
      throw err;
    }
  },

  async exportBytes() {
    const { sources, pages, callbacks } = get();
    const map = new Map(Object.entries(sources));
    const bytes = await exportPages(map, pages);
    callbacks.onExport?.(bytes);
    return bytes;
  },
}));
