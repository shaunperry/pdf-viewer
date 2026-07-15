// View-mode side rail for quick page navigation.
import { useViewerStore } from '../store';
import { Thumbnail } from './Thumbnail';

export function ThumbnailRail() {
  const pages = useViewerStore((s) => s.pages);
  const currentPage = useViewerStore((s) => s.currentPage);
  const goToPage = useViewerStore((s) => s.goToPage);

  return (
    <aside className="pv-rail" aria-label="Page thumbnails">
      {pages.map((p, i) => (
        <button
          key={p.id}
          className={`pv-rail-item ${i + 1 === currentPage ? 'is-active' : ''}`}
          onClick={() => goToPage(i + 1)}
          title={`Page ${i + 1}`}
        >
          <Thumbnail page={p} />
          <span className="pv-rail-num">{i + 1}</span>
        </button>
      ))}
    </aside>
  );
}
