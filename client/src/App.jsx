import { useState } from "react";
import {
  FileSearch,
  BarChart2,
  AlertTriangle,
  Table,
  ClipboardList,
} from "lucide-react";
import CompareTab from "./components/CompareTab.jsx";

const COMPARISONS = [
  { id: "omni",   label: "Loan Application vs Omni",   systemType: "Omni",   systemLabel: "Omni System Output" },
  { id: "relius", label: "Loan Application vs Relius", systemType: "Relius", systemLabel: "Relius System Output" },
];

const RESULT_SECTIONS = [
  { id: "analytics", label: "Analytics & Insights",  icon: BarChart2 },
  { id: "mismatch",  label: "Mismatch Spotlight",     icon: AlertTriangle },
  { id: "table",     label: "Full Field Comparison",  icon: Table },
];

export default function App() {
  const [activeTab, setActiveTab]         = useState("omni");
  const [activeSection, setActiveSection] = useState("analytics");
  const [hasResults, setHasResults]       = useState({ omni: false, relius: false });

  function handleComparisonClick(id) {
    setActiveTab(id);
    setActiveSection("analytics");
  }

  function handleSectionClick(id) {
    if (!hasResults[activeTab]) return;
    setActiveSection(id);
  }

  const currentHasResults = hasResults[activeTab];

  return (
    <div className="app-shell">
      <div className="header-bar">
        <ClipboardList size={28} className="header-logo" />
        <div>
          <h1>Loan Document Comparator</h1>
          <p>AI-powered field extraction and validation across Omni and Relius systems</p>
        </div>
      </div>

      <div className="body-row">
        <nav className="sidebar">
          <div className="sidebar-section-label">Comparisons</div>
          {COMPARISONS.map((t) => (
            <button
              key={t.id}
              className={`sidebar-item${activeTab === t.id ? " active" : ""}`}
              onClick={() => handleComparisonClick(t.id)}
            >
              <FileSearch size={16} className="icon" />
              {t.label}
            </button>
          ))}

          <div className="sidebar-section-label">Results</div>
          {RESULT_SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`sidebar-item${!currentHasResults ? " disabled" : activeSection === id ? " active" : ""}`}
              onClick={() => handleSectionClick(id)}
              disabled={!currentHasResults}
            >
              <Icon size={16} className="icon" />
              {label}
            </button>
          ))}
        </nav>

        <main className="main-content">
          {COMPARISONS.map((t) => (
            <div key={t.id} style={{ display: activeTab === t.id ? "block" : "none" }}>
              <CompareTab
                systemType={t.systemType}
                systemLabel={t.systemLabel}
                activeSection={activeSection}
                onResults={() => {
                  setHasResults((prev) => ({ ...prev, [t.id]: true }));
                  setActiveSection("analytics");
                }}
              />
            </div>
          ))}
        </main>
      </div>
    </div>
  );
}
