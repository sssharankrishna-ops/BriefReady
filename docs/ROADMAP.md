# Known Limitations & Realistic Roadmap

## Known Limitations (Honest Assessment)

1. **Rule-based baseline coverage:** In default deterministic mode (zero API keys), extraction uses curated domain patterns tailored to web, mobile, e-commerce, and SaaS briefs. Highly unusual phrasing, metaphors, or non-English requests may be missed unless optional Gemini hybrid mode is enabled.
2. **Single-request intake:** Core MVP accepts one pasted request (plus one revised request for Change Impact comparison). It does not yet parse PDFs, Figma links, audio voice notes, or multi-thread email attachments.
3. **Single-user persistence:** Saved briefs live in browser `localStorage` (or optional local `.data/briefs.json` on the API server). There is no multi-user authentication or shared team workspace yet.
4. **Heuristic effort impact:** Change Impact Analyzer classifies scope impact qualitatively (`High` / `Medium` / `Low`) rather than estimating exact hours or pricing.
5. **User testing:** Add actual structured feedback from 3–5 target users (freelancers/students/founders) once collected before final Round 3 submission.

## Realistic Roadmap

### Short Term (Next 2–4 Weeks)
- Add **structured user testing feedback log** and tune rule lexicon for additional wording variants (healthcare, edtech, agency retainers).
- Add **drag-and-drop `.txt` / `.eml` file upload** with automatic quoted-reply stripping.
- Add **direct side-by-side inline diff highlighting** inside the Change Impact Analyzer.

### Medium Term (1–3 Months)
- **PostgreSQL / SQLite database adapter** with user accounts and multi-project folders (replacing `.data/briefs.json`).
- **Shareable read-only client link** where clients can answer P1–P3 questions directly and auto-update `To be confirmed` fields back into `Confirmed` with timestamped audit logs.
- **DOCX and branded PDF export** templates for client proposals and statements of work.

### Long Term (3–6 Months)
- **Approval & revision-history workflows** for digital agencies (multi-stakeholder sign-off).
- **Change-order cost/timeline impact templates** tied to freelancer rate cards.
- **Optional integrations** (Slack/Email forward-to-brief, Notion, Linear, Jira export).
