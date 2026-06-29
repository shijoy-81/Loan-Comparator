import { AlertTriangle, CheckCircle, ShieldAlert, FileText } from "lucide-react";
import { isCritical } from "./Analytics.jsx";

export default function MismatchSpotlight({ fields, systemType }) {
  const mismatches = fields.filter((f) => f.status === "MISMATCH");
  const mm = mismatches.length;

  return (
    <div>
      <div className="spotlight-title">
        <AlertTriangle size={17} color="#C62828" />
        Mismatch Spotlight — {mm} field{mm !== 1 ? "s" : ""} require attention
      </div>

      {mismatches.length > 0 ? (
        mismatches.map((f, i) => {
          const crit = isCritical(f.field_name);
          return (
            <div key={i} className={`mismatch-card${crit ? " critical" : ""}`}>
              <div className="mc-field">
                <AlertTriangle size={14} />
                {f.field_name}
                {crit && <span className="critical-badge"><ShieldAlert size={10} /> Critical</span>}
              </div>
              <div className="mc-row">
                <FileText size={13} color="#6B7C93" />
                Loan Application: <code>{f.value_loan || "—"}</code>
              </div>
              <div className="mc-row">
                <FileText size={13} color="#6B7C93" />
                {systemType} Output: <code>{f.value_system || "—"}</code>
              </div>
            </div>
          );
        })
      ) : (
        <div className="no-mismatch">
          <CheckCircle size={18} color="#2E7D32" /> No mismatches found.
        </div>
      )}
    </div>
  );
}
