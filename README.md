# BriefReady — Transforming Complexity into Clarity

> **Live App:** **https://briefready-i8xk.onrender.com** &nbsp;·&nbsp; **Health Check:** [https://briefready-i8xk.onrender.com/api/health](https://briefready-i8xk.onrender.com/api/health)
>
> **Team CodeCaines** · Sharan Krishna SS · R Mohammed Aariz Dhayan · A R Mohamed Arshad · A Arya
>
> An evidence-backed AI requirement intelligence platform that transforms unstructured client requests into structured, editable, sign-off-ready project briefs — **without fabricating assumptions as facts**.

---

## Live Product Screenshots

![BriefReady Overview — 5 KPI tiles & side-by-side Original Request (Verbatim)](docs/screenshots/overview-desktop.png)

![BriefReady Evidence Explorer — Live Hybrid AI (Gemini) with clickable verbatim quotes](docs/screenshots/evidence-hybrid-ai.png)

---

## Brand & Design System

| Token | Hex | Usage |
| --- | --- | --- |
| **Midnight Teal** | `#19343A` | Primary sidebar, hero surface, dark code/message composer, headings |
| **Muted Copper** | `#C98B68` | Primary accents, active indicators, unclear/vague phrase highlights |
| **Warm Ivory** | `#F2EEE5` | Workspace canvas and soft editorial surfaces |
| **Sage Grey** | `#8CA6A0` | Secondary metadata, confirmed highlights, muted structural borders |
| **Graphite** | `#25282B` | High-contrast body copy |

Typography: **Manrope** (headings) · **Inter** (body) · **IBM Plex Mono** (technical labels, REQ IDs, source quotes).

---

## What BriefReady Solves

Freelancers and small teams routinely receive chat/email requests such as *"Build a modern website quickly."* Guessing page count, scope, content ownership, deadline, budget, or acceptance criteria causes scope disputes and missed deadlines.

BriefReady keeps the **exact original wording visible side-by-side**, separates every statement into **Confirmed**, **Unclear**, or **Missing**, verifies every cited quote verbatim against the source text, detects contradictions and vague wording, builds an **editable brief + deliverables checklist** (marking unresolved fields **To be confirmed**), and outputs prioritised client questions (**P1 High · P2 Medium · P3 Low**) ready to copy or export as **Markdown (`.md`)**, **Plain Text (`.txt`)**, **JSON (`.json`)**, or **Print / PDF**.

---

## 6-Layer Intelligence Pipeline & 3 Signature Innovations

| Layer | Capability |
| --- | --- |
| **L1** | **Requirement Extraction** — deliverables, features, constraints, timelines, budgets, responsibilities, acceptance criteria, and audience (with explicit negation/removal guard). |
| **L2** | **Ambiguity Intelligence** — flags 35+ subjective/vague expressions (`modern`, `simple`, `ASAP`, `quickly`, `affordable`, `etc.`) with offsets, reasons, and clarification hints. |
| **L3** | **Evidence Validation** — strict verbatim quote verifier (`originalRequest.slice(quoteStart, quoteEnd) === sourceQuote`). Unverified LLM claims auto-downgrade from `Confirmed` → `Unclear`. |
| **L4** | **Contradiction Detection** *(Innovation 01)* — flags conflicting instructions (e.g., *offline-only* vs *Stripe online payments*, *static only* vs *auth/admin*, *tight budget/timeline* vs *AI chat*) with clickable Quote A & Quote B. |
| **L5** | **Completeness Analysis** — audits 10 essential brief dimensions and marks unaddressed ones `Missing` — never guessed. |
| **L6** | **Risk Intelligence** — scores High/Medium/Low risks with actionable mitigations linked to requirement IDs. |

1. **Contradiction Detection** (`Evidence Explorer`)
2. **Change Impact Analyzer** (`Change Impact`) — diffs revised client requests against the baseline brief (`Added` / `Removed` / `Modified`, before/after quotes, Clarity Delta, new contradictions).
3. **Definition of Done Generator** (`Definition of Done`) — converts **Confirmed** requirements only into checkable **Given / When / Then** acceptance criteria and sign-off scenarios.

---

## Quick Start

**Prerequisites:** Node.js 20+ and npm (verified on Node v24.14.1).

