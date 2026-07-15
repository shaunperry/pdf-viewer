// A small rendered preview of a single page ref (no text layer).
import { useEffect, useRef } from 'react';
import type { PageRef } from '../engine/types';
import { renderPageRef } from '../engine/pdfjsEngine';

export function Thumbnail({ page, scale = 0.22 }: { page: PageRef; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    const canvas = ref.current;
    if (!canvas) return;
    renderPageRef(page, scale, canvas).catch(() => {});
    return () => {
      cancelled = true;
      void cancelled;
    };
  }, [page.id, page.docKey, page.pageIndex, page.rotation, scale]);
  return <canvas ref={ref} className="pv-thumb-canvas" />;
}
