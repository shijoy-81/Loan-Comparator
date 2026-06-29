import { CheckCircle2, XCircle, MinusCircle, BarChart2, AlertTriangle, Table } from "lucide-react";
import Analytics, { isCritical } from "./Analytics.jsx";
import MismatchSpotlight from "./MismatchSpotlight.jsx";

const STATUS_PILL = {
  MATCH:         <span className="pill pill-match"><CheckCircle2 size={11} /> Match</span>,
  MISMATCH:      <span className="pill pill-mismatch"><XCircle size={11} /> Mismatch</span>,
  NOT_AVAILABLE: <span className="pill pill-na"><MinusCircle size={11} /> N/A</span>,
};

const SECTION_TITLES = {
  analytics: { icon: BarChart2,     label: "Analytics & Insights"  },
  mismatch:  { icon: AlertTriangle, label: "Mismatch Spotlight"     },
  table:     { icon: Table,         label: "Full Field Comparison"  },
};

export default function ResultsView({ result, systemType, activeSection }) {
  const fields = result.fields || [];
  const m  = fields.filter((f) => f.status === "MATCH").length;
  const mm = fields.filter((f) => f.status === "MISMATCH").length;
  const na = fields.filter((f) => f.status === "NOT_AVAILABLE").length;

  const { icon: SectionIcon, label: sectionLabel } = SECTION_TITLES[activeSection] || SECTION_TITLES.analytics;

  // Build table rows
  let currentCat = null;
  const rows = [];
  for (const f of fields) {
    const cat = f.category || "General";
    if (cat !== currentCat) {
      currentCat = cat;
      rows.push(<tr key={`cat-${cat}`} className="cat-row"><td colSpan={4}>{cat}</td></tr>);
    }
    const crit = f.status === "MISMATCH" && isCritical(f.field_name);
    rows.push(
      <tr key={f.field_name + cat}>
        <td>{f.field_name}{crit ? " ⚡" : ""}</td>
        <td>{f.value_loan   || "—"}</td>
        <td>{f.value_system || "—"}</td>
        <td>{STATUS_PILL[f.status] ?? STATUS_PILL.NOT_AVAILABLE}</td>
      </tr>
    );
  }

  return (
    <div>
      {/* Summary strip — always visible */}
      <div className="summary-strip">
        {[
          { num: fields.length, label: "Total Fields", color: "#1565C0" },
          { num: m,             label: "Match",         color: "#2E7D32" },
          { num: mm,            label: "Mismatch",      color: "#C62828" },
          { num: na,            label: "Not Available", color: "#546E7A" },
        ].map(({ num, label, color }) => (
          <div className="summary-card" key={label}>
            <div className="sc-num" style={{ color }}>{num}</div>
            <div className="sc-label">{label}</div>
          </div>
        ))}
      </div>

      {/* Section heading */}
      <div className="section-title">
        <SectionIcon size={18} color="#1565C0" /> {sectionLabel}
      </div>

      {/* Active section content */}
      {activeSection === "analytics" && (
        <Analytics fields={fields} systemType={systemType} />
      )}

      {activeSection === "mismatch" && (
        <MismatchSpotlight fields={fields} systemType={systemType} />
      )}

      {activeSection === "table" && (
        <div className="table-wrap">
          <table className="ctable">
            <thead>
              <tr>
                <th style={{ width: "26%" }}>Field</th>
                <th style={{ width: "28%" }}>Loan Application</th>
                <th style={{ width: "28%" }}>{systemType} Output</th>
                <th style={{ width: "18%" }}>Status</th>
              </tr>
            </thead>
            <tbody>{rows}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
