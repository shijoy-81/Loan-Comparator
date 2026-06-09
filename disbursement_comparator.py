import streamlit as st
import anthropic
import base64
import json
import re

# ── Page config ────────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="Loan Document Comparator",
    page_icon="📋",
    layout="wide",
)

# ── CSS ────────────────────────────────────────────────────────────────────────
st.markdown("""
<style>
body, .stApp { background-color: #F0F4F8; }

.header-bar {
    background: linear-gradient(135deg, #0A2540 0%, #1A4A7A 100%);
    padding: 26px 36px 20px;
    border-radius: 10px;
    margin-bottom: 24px;
}
.header-bar h1 { color: #FFFFFF; font-size: 1.5rem; font-weight: 700; margin: 0; }
.header-bar p  { color: #A8C4E0; font-size: 0.83rem; margin: 5px 0 0; }

.section-card {
    background: #FFFFFF;
    border: 1.5px solid #D6E4F0;
    border-radius: 10px;
    padding: 20px 20px 16px;
    margin-bottom: 10px;
}
.section-card h4 {
    color: #0A2540; font-size: 0.82rem; font-weight: 700;
    letter-spacing: 0.7px; text-transform: uppercase; margin-bottom: 4px;
}
.section-card p { color: #6B7C93; font-size: 0.78rem; margin-bottom: 12px; }

.file-badge {
    background: #E8F4FD; border: 1px solid #AED6F1;
    border-radius: 6px; padding: 7px 12px; font-size: 0.79rem;
    color: #0A2540; margin-top: 6px;
}

.stButton > button {
    background: linear-gradient(135deg, #1565C0 0%, #0A2540 100%) !important;
    color: white !important; border: none !important;
    padding: 13px 40px !important; font-size: 0.92rem !important;
    font-weight: 700 !important; border-radius: 8px !important;
    letter-spacing: 0.4px !important;
}
.stButton > button:disabled {
    background: #B0BEC5 !important; cursor: not-allowed !important;
}

.summary-strip { display: flex; gap: 14px; margin-bottom: 20px; flex-wrap: wrap; }
.summary-card {
    flex: 1; min-width: 100px;
    background: #F8FAFD; border: 1px solid #D6E4F0;
    border-radius: 8px; padding: 12px 16px; text-align: center;
}
.summary-card .num { font-size: 1.7rem; font-weight: 800; }
.summary-card .lbl { font-size: 0.7rem; text-transform: uppercase;
                     letter-spacing: 0.5px; color: #6B7C93; margin-top: 2px; }
.num-match    { color: #2E7D32; }
.num-mismatch { color: #C62828; }
.num-na       { color: #546E7A; }
.num-total    { color: #1565C0; }

.results-box {
    background: #FFFFFF; border: 1px solid #D6E4F0;
    border-radius: 10px; padding: 24px 24px 18px; margin-top: 18px;
}
.results-box h3 { color: #0A2540; font-size: 0.98rem; font-weight: 700; margin-bottom: 18px; }

table.ctable { width: 100%; border-collapse: collapse; font-size: 0.83rem; }
table.ctable thead tr { background: #0A2540; }
table.ctable thead th {
    color: #FFF; font-weight: 600; text-align: left;
    padding: 11px 15px; font-size: 0.78rem; letter-spacing: 0.5px;
}
table.ctable tbody tr { border-bottom: 1px solid #EEF2F7; }
table.ctable tbody tr:hover { background: #F8FAFD; }
table.ctable tbody td { padding: 10px 15px; color: #2C3E50; vertical-align: middle; }
table.ctable tbody td:first-child { font-weight: 600; color: #0A2540; }
table.ctable tbody td:nth-child(2),
table.ctable tbody td:nth-child(3) { font-family: monospace; color: #374151; }

.cat-row td { background: #EBF4FF !important; color: #1565C0 !important;
              font-size: 0.73rem !important; font-weight: 700 !important;
              text-transform: uppercase; letter-spacing: 0.7px; padding: 7px 15px !important; }

.pill { display:inline-block; padding:3px 12px; border-radius:20px;
        font-size:0.74rem; font-weight:700; letter-spacing:0.4px; }
.pill-match    { background:#E8F5E9; color:#1B5E20; border:1px solid #A5D6A7; }
.pill-mismatch { background:#FFEBEE; color:#B71C1C; border:1px solid #EF9A9A; }
.pill-na       { background:#ECEFF1; color:#546E7A; border:1px solid #CFD8DC; }

.info-box {
    background:#EBF4FF; border-left:4px solid #1565C0;
    border-radius:6px; padding:12px 16px; color:#0A2540;
    font-size:0.82rem; margin-top:12px;
}

/* Tab styling */
.stTabs [data-baseweb="tab-list"] { gap: 8px; }
.stTabs [data-baseweb="tab"] {
    background: #FFFFFF; border: 1.5px solid #D6E4F0;
    border-radius: 8px 8px 0 0; padding: 10px 28px;
    font-weight: 600; color: #4A5568;
}
.stTabs [aria-selected="true"] {
    background: #0A2540 !important; color: #FFFFFF !important;
    border-color: #0A2540 !important;
}
</style>
""", unsafe_allow_html=True)

