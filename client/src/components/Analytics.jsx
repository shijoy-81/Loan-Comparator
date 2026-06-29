import { Zap, PieChart, BarChart2, CheckCircle, ShieldAlert, AlertTriangle } from "lucide-react";
import DonutChart from "./DonutChart.jsx";

const CRITICAL_KEYS = ["ssn","social security","loan amount","amount","interest rate",
  "payment frequency","first payment","plan name","employee name","participant","duration","term"];

export function isCritical(name) {
  return CRITICAL_KEYS.some((k) => (name || "").toLowerCase().includes(k));
}

function CoverageBar({ label, val, total, color }) {
  const pct = Math.round((val / Math.max(total, 1)) * 100);
  return (
    <div className="cov-bar-wrap">
      <div className="cov-bar-label">
        {label} <span>({val} of {total})</span>
      </div>
      <div className="cov-bar-track">
        <div className="cov-bar-fill" style={{ width: `${pct}%`, background: color }}>
          <span>{pct}%</span>
        </div>
      </div>
    </div>
  );
}

export default function Analytics({ fields, systemType }) {
  const matches    = fields.filter((f) => f.status === "MATCH");
  const mismatches = fields.filter((f) => f.status === "MISMATCH");
  const naFields   = fields.filter((f) => f.status === "NOT_AVAILABLE");
  const total = fields.length;
  const m = matches.length, mm = mismatches.length, na = naFields.length;
  const critMM = mismatches.filter((f) => isCritical(f.field_name));

  let risk, riskClass, RiskIcon, riskDesc;
  if (critMM.length > 0) {
    risk = "HIGH RISK"; riskClass = "risk-high"; RiskIcon = ShieldAlert;
    riskDesc = "One or more critical fields (SSN, amount, rate) are mismatched. Immediate review required before processing.";
  } else if (mm / Math.max(total, 1) > 0.15 || mm > 0) {
    risk = "MEDIUM RISK"; riskClass = "risk-medium"; RiskIcon = AlertTriangle;
    riskDesc = mm / Math.max(total, 1) > 0.15
      ? "Several fields differ between the application and system output. Review recommended."
      : "Minor field differences detected. Review mismatched fields before processing.";
  } else {
    risk = "LOW RISK"; riskClass = "risk-low"; RiskIcon = CheckCircle;
    riskDesc = "All fields align between the loan application and system output. Safe to proceed.";
  }

  return (
    <div className="analytics-row">
      {/* Risk */}
      <div className="analytics-card">
        <div className="ac-label"><Zap size={13} /> Processing Risk</div>
        <div className={`risk-pill ${riskClass}`}><RiskIcon size={16} /> {risk}</div>
        <div className="risk-desc">{riskDesc}</div>
      </div>

      {/* Donut */}
      <div className="analytics-card">
        <div className="ac-label"><PieChart size={13} /> Field Status Distribution</div>
        <div className="donut-wrap">
          <DonutChart matches={m} mismatches={mm} na={na} total={total} />
          <div className="donut-legend">
            <div className="legend-item"><div className="legend-dot" style={{ background: "#0F9B6E" }} />Match <strong>{m}</strong></div>
            <div className="legend-item"><div className="legend-dot" style={{ background: "#D93649" }} />Mismatch <strong>{mm}</strong></div>
            <div className="legend-item"><div className="legend-dot" style={{ background: "#9EA8BB" }} />Not Available <strong>{na}</strong></div>
          </div>
        </div>
      </div>

      {/* Coverage bars */}
      <div className="analytics-card">
        <div className="ac-label"><BarChart2 size={13} /> Field Coverage — {systemType} vs Loan Application</div>
        <CoverageBar label="Matched Fields"         val={m}  total={total} color="#0F9B6E" />
        <CoverageBar label="Mismatched Fields"      val={mm} total={total} color="#D93649" />
        <CoverageBar label={`Not in ${systemType}`} val={na} total={total} color="#9EA8BB" />
      </div>
    </div>
  );
}
