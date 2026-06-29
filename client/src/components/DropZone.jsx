import { useRef, useState } from "react";
import { Upload, FileText, X } from "lucide-react";

export default function DropZone({ label, description, file, onFile, onRemove }) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f?.type === "application/pdf") onFile(f);
  }

  function handleChange(e) {
    const f = e.target.files[0];
    if (f) onFile(f);
  }

  return (
    <div className="card">
      <div className="card-header">
        <FileText size={15} color="#1565C0" />
        <h4>{label}</h4>
      </div>
      <p>{description}</p>

      {!file ? (
        <div
          className={`drop-zone${dragging ? " dragging" : ""}`}
          onClick={() => inputRef.current.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div className="dz-icon"><Upload size={28} /></div>
          <div className="dz-label">Click or drag & drop a PDF</div>
          <div className="dz-sub">Max 20 MB</div>
          <input ref={inputRef} type="file" accept=".pdf" onChange={handleChange} />
        </div>
      ) : (
        <div className="file-badge">
          <FileText size={18} color="#1565C0" style={{ flexShrink: 0 }} />
          <div>
            <div className="fb-name">{file.name}</div>
            <div className="fb-size">{(file.size / 1024).toFixed(1)} KB</div>
          </div>
          <button className="fb-remove" onClick={onRemove} title="Remove file">
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
