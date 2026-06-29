import { useState } from "react";
import { Zap, Info, AlertTriangle } from "lucide-react";
import DropZone from "./DropZone.jsx";
import ResultsView from "./ResultsView.jsx";

export default function CompareTab({ systemType, systemLabel, activeSection, onResults }) {
  const [loanFile, setLoanFile]     = useState(null);
  const [systemFile, setSystemFile] = useState(null);
  const [loading, setLoading]       = useState(false);
  const [result, setResult]         = useState(null);
  const [error, setError]           = useState(null);

  async function handleCompare() {
    if (!loanFile || !systemFile) return;
    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const form = new FormData();
      form.append("loan", loanFile);
      form.append("system", systemFile);
      form.append("systemType", systemType);

      const res = await fetch("/api/compare", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Server error");
      setResult(data);
      onResults?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const canCompare = !!loanFile && !!systemFile && !loading;

  return (
    <div>
      {/* Upload + button always visible */}
      <div className="upload-grid">
        <DropZone
          label="Loan Application"
          description="Upload the participant loan application form (source of truth)."
          file={loanFile}
          onFile={setLoanFile}
          onRemove={() => { setLoanFile(null); setResult(null); }}
        />
        <DropZone
          label={systemLabel}
          description={`Upload the ${systemLabel} recordkeeping output.`}
          file={systemFile}
          onFile={setSystemFile}
          onRemove={() => { setSystemFile(null); setResult(null); }}
        />
      </div>

      <button className="compare-btn" disabled={!canCompare} onClick={handleCompare}>
        <Zap size={16} />
        Compare — Loan vs {systemType}
      </button>

      {(!loanFile || !systemFile) && !result && (
        <div className="info-box">
          <Info size={15} style={{ flexShrink: 0, marginTop: 1 }} />
          Upload both documents above to enable comparison.
        </div>
      )}

      {loading && (
        <div className="loader-wrap">
          <div className="spinner" />
          <p>Extracting and comparing fields with AI…</p>
        </div>
      )}

      {error && (
        <div className="error-box">
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          {error}
        </div>
      )}

      {result && !loading && (
        <div style={{ marginTop: 28 }}>
          <ResultsView result={result} systemType={systemType} activeSection={activeSection} />
        </div>
      )}
    </div>
  );
}
