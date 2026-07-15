// Mode-aware toolbar. View mode: nav + zoom + rotate. Edit mode: import/merge,
// rotate selected, extract, export. Print/download work in both modes.
import { useRef } from 'react';
import { useViewerStore } from '../store';
import { downloadBytes, printBytes } from '../utils';
import {
  IconEdit, IconView, IconPrint, IconDownload, IconPrev, IconNext,
  IconZoomIn, IconZoomOut, IconRotateCw, IconRotateCcw, IconGrid,
  IconFitWidth, IconFitPage, IconImport, IconScroll, IconExtract, IconBack,
} from './icons';

export function Toolbar({ fileName, onBack }: { fileName: string; onBack?: () => void }) {
  const s = useViewerStore();
  const fileInput = useRef<HTMLInputElement>(null);

  const totalPages = s.pages.length;
  const pct = Math.round(s.zoom * 100);

  const handlePrint = async () => printBytes(await s.exportBytes());
  const handleDownload = async () => downloadBytes(await s.exportBytes(), fileName);

  const onImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await s.mergeDocument(file, file.name);
    e.target.value = '';
  };

  const rotateCurrent = (deg: number) => {
    const ref = s.pages[s.currentPage - 1];
    if (ref) s.rotatePage(ref.id, deg);
  };

  return (
    <div className="pv-toolbar">
      <div className="pv-toolbar-left">
        {onBack && (
          <button className="pv-btn pv-btn-ghost" onClick={onBack} title="Go back">
            <IconBack /> <span className="pv-hide-sm">Go Back</span>
          </button>
        )}
        <button
          className={`pv-btn ${s.mode === 'edit' ? 'is-on' : ''}`}
          onClick={() => s.setMode(s.mode === 'edit' ? 'view' : 'edit')}
          title={s.mode === 'edit' ? 'Exit editor' : 'Edit document'}
        >
          {s.mode === 'edit' ? <IconView /> : <IconEdit />}
          <span className="pv-hide-sm">{s.mode === 'edit' ? 'View' : 'Edit'}</span>
        </button>
      </div>

      <div className="pv-toolbar-center">
        {s.mode === 'view' ? (
          <>
            <button className="pv-btn" onClick={s.prevPage} title="Previous page" disabled={s.currentPage <= 1}>
              <IconPrev />
            </button>
            <input
              className="pv-page-input"
              type="number"
              min={1}
              max={totalPages}
              value={s.currentPage}
              onChange={(e) => s.goToPage(Number(e.target.value))}
              aria-label="Current page"
            />
            <span className="pv-page-count">/ {totalPages}</span>
            <button className="pv-btn" onClick={s.nextPage} title="Next page" disabled={s.currentPage >= totalPages}>
              <IconNext />
            </button>

            <span className="pv-sep" />

            <button
              className={`pv-btn ${s.scrollMode === 'continuous' ? 'is-on' : ''}`}
              onClick={() => s.setScrollMode(s.scrollMode === 'continuous' ? 'spread' : 'continuous')}
              title={s.scrollMode === 'continuous' ? 'Continuous scroll (click for per-spread)' : 'Per-spread (click for continuous)'}
            >
              <IconScroll />
              <span className="pv-hide-sm">{s.scrollMode === 'continuous' ? 'Continuous' : 'Spread'}</span>
            </button>

            <span className="pv-sep" />

            <button className="pv-btn" onClick={s.zoomOut} title="Zoom out"><IconZoomOut /></button>
            <span className="pv-zoom">{pct}%</span>
            <button className="pv-btn" onClick={s.zoomIn} title="Zoom in"><IconZoomIn /></button>
            <button className="pv-btn" onClick={() => s.setZoom(s.zoom, 'fit-width')} title="Fit to width"><IconFitWidth /></button>
            <button className="pv-btn" onClick={() => s.setZoom(s.zoom, 'fit-viewport')} title="Fit to viewport"><IconFitPage /></button>

            <span className="pv-sep" />

            <button className="pv-btn" onClick={() => rotateCurrent(-90)} title="Rotate page left"><IconRotateCcw /></button>
            <button className="pv-btn" onClick={() => rotateCurrent(90)} title="Rotate page right"><IconRotateCw /></button>
          </>
        ) : (
          <>
            <span className="pv-mode-tag"><IconGrid /> Document editor</span>
            <span className="pv-sep" />
            <button className="pv-btn" onClick={() => fileInput.current?.click()} title="Import / merge a PDF">
              <IconImport /> <span className="pv-hide-sm">Import / Merge</span>
            </button>
            <button className="pv-btn" onClick={() => s.rotateSelected(90)} title="Rotate selected (or all) right">
              <IconRotateCw /> <span className="pv-hide-sm">Rotate</span>
            </button>
            <button
              className="pv-btn"
              onClick={s.extractSelected}
              disabled={s.selected.length === 0}
              title="Keep only selected pages"
            >
              <IconExtract /> <span className="pv-hide-sm">Extract{s.selected.length ? ` (${s.selected.length})` : ''}</span>
            </button>
          </>
        )}
      </div>

      <div className="pv-toolbar-right">
        <button className="pv-btn" onClick={handlePrint} title="Print"><IconPrint /></button>
        <button className="pv-btn pv-btn-primary" onClick={handleDownload} title="Export / save to local">
          <IconDownload /> <span className="pv-hide-sm">Export</span>
        </button>
      </div>

      <input ref={fileInput} type="file" accept="application/pdf" hidden onChange={onImportFile} />
    </div>
  );
}
