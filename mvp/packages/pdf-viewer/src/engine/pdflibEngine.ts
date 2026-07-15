// Editing/export adapter backed by pdf-lib. Serializes the working document
// (an ordered list of PageRefs, possibly spanning several source docs) into
// final PDF bytes. The source docs are never mutated — see the deferred-edits
// model in architecture/docs/state-management.md.
import { PDFDocument, degrees } from 'pdf-lib';
import type { PageRef } from './types';

const loadCache = new Map<string, Promise<PDFDocument>>();

function loadSource(docKey: string, bytes: Uint8Array): Promise<PDFDocument> {
  if (!loadCache.has(docKey)) {
    loadCache.set(docKey, PDFDocument.load(bytes));
  }
  return loadCache.get(docKey)!;
}

/** Build final PDF bytes from the ordered page refs. */
export async function exportPages(
  sources: Map<string, Uint8Array>,
  pages: PageRef[],
): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const ref of pages) {
    const bytes = sources.get(ref.docKey);
    if (!bytes) throw new Error(`Missing bytes for source ${ref.docKey}`);
    const src = await loadSource(ref.docKey, bytes);
    const [copied] = await out.copyPages(src, [ref.pageIndex]);
    const base = copied.getRotation().angle;
    copied.setRotation(degrees((base + ref.rotation) % 360));
    out.addPage(copied);
  }
  return out.save();
}

/** Read the page count of an arbitrary PDF (used when importing/merging). */
export async function readPageCount(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPageCount();
}

export function clearExportCache(docKey?: string) {
  if (docKey) loadCache.delete(docKey);
  else loadCache.clear();
}
