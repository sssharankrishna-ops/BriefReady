# Privacy, Security, Accessibility & Responsible Design

## 1. Evidence-Based & Anti-Hallucination Design
- **Verbatim Quote Guarantee (Layer 3):** Every `Confirmed` and `Unclear` requirement cites an exact character-offset slice of the pasted request (`originalRequest.slice(quoteStart, quoteEnd) === sourceQuote`).
- **Automatic Downgrade:** If an optional LLM returns a quote that does not exist verbatim in the original request, the engine sets `evidenceVerified = false` and downgrades the item from `Confirmed` to `Unclear`.
- **No Silent Assumptions:** Unstated critical dimensions (page count, deadline, budget, content ownership, acceptance criteria, approver, maintenance) are explicitly labelled `Missing` in the review and `To be confirmed` in the brief.
- **Zero Fabricated Acceptance Tests:** Innovation 03 (Definition of Done Generator) runs *only* on `Confirmed` requirements with verified quotes.

## 2. Human Oversight
- Users can **override any requirement's classification** (`Confirmed` / `Unclear` / `Missing`) directly inside the Evidence Explorer — Clarity Score and metrics recalculate immediately.
- Every brief field, deliverables checklist item, and client clarification question is **inline-editable** before copying or exporting.
- The brief includes a permanent guardrail banner reminding teams that BriefReady outputs are **draft decision aids, not binding agreements**.

## 3. Privacy & Data Handling
- **Local-first by default:** In deterministic mode, zero request text leaves the user's device.
- **Minimal retention:** Saved briefs live in browser `localStorage` only when the user explicitly clicks **Save** (capped at 20 records) and can be deleted individually or wiped via **Clear local data**.
- **No secret exposure:** Optional `GEMINI_API_KEY` stays strictly server-side in environment variables (never bundled into `dist/`, never returned by `/api/health`, never logged). `.env` and `.data/` are gitignored.
- **Optional persistence cap:** Server `.data/briefs.json` stores at most 50 records and validates brief IDs via strict regex (`/^BR-[A-Z0-9-]+$/i`).

## 4. Security Controls
- Strict **Zod validation** on all API inputs (`request` capped at 25,000 chars, non-empty trimmed string).
- Express `x-powered-by` disabled, JSON payload capped at `256kb`, allow-listed CORS origins.
- Security response headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
- Zero `dangerouslySetInnerHTML` usage across React components — all user text is rendered safely via React escaping.
- Print stylesheet cleanly hides navigation chrome when exporting to PDF.

## 5. Accessibility (WCAG 2.1 AA Practices)
- Semantic landmarks (`<aside>`, `<main>`, `<header>`, `<nav>`, `<section>`, `<article>`).
- Explicit `aria-label`, `htmlFor`/`id` bindings, `role="alert"` on errors, and `role="status"` / `aria-live="polite"` on transient notifications.
- High-contrast colour pairs tailored from the slate-teal/stone palette (e.g., `#162E34` on `#F2EFE9`, `#1F5E52` on `#E6F2EE`, `#8A4E16` on `#FDF1E4`, `#8F2D2D` on `#FCECEB`).
- Visible keyboard focus rings (`:focus-visible` copper outline) across all interactive controls, buttons, tabs, checkboxes, and inputs.
- Responsive collapsible sidebar drawer for mobile and narrow laptop viewports.
