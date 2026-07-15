// Edit-mode surface: a page grid supporting select, rotate, delete, and
// drag-to-reorder. Structural edits mutate the store's `pages` array.
import { useState } from 'react';
import { useViewerStore } from '../store';
import { Thumbnail } from './Thumbnail';
import { IconRotateCw, IconRotateCcw, IconTrash } from './icons';

export function EditorGrid() {
  const pages = useViewerStore((s) => s.pages);
  const selected = useViewerStore((s) => s.selected);
  const toggleSelect = useViewerStore((s) => s.toggleSelect);
  const rotatePage = useViewerStore((s) => s.rotatePage);
  const removePage = useViewerStore((s) => s.removePage);
  const reorder = useViewerStore((s) => s.reorder);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  return (
    <div className="pv-grid" role="list">
      {pages.map((p, i) => {
        const isSel = selected.includes(p.id);
        const isOver = overIndex === i && dragIndex !== null && dragIndex !== i;
        return (
          <div
            key={p.id}
            role="listitem"
            className={`pv-grid-item ${isSel ? 'is-selected' : ''} ${isOver ? 'is-drop' : ''}`}
            draggable
            onDragStart={() => setDragIndex(i)}
            onDragOver={(e) => {
              e.preventDefault();
              setOverIndex(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex !== null) reorder(dragIndex, i);
              setDragIndex(null);
              setOverIndex(null);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setOverIndex(null);
            }}
          >
            <label className="pv-grid-select">
              <input type="checkbox" checked={isSel} onChange={() => toggleSelect(p.id)} />
            </label>

            <button
              className="pv-grid-thumb"
              onClick={() => toggleSelect(p.id)}
              title="Select page"
            >
              <Thumbnail page={p} />
            </button>

            <div className="pv-grid-bar">
              <span className="pv-grid-num">{i + 1}</span>
              <div className="pv-grid-actions">
                <button title="Rotate left" onClick={() => rotatePage(p.id, -90)}>
                  <IconRotateCcw />
                </button>
                <button title="Rotate right" onClick={() => rotatePage(p.id, 90)}>
                  <IconRotateCw />
                </button>
                <button
                  title="Delete page"
                  onClick={() => removePage(p.id)}
                  disabled={pages.length <= 1}
                >
                  <IconTrash />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
