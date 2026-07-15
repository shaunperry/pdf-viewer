// Renders one PageRef: a canvas (via PDF.js) plus an optional selectable text
// layer. Handles async render cancellation on scale/ref changes.
import { useEffect, useRef } from 'react';
import type { PageRef } from '../engine/types';
import { renderPageRef, renderTextLayerForRef } from '../engine/pdfjsEngine';

interface Props {
  page: PageRef;
  scale: number;
  withText?: boolean;
}

export function PageView({ page, scale, withText = true }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    (async () => {
      try {
        await renderPageRef(page, scale, canvas);
        if (cancelled) return;
        // Text layer only when unrotated (keeps overlay aligned); it's an
        // accessibility/selection nicety, so failures are non-fatal.
        if (withText && textRef.current && page.rotation % 360 === 0) {
          await renderTextLayerForRef(page, scale, textRef.current);
        } else if (textRef.current) {
          textRef.current.innerHTML = '';
        }
      } catch {
        /* ignore transient render errors (e.g. rapid rescale) */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page.id, page.docKey, page.pageIndex, page.rotation, scale, withText]);

  return (
    // PDF.js positions text-layer spans relative to --scale-factor; it must
    // match the render scale or the overlay is misplaced.
    <div
      className="pv-page"
      data-page-id={page.id}
      style={{ '--scale-factor': scale } as any}
    >
      <canvas ref={canvasRef} className="pv-canvas" />
      <div ref={textRef} className="textLayer" />
    </div>
  );
}