# ── Header ──────────────────────────────────────────────────────────────────────
st.markdown("""
<div class="header-bar">
    <h1>📋 Loan Document Comparator</h1>
    <p>Compare a Loan Application against Omni or Relius system output — AI-powered field extraction and validation</p>
</div>
""", unsafe_allow_html=True)

# ── Helpers ──────────────────────────────────────────────────────────────────────
def to_b64(f):
    f.seek(0)
    return base64.standard_b64encode(f.read()).decode("utf-8")

def file_badge(f):
    return f'<div class="file-badge">✅ &nbsp;<strong>{f.name}</strong> &nbsp;({f.size:,} bytes)</div>'

def run_comparison(b64_loan, b64_system, loan_name, system_name, system_type):
    client = anthropic.Anthropic()
    system_prompt = f"""You are a retirement plan document expert. 
Compare a participant Loan Application form against a {system_type} system output document.

The Loan Application is the SOURCE OF TRUTH. Extract every field from it.
For each field, find the equivalent in the {system_type} output and compare.

Return ONLY a valid JSON object — no markdown, no preamble:
{{
  "loan_doc": "...",
  "system_doc": "...",
  "fields": [
    {{
      "field_name": "Human readable field label",
      "category": "Category (e.g. Participant Info, Loan Details, Payment Terms, Signatures, Amortization)",
      "value_loan": "value from loan application or null",
      "value_system": "value from {system_type} output or null",
      "status": "MATCH | MISMATCH | NOT_AVAILABLE"
    }}
  ]
}}

Rules:
- Extract ALL fields visible in the Loan Application (participant name, SSN, address, email, phone, city, state, zip, plan name, loan purpose, loan amount, duration, payroll frequency, first payment date, interest rate, marital status, spouse name, spouse consent date, notary info, authorized signer, dates, signatures present yes/no, amortization summary, totals, etc.)
- status = MATCH if semantically equivalent (ignore formatting differences like $1,500 vs 1500.00 or date formats)
- status = MISMATCH if both present but values differ
- status = NOT_AVAILABLE if the {system_type} output has no equivalent field
- For amortization rows, summarize as a group (e.g. "26 bi-weekly payments of $60.31")
- Be thorough — missing fields in the system output are important findings
"""
    response = client.messages.create(
        model="claude-sonnet-4-5",
        max_tokens=8000,
        system=system_prompt,
        messages=[{
            "role": "user",
            "content": [
                {
                    "type": "document",
                    "source": {"type": "base64", "media_type": "application/pdf", "data": b64_loan},
                    "title": f"Loan Application: {loan_name}"
                },
                {
                    "type": "document",
                    "source": {"type": "base64", "media_type": "application/pdf", "data": b64_system},
                    "title": f"{system_type} Output: {system_name}"
                },
                {
                    "type": "text",
                    "text": f"Compare the Loan Application against the {system_type} output. Extract all fields from the Loan Application as reference."
                }
            ]
        }]
    )
    raw = response.content[0].text.strip()
    raw = re.sub(r"^```json\s*", "", raw)
    raw = re.sub(r"\s*```$", "", raw)
    # Find the JSON object boundaries robustly
    start = raw.find("{")
    end = raw.rfind("}") + 1
    if start == -1 or end == 0:
        raise ValueError("No JSON object found in response")
    raw = raw[start:end]
    return json.loads(raw)

def render_results(result, col_a_label, col_b_label):
    fields = result.get("fields", [])
    matches    = sum(1 for f in fields if f["status"] == "MATCH")
    mismatches = sum(1 for f in fields if f["status"] == "MISMATCH")
    na         = sum(1 for f in fields if f["status"] == "NOT_AVAILABLE")
    total      = len(fields)

    st.markdown(f"""
    <div class="results-box">
        <h3>📊 Comparison Results &nbsp;·&nbsp;
            <span style="color:#6B7C93;font-weight:400;font-size:0.82rem">
                {result.get('loan_doc','Loan Application')} vs {result.get('system_doc','System Output')}
            </span>
        </h3>
        <div class="summary-strip">
            <div class="summary-card"><div class="num num-total">{total}</div><div class="lbl">Total Fields</div></div>
            <div class="summary-card"><div class="num num-match">{matches}</div><div class="lbl">Match</div></div>
            <div class="summary-card"><div class="num num-mismatch">{mismatches}</div><div class="lbl">Mismatch</div></div>
            <div class="summary-card"><div class="num num-na">{na}</div><div class="lbl">Not Available</div></div>
        </div>
    """, unsafe_allow_html=True)

    rows_html = ""
    current_cat = None
    for f in fields:
        cat = f.get("category", "General")
        if cat != current_cat:
            current_cat = cat
            rows_html += f'<tr class="cat-row"><td colspan="4">{cat}</td></tr>'

        status = f.get("status", "")
        if status == "MATCH":
            pill = '<span class="pill pill-match">✓ Match</span>'
        elif status == "MISMATCH":
            pill = '<span class="pill pill-mismatch">⚠ Mismatch</span>'
        else:
            pill = '<span class="pill pill-na">— N/A</span>'

        val_a = f.get("value_loan") or "—"
        val_b = f.get("value_system") or "—"

        rows_html += f"""<tr>
            <td>{f.get('field_name','')}</td>
            <td>{val_a}</td>
            <td>{val_b}</td>
            <td>{pill}</td>
        </tr>"""

    st.markdown(f"""
        <table class="ctable">
            <thead><tr>
                <th style="width:26%">Field</th>
                <th style="width:28%">{col_a_label}</th>
                <th style="width:28%">{col_b_label}</th>
                <th style="width:18%">Status</th>
            </tr></thead>
            <tbody>{rows_html}</tbody>
        </table>
    </div>
    """, unsafe_allow_html=True)

