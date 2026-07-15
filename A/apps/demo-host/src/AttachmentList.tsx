// The host "client app": an attachment table (inspired by the reference video).
// Clicking a PDF row opens it in the embedded SDK viewer.
import { attachments, type Attachment } from './data';

const FileIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2f6db1" strokeWidth="2">
    <path d="M14 3v4a1 1 0 0 0 1 1h4" />
    <path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2Z" />
    <path d="m10 12 4 2-4 2z" fill="#2f6db1" />
  </svg>
);

export function AttachmentList({ onOpen }: { onOpen: (a: Attachment) => void }) {
  return (
    <div className="host">
      <header className="host-top">
        <div className="host-title-row">
          <h1>Attachments</h1>
          <div className="host-actions">
            <button className="host-btn">S-scan</button>
            <button className="host-btn">Download All ▾</button>
            <button className="host-btn host-btn-primary">+ Add Tab</button>
          </div>
        </div>
      </header>

      <section className="host-panel">
        <div className="host-panel-head">
          <span className="host-folder">📂 Attachment — Main</span>
          <button className="host-actions-menu">Actions ▾</button>
        </div>

        <table className="host-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Format</th>
              <th>Uploaded On</th>
              <th>Uploaded By</th>
              <th className="right">Action</th>
            </tr>
          </thead>
          <tbody>
            {attachments.map((a) => {
              const openable = a.format === 'pdf' && !!a.url;
              return (
                <tr key={a.id} className={openable ? 'is-openable' : ''}>
                  <td>
                    <button
                      className="host-name"
                      disabled={!openable}
                      onClick={() => openable && onOpen(a)}
                      title={openable ? 'Open in viewer' : 'Preview not available'}
                    >
                      <FileIcon /> {a.name}
                    </button>
                  </td>
                  <td>{a.format}</td>
                  <td>{a.uploadedOn}</td>
                  <td>{a.uploadedBy}</td>
                  <td className="right">
                    {openable ? (
                      <button className="host-link" onClick={() => onOpen(a)}>Open</button>
                    ) : (
                      <span className="host-dim">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
