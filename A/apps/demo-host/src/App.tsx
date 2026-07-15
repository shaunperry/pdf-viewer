// Host shell: shows the attachment list, and mounts the SDK viewer over it when
// a file is opened — demonstrating SDK ↔ client-app integration.
import { useState } from 'react';
import { PdfViewer } from '@pdf-viewer/core';
import { AttachmentList } from './AttachmentList';
import type { Attachment } from './data';

export default function App() {
  const [open, setOpen] = useState<Attachment | null>(null);

  return (
    <>
      <AttachmentList onOpen={setOpen} />

      {open && (
        <div className="viewer-overlay" role="dialog" aria-modal="true">
          {/* keyed by url so switching documents re-inits the SDK cleanly */}
          <PdfViewer
            key={open.url}
            document={open.url!}
            fileName={open.name}
            config={{ scrollMode: 'continuous', zoom: 1.25 }}
            onBack={() => setOpen(null)}
            onReady={(m) => console.log('[host] viewer ready:', m)}
            onExport={(bytes) => console.log('[host] exported bytes:', bytes.length)}
            onError={(e) => console.error('[host] viewer error:', e)}
          />
        </div>
      )}
    </>
  );
}
