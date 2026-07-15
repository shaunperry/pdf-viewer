// Public SDK component. The host mounts this with a document + config and
// listens to events; it never touches PDF.js/pdf-lib directly.
import { useEffect } from 'react';
import { useViewerStore } from './store';
import type { PdfViewerProps } from './types';
import { Toolbar } from './components/Toolbar';
import { ViewerCanvas } from './components/ViewerCanvas';
import { ThumbnailRail } from './components/ThumbnailRail';
import { EditorGrid } from './components/EditorGrid';

export function PdfViewer(props: PdfViewerProps) {
  const { document: source, config, fileName = 'document.pdf', onBack } = props;
  const status = useViewerStore((s) => s.status);
  const error = useViewerStore((s) => s.error);
  const mode = useViewerStore((s) => s.mode);
  const init = useViewerStore((s) => s.init);

  useEffect(() => {
    init(source, config ?? {}, {
      onReady: props.onReady,
      onPageChange: props.onPageChange,
      onExport: props.onExport,
      onError: props.onError,
    });
    // Re-init when the document source changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  return (
    <div className="pv-root">
      {status === 'ready' && <Toolbar fileName={fileName} onBack={onBack} />}

      <div className="pv-body">
        {status === 'loading' && <div className="pv-state">Loading document…</div>}
        {status === 'error' && (
          <div className="pv-state pv-state-error">Failed to load document: {error}</div>
        )}
        {status === 'ready' &&
          (mode === 'view' ? (
            <div className="pv-view-layout">
              <ThumbnailRail />
              <ViewerCanvas />
            </div>
          ) : (
            <EditorGrid />
          ))}
      </div>
    </div>
  );
}
