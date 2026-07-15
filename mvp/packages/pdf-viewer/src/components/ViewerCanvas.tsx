// View-mode surface. Supports continuous scroll and per-spread modes, computes
// fit-width / fit-viewport scale against the container, and keeps the store's
// currentPage in sync with what's visible.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useViewerStore } from '../store';
import { getPageSize } from '../engine/pdfjsEngine';
import { PageView } from './PageView';

const PAGE_GAP = 16;
const PADDING = 24;

export function ViewerCanvas() {
  const pages = useViewerStore((s) => s.pages);
  const zoom = useViewerStore((s) => s.zoom);
  const zoomMode = useViewerStore((s) => s.zoomMode);
  const scrollMode = useViewerStore((s) => s.scrollMode);
  const currentPage = useViewerStore((s) => s.currentPage);
  const setZoom = useViewerStore((s) => s.setZoom);
  const goToPage = useViewerStore((s) => s.goToPage);

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollingToRef = useRef(false);

  // Recompute fit scale when in a fit mode, on resize or page/mode change.
  useLayoutEffect(() => {
    if (zoomMode === 'custom') return;
    const el = containerRef.current;
    if (!el || pages.length === 0) return;

    let disposed = false;
    const compute = async () => {
      const ref = pages[Math.min(currentPage - 1, pages.length - 1)];
      const size = await getPageSize(ref); // scale 1
      if (disposed) return;
      const availW = el.clientWidth - PADDING * 2;
      const availH = el.clientHeight - PADDING * 2;
      const fitW = availW / size.width;
      const scale = zoomMode === 'fit-width' ? fitW : Math.min(fitW, availH / size.height);
      if (Number.isFinite(scale) && scale > 0) setZoom(scale, zoomMode);
    };
    compute();

    const ro = new ResizeObserver(() => compute());
    ro.observe(el);
    return () => {
      disposed = true;
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomMode, scrollMode, pages, currentPage === 1 ? 1 : 0]);

  // Continuous mode: track the most-visible page → currentPage.
  useEffect(() => {
    if (scrollMode !== 'continuous') return;
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (scrollingToRef.current) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          const id = (visible.target as HTMLElement).dataset.pageId;
          const idx = pages.findIndex((p) => p.id === id);
          if (idx >= 0) goToPage(idx + 1);
        }
      },
      { root: el, threshold: [0.25, 0.5, 0.75] },
    );
    el.querySelectorAll('.pv-page').forEach((n) => io.observe(n));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollMode, pages]);

  // Scroll to a page when currentPage changes via nav (continuous mode).
  useEffect(() => {
    if (scrollMode !== 'continuous') return;
    const el = containerRef.current;
    if (!el) return;
    const target = el.querySelector<HTMLElement>(`.pv-page[data-page-id="${pages[currentPage - 1]?.id}"]`);
    if (!target) return;
    scrollingToRef.current = true;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const t = setTimeout(() => (scrollingToRef.current = false), 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  const visiblePages = scrollMode === 'continuous' ? pages : [pages[currentPage - 1]].filter(Boolean);

  return (
    <div className="pv-canvas-scroll" ref={containerRef} style={{ gap: PAGE_GAP, padding: PADDING }}>
      {visiblePages.map((p) => (
        <PageView key={p.id} page={p} scale={zoom} />
      ))}
    </div>
  );
}