```bash
# 1. Install dependencies
npm install

# 2. Run automated tests (Vitest)
npm test

# 3. Build production frontend + shared Node server engine
npm run build

# 4. Run full-stack server (API + built UI)
npm start
```

- Production server: `http://localhost:8787`
- Development frontend (`npm run dev`): `http://localhost:5173` (proxies `/api/*` to `:8787`; also works offline/statically with the shared browser engine!)

---

## Configuring a Real LLM Provider (Optional Server-Side Hybrid Mode)

BriefReady runs in **transparent Deterministic Local Mode by default** (zero API keys required, zero data leaves the device, clearly labelled in the UI). To enable real LLM enhancement **strictly server-side** with timeout, bounded retry, Zod v4 validation, and L3 verbatim quote verification:

1. Copy `.env.example` to `.env` (never commit `.env`).
2. Choose **Option A — Google Gemini Interactions API** (`POST /v1beta/interactions`):
   ```env
   LLM_PROVIDER=gemini
   GEMINI_API_KEY=<your-gemini-key>
   GEMINI_MODEL=gemini-3.5-flash-lite
   GEMINI_FALLBACK_MODELS=gemini-3.1-flash-lite,gemini-4-hydrogen
   ```
3. Or **Option B — OpenAI / OpenAI-Compatible API** (Groq, OpenRouter, Ollama, etc.):
   ```env
   LLM_PROVIDER=openai
   OPENAI_API_KEY=<your-api-key>
   OPENAI_BASE_URL=https://api.openai.com/v1
   OPENAI_MODEL=gpt-4o-mini
   ```
4. Restart with `npm start` (`.env` loads automatically!).

All AI-discovered requirements and subtle contradictions pass through **Layer 3 Verbatim Quote Verification** and **automatically recalculate** Clarity Score, Definition of Done, Editable Brief, Deliverables Checklist, Risks, and L1–L6 layer counts.

### One-Click Deployment Configs Included
- **Render (full-stack Node + live Gemini):** [`render.yaml`](render.yaml) — add `GEMINI_API_KEY` inside Render Environment Variables.
- **Vercel (static zero-backend mode):** [`vercel.json`](vercel.json) — runs the shared deterministic 6-layer engine directly in the browser.

---

## API Endpoints (`server/index.mjs`)

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service status, active LLM provider/model (never exposes secrets), persistence mode. |
| `POST` | `/api/analyze` | Zod-validated request analysis (rate-limited, deterministic + optional LLM hybrid pass with L3 quote guard). |
| `POST` | `/api/diff` | Zod-validated baseline vs revised Change Impact comparison (no `z.any()`). |
| `GET` | `/api/briefs` | Lists opt-in server-saved briefs. |
| `GET` | `/api/briefs/:id` | Retrieves one saved brief by validated ID. |
| `POST` | `/api/briefs` | Stores a Zod-validated brief atomically (`.tmp` → rename). |
| `DELETE` | `/api/briefs/:id` | Removes a saved brief by validated ID. |

---

## Security & Privacy Highlights

- **API keys stay strictly server-side**; zero secret exposure in frontend bundles or `/api/health`.
- **Zod v4** (`zod@4.6.7`, patching `GHSA-mrhx-c7xc-m3w5`) validates every API input, LLM output, and persistence record.
- **No silent data retention**: client requests are only saved when the user explicitly clicks **Save**; includes in-app confirmation dialogs to delete items or wipe local storage.
- **Security headers**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, disabled `x-powered-by`, `256kb` JSON cap, and per-IP sliding-window rate limiting on `/api/analyze` and `/api/diff`.
- **Honest error handling**: unified `copyTextToClipboard` helper never fakes copy success; real 4xx validation errors propagate cleanly instead of being swallowed.

---

## Documentation

- [Architecture & Technical Decisions](docs/ARCHITECTURE.md)
- [AI, APIs, Libraries & Disclosure](docs/AI_AND_SOURCES_DISCLOSURE.md)
- [Privacy, Security & Accessibility](docs/PRIVACY_SECURITY_ACCESSIBILITY.md)
- [Testing & Reliability Report](docs/TESTING_REPORT.md)
- [Team Contributions (CodeCaines)](docs/TEAM_CONTRIBUTIONS.md)
- [Live Demo Script](docs/DEMO_SCRIPT.md)
- [Known Limitations & Roadmap](docs/ROADMAP.md)
