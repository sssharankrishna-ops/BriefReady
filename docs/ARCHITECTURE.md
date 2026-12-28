# Architecture & Key Technical Decisions

## System Overview

BriefReady uses a **single-engine, dual-execution architecture**: the exact same TypeScript 6-layer requirement intelligence engine (`src/engine/`) runs inside **both** the browser (for instant, zero-setup static deployment and offline reliability) and the optional **Node.js / Express 5 backend** (for Zod-validated REST endpoints, local JSON persistence, and optional Gemini hybrid enhancement).

```mermaid
flowchart TD
    User["User (Browser UI - React 19 + Tailwind v4)"]
    Intake["IntakeView (Paste Request)"]
    Source["SourcePanel (Verbatim Highlighted Text)"]
    API["Express 5 API (/api/analyze, /api/diff, /api/briefs)"]
    Local["Browser Fallback Engine (src/engine/)"]
    Gemini["Optional Gemini REST API (GEMINI_API_KEY)"]
    Guard["L3 Verbatim Evidence Guard (Zod + Offset Match)"]
    Store["Local Storage / Optional .data/briefs.json"]

    User --> Intake
    Intake --> API
    API -. "Offline / static deploy" .-> Local
    API --> Local
    API -. "If key configured & toggled" .-> Gemini
    Gemini --> Guard
    Local --> Guard
    Guard --> Source
    Guard --> Store
```

## Evolution From Round 1 Pitch Deck (Slide 8)

Slide 8 of Team CodeCaines' Round 1 pitch deck explicitly noted: *"These are proposed architecture choices. None of this is built yet unless the project team confirms it."* During the build phase, we made these documented, pragmatic refinements:

| Layer | Round 1 Proposal | Implemented Choice | Rationale |
| --- | --- | --- | --- |
| Frontend | React + Tailwind CSS | React 19 + Vite 6 + Tailwind CSS v4 + TypeScript | Matches pitch deck; adds strict typing and fast static bundling. |
| Backend | Python FastAPI | Node.js + Express 5 | Verified local runtime is Node v24.14.1 (Python not pre-installed). Eliminates runtime setup friction and allows **sharing one TypeScript engine** across client and server with zero code duplication. |
| Validation | Pydantic | Zod (`src/types/brief.ts` + `server/index.mjs`) | Equivalent runtime schema validation with TypeScript inference and malformed-response protection. |
| AI / NLP | LLM API + NLP techniques | Deterministic 6-layer NLP engine + optional Gemini REST hybrid mode | Guarantees 100% reproducible, zero-hallucination core workflow even without API keys or internet access; optional LLM suggestions still pass through the strict L3 quote verifier. |
| Storage | PostgreSQL or SQLite | Browser `localStorage` + optional server JSON store (`.data/briefs.json`) | Zero database setup for single-user evaluation; explicit "Clear local data" button honours minimal retention. Ready to swap behind `readStoredBriefs`/`writeStoredBriefs` for Postgres/SQLite in production. |
| Deployment | Vercel + Render | Single deployable bundle (static Vercel/Netlify *or* unified Node Render service) | Guaranteed working live demo with zero cold-start backend dependency. |

## Clarity Score Formula (Auditable)

Instead of an opaque AI percentage, BriefReady computes and displays an explicit breakdown:

```text
score = clamp(8, 98, 24 + confirmedPoints - missingPenalty - vaguePenalty - conflictPenalty)
```

- `confirmedPoints = min(72, confirmed * 9 + (hasConfirmedDeliverable ? 6 : 0))`
- `missingPenalty = min(42, missing * 4)`
- `vaguePenalty = min(20, vagueTerms * 4 + unclear * 2)`
- `conflictPenalty = min(35, contradictions * 14)`
