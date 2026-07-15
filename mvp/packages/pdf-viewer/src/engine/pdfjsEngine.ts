// Rendering adapter backed by PDF.js. Owns document/page proxies and knows how
// to paint a PageRef (with rotation) onto a canvas + optional text layer.
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url';
import type { DocumentSource, LoadedMeta, PageRef, RenderedPage } from './types';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const docs = new Map<string, pdfjsLib.PDFDocumentProxy>();
const pageCache = new Map<string, pdfjsLib.PDFPageProxy>();

async function toGetDocumentParams(source: DocumentSource) {
  if (typeof source === 'string') {
    // URL: let PDF.js stream/range-load (fast display of linearized PDFs).
    return { url: source, rangeChunkSize: 65536 };
  }
  if (source instanceof File) return { data: new Uint8Array(await source.arrayBuffer()) };
  if (source instanceof ArrayBuffer) return { data: new Uint8Array(source) };
  return { data: source };
}

export async function loadDocument(docKey: string, source: DocumentSource): Promise<LoadedMeta> {
  if (!docs.has(docKey)) {
    const params = await toGetDocumentParams(source);
    const pdf = await pdfjsLib.getDocument(params as any).promise;
    docs.set(docKey, pdf);
  }
  const pdf = docs.get(docKey)!;
  let title: string | undefined;
  try {
    const info = (await pdf.getMetadata()).info as any;
    title = info?.Title || undefined;
  } catch {
    /* metadata is optional */
  }
  return { docKey, pageCount: pdf.numPages, title };
}

async function getPage(ref: PageRef): Promise<pdfjsLib.PDFPageProxy> {
  const key = `${ref.docKey}:${ref.pageIndex}`;
  if (pageCache.has(key)) return pageCache.get(key)!;
  const pdf = docs.get(ref.docKey);
  if (!pdf) throw new Error(`Document not loaded: ${ref.docKey}`);
  const page = await pdf.getPage(ref.pageIndex + 1);
  pageCache.set(key, page);
  return page;
}

/** Render a page ref onto a canvas at the given CSS scale (crisp on HiDPI). */
export async function renderPageRef(
  ref: PageRef,
  scale: number,
  canvas: HTMLCanvasElement,
): Promise<RenderedPage> {
  const page = await getPage(ref);
  const rotation = (page.rotate + ref.rotation) % 360;
  const viewport = page.getViewport({ scale, rotation });
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.floor(viewport.width * dpr);
  canvas.height = Math.floor(viewport.height * dpr);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;

  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  await page.render({ canvasContext: ctx, viewport }).promise;
  return { width: viewport.width, height: viewport.height };
}

/** Render the selectable text layer for a page ref into a container element. */
export async function renderTextLayerForRef(
  ref: PageRef,
  scale: number,
  container: HTMLElement,
): Promise<void> {
  const page = await getPage(ref);
  const rotation = (page.rotate + ref.rotation) % 360;
  const viewport = page.getViewport({ scale, rotation });
  container.innerHTML = '';
  container.style.width = `${Math.floor(viewport.width)}px`;
  container.style.height = `${Math.floor(viewport.height)}px`;
  const textContent = await page.getTextContent();
  await pdfjsLib.renderTextLayer({
    textContent,
    container,
    viewport,
    textDivs: [],
  } as any).promise;
}

/** Intrinsic (unscaled) size of a page ref's viewport, rotation applied. */
export async function getPageSize(ref: PageRef): Promise<{ width: number; height: number }> {
  const page = await getPage(ref);
  const rotation = (page.rotate + ref.rotation) % 360;
  const vp = page.getViewport({ scale: 1, rotation });
  return { width: vp.width, height: vp.height };
}

export function disposeDocument(docKey: string) {
  const pdf = docs.get(docKey);
  if (pdf) {
    pdf.destroy();
    docs.delete(docKey);
  }
  for (const key of [...pageCache.keys()]) {
    if (key.startsWith(`${docKey}:`)) pageCache.delete(key);
  }
}
