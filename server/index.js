import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import Anthropic from "@anthropic-ai/sdk";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(cors());
app.use(express.json());

const SYSTEM_PROMPT = (systemType) => `You are a retirement plan document expert.
Compare a participant Loan Application form against a ${systemType} system output document.
The Loan Application is the SOURCE OF TRUTH. Extract every field from it.
Return ONLY a valid JSON object — no markdown, no preamble:
{
  "loan_doc": "...",
  "system_doc": "...",
  "fields": [
    {
      "field_name": "Human readable field label",
      "category": "Category (Participant Info | Loan Details | Payment Terms | Signatures | Amortization)",
      "value_loan": "value from loan application or null",
      "value_system": "value from ${systemType} output or null",
      "status": "MATCH | MISMATCH | NOT_AVAILABLE"
    }
  ]
}
Rules:
- Extract ALL fields: name, SSN, address, email, phone, city, state, zip, plan name, purpose, amount, duration, payroll frequency, first payment date, interest rate, marital status, spouse name, consent date, notary, authorized signer, signatures, amortization summary, totals
- MATCH if semantically equivalent (ignore formatting)
- MISMATCH if both present but values differ
- NOT_AVAILABLE if field has no equivalent in ${systemType} output
- Summarize amortization as a group`;

// Health check
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.post("/api/compare", upload.fields([{ name: "loan" }, { name: "system" }]), async (req, res) => {
  try {
    const { systemType } = req.body;
    if (!req.files?.loan || !req.files?.system) {
      return res.status(400).json({ error: "Both loan and system PDF files are required." });
    }
    if (!systemType) {
      return res.status(400).json({ error: "systemType (Omni or Relius) is required." });
    }

    const loanFile = req.files.loan[0];
    const systemFile = req.files.system[0];

    const b64Loan = loanFile.buffer.toString("base64");
    const b64System = systemFile.buffer.toString("base64");

    const response = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 8000,
      system: SYSTEM_PROMPT(systemType),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "document",
              source: { type: "base64", media_type: "application/pdf", data: b64Loan },
              title: `Loan Application: ${loanFile.originalname}`,
            },
            {
              type: "document",
              source: { type: "base64", media_type: "application/pdf", data: b64System },
              title: `${systemType} Output: ${systemFile.originalname}`,
            },
            { type: "text", text: `Compare the Loan Application against the ${systemType} output.` },
          ],
        },
      ],
    });

    let raw = response.content[0].text.trim();
    raw = raw.replace(/^```json\s*/, "").replace(/\s*```$/, "");
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}") + 1;
    if (start === -1 || end === 0) throw new Error("No JSON found in AI response");
    const result = JSON.parse(raw.slice(start, end));
    res.json(result);
  } catch (err) {
    console.error(err);
    const message = err?.error?.error?.message || err?.message || "Comparison failed";
    const isBilling = message.toLowerCase().includes("credit") || message.toLowerCase().includes("billing");
    res.status(500).json({
      error: isBilling
        ? "Anthropic API credits are exhausted. Please top up at console.anthropic.com → Plans & Billing."
        : message,
    });
  }
});

// Serve React build in production
const clientDist = path.join(__dirname, "../client/dist");
app.use(express.static(clientDist));
app.get("*", (req, res) => {
  res.sendFile(path.join(clientDist, "index.html"));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