# ── Tabs ────────────────────────────────────────────────────────────────────────
tab1, tab2 = st.tabs(["📘  Loan Application  vs  Omni", "📗  Loan Application  vs  Relius"])

# ════════════════════════════════════════════════════════
# TAB 1 — Loan vs Omni
# ════════════════════════════════════════════════════════
with tab1:
    st.markdown("<br>", unsafe_allow_html=True)
    c1, c2 = st.columns(2, gap="large")

    with c1:
        st.markdown("""
        <div class="section-card">
            <h4>📋 Loan Application</h4>
            <p>Upload the participant loan application form (source of truth).</p>
        </div>
        """, unsafe_allow_html=True)
        loan_omni = st.file_uploader("Loan Application", type=["pdf"], key="loan_omni", label_visibility="collapsed")
        if loan_omni:
            st.markdown(file_badge(loan_omni), unsafe_allow_html=True)

    with c2:
        st.markdown("""
        <div class="section-card">
            <h4>🖥️ Omni System Output</h4>
            <p>Upload the Omni recordkeeping system output (amortization schedule / transaction record).</p>
        </div>
        """, unsafe_allow_html=True)
        omni_doc = st.file_uploader("Omni Output", type=["pdf"], key="omni_doc", label_visibility="collapsed")
        if omni_doc:
            st.markdown(file_badge(omni_doc), unsafe_allow_html=True)

    st.markdown("<br>", unsafe_allow_html=True)
    btn1 = st.button("⚡ Compare — Loan vs Omni", key="btn_omni", disabled=(not loan_omni or not omni_doc))

    if not loan_omni or not omni_doc:
        st.markdown('<div class="info-box">📌 Upload both documents above to enable comparison.</div>', unsafe_allow_html=True)

    if btn1 and loan_omni and omni_doc:
        with st.spinner("🔍 Extracting and comparing fields with AI…"):
            try:
                result = run_comparison(
                    to_b64(loan_omni), to_b64(omni_doc),
                    loan_omni.name, omni_doc.name, "Omni"
                )
                render_results(result, "Loan Application", "Omni Output")
            except Exception as e:
                st.error(f"❌ Error: {e}")

# ════════════════════════════════════════════════════════
# TAB 2 — Loan vs Relius
# ════════════════════════════════════════════════════════
with tab2:
    st.markdown("<br>", unsafe_allow_html=True)
    c3, c4 = st.columns(2, gap="large")

    with c3:
        st.markdown("""
        <div class="section-card">
            <h4>📋 Loan Application</h4>
            <p>Upload the participant loan application form (source of truth).</p>
        </div>
        """, unsafe_allow_html=True)
        loan_relius = st.file_uploader("Loan Application", type=["pdf"], key="loan_relius", label_visibility="collapsed")
        if loan_relius:
            st.markdown(file_badge(loan_relius), unsafe_allow_html=True)

    with c4:
        st.markdown("""
        <div class="section-card">
            <h4>🖥️ Relius System Output</h4>
            <p>Upload the Relius disbursement transaction output file.</p>
        </div>
        """, unsafe_allow_html=True)
        relius_doc = st.file_uploader("Relius Output", type=["pdf"], key="relius_doc", label_visibility="collapsed")
        if relius_doc:
            st.markdown(file_badge(relius_doc), unsafe_allow_html=True)

    st.markdown("<br>", unsafe_allow_html=True)
    btn2 = st.button("⚡ Compare — Loan vs Relius", key="btn_relius", disabled=(not loan_relius or not relius_doc))

    if not loan_relius or not relius_doc:
        st.markdown('<div class="info-box">📌 Upload both documents above to enable comparison.</div>', unsafe_allow_html=True)

    if btn2 and loan_relius and relius_doc:
        with st.spinner("🔍 Extracting and comparing fields with AI…"):
            try:
                result = run_comparison(
                    to_b64(loan_relius), to_b64(relius_doc),
                    loan_relius.name, relius_doc.name, "Relius"
                )
                render_results(result, "Loan Application", "Relius Output")
            except Exception as e:
                st.error(f"❌ Error: {e}")
