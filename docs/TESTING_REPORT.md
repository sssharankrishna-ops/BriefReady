# Testing, QA & Reliability Improvements Report

## Summary of Automated Verification

- **Unit & Integration Tests:** `Vitest v3.2.7` (`tests/engine.test.ts`)
- **Type Safety:** `tsc --noEmit` (strict mode, `noUnusedLocals`, `noUnusedParameters`)
- **Production Bundle:** `vite build` + `node scripts/build-server.mjs`
- **API Smoke Checks:** `GET /api/health`, `POST /api/analyze` (valid + empty/invalid 400 rejection), `POST /api/diff`
- **Live Browser E2E QA:** Full walkthrough of all 5 flows on `http://localhost:8787` with **0 console errors**

## Automated Test Coverage (`tests/engine.test.ts`)

1. **Classic Vague Prompt (`"Build a modern website quickly."`)**: Verifies `modern` & `quickly` flagged, `timeline`/`budget`/`contentOwner` kept as `To be confirmed`, missing categories reported, low Clarity Score (< 40), and P1-led prioritised questions generated.
2. **Verbatim Quote Offset Integrity**: Asserts `originalRequest.slice(quoteStart, quoteEnd) === sourceQuote` across every extracted item.
3. **Layer 3 Anti-Hallucination Evidence Guard**: Confirms unverified/fabricated quotes are automatically downgraded from `Confirmed` to `Unclear` with `evidenceVerified: false`.
4. **Innovation 01 (Contradiction Detection)**: Verifies `offline-only` vs `Stripe online payments`, `offline-only` vs `real-time push sync`, `static-only` vs backend auth/dashboard, and `public` vs `confidential`.
5. **Innovation 02 (Change Impact Analyzer)**: Verifies Added (`Administrator Dashboard`, `Multi-language`), Removed (`Guest checkout`), clarity score delta, and risk rating.
6. **Innovation 03 (Definition of Done Generator)**: Confirms 0 fabricated criteria for vague prompts and complete Given/When/Then + testable scenarios for confirmed login requirements.
7. **Export Formatting**: Verifies Markdown includes verbatim original request, DoD, and questions; verifies Email (`Subject:`) and Chat (`1. [P...`) formatting.
8. **Unicode & Edge Inputs**: Verifies currency symbols (`₹80,000`), ISO dates (`2027-05-01`), em-dashes, whitespace, and emoji input.
9. **Negation & Scope-Removal Guard** *(regression test)*: Verifies `"Phase 1 skips AI chat"` and `"we removed guest checkout"` are NOT extracted as active scope.
10. **Launch-Date Phrase & Guest Checkout DoD Separation** *(regression test)*: Verifies `"Target launch date is 15 February 2027"` extracts into Timeline, and Guest Checkout receives guest-flow DoD tests instead of login tests.
11. **Contradiction Quote Precision** *(regression test)*: Verifies tight-budget/timeline conflict cites the explicit `$5,000` / `next Friday` phrase rather than generic `"asap"`.

## Real Bugs Found & Fixed During Development

| Bug Discovered | How It Was Caught | Fix Applied |
| --- | --- | --- |
| `"We removed guest checkout"` & `"Phase 1 skips AI chat"` extracted as active requirements | Automated Vitest suite (Change Impact test) | Added prefix negation/removal guard inside `extractRequirements` (`src/engine/analyzer.ts`) and `findFirstMatch` (`src/engine/contradictions.ts`). |
| `"Target launch date is 15 February 2027"` missed by timeline extractor | Live browser QA on E-Commerce Email | Extended `time-explicit` regex in `src/engine/lexicon.ts` to cover `(target) launch/release/delivery/go-live date is`. |
| `"Guest checkout / no-login access"` triggered login DoD test scenarios | Live browser QA (`DOD-04`) | Added dedicated Guest Checkout template in `src/engine/dod.ts` and excluded `no-login`/`guest` from the Login template. |
| `CNF-03` cited `"asap"` instead of explicit `"$5,000 fixed, launch next Friday"` | Live browser QA (Contradictory App) | Tightened `conflict-fixed-low-budget-ai` `patternA` to prioritise explicit fixed budgets and calendar deadlines. |
| `Unresolved Decisions` subtext omitted conflict count; KPI strip wrapped at laptop width | Live browser QA + screenshot inspection | Updated `OverviewTab.tsx` subtext to display `conflicts` when > 0, switched KPI row to `lg:grid-cols-5`, and tightened side-by-side `Original Request` breakpoint to `xl:` (`1280px+`). |

## Browser QA Verification Notes (`http://localhost:8787`)

- **Intake Screen:** Rendered cleanly with dark slate-teal left panel, right request form, and 4 preset sample cards.
- **Vague One-Liner:** Clarity `8/100`, 0 Confirmed, 12 Unresolved (`2 unclear · 10 missing`), `modern` and `quickly` highlighted verbatim, DoD showed 0 fabricated criteria.
- **Contradictory App:** 3 contradictions flagged (`CNF-01` High offline vs payment, `CNF-02` High offline vs real-time sync, `CNF-03` Medium fixed budget/timeline vs complex scope); clicking `Quote A`/`Quote B` highlighted and focused exact spans in Original Request.
- **E-Commerce Email:** Editable Brief Studio, Definition of Done scenarios, Change Impact Analyzer (`Added`, `Removed`, `Modified`, Clarity Delta), Clarification Centre (`Email` / `Chat / WhatsApp`), and Live Markdown Preview all functioned with **0 console errors**.

## Phase 2 Audit, Security & Brand Transformation Pass

| Check | Result |
| --- | --- |
| `npm audit --omit=dev` (after upgrading `zod` to `4.6.7`) | **0 vulnerabilities** (patched `GHSA-mrhx-c7xc-m3w5`) |
| `npm test` (`tests/engine.test.ts`) | **13/13 passed** (includes TXT export, High/Medium/Low priority labels, Zod v4 schema check, negation guard, launch-date parsing, Guest Checkout DoD separation, `CNF-03` quote precision) |
| `npm run build` (`tsc --noEmit && vite build && build-server`) | **0 errors** (`dist/assets/index-CIqDS8WS.js`, 144.47 kB gzip + `dist-server/engine.mjs`) |
| API Validation Smoke Test | `HEALTH` ok · short request `400` · malformed JSON `400` · invalid `POST /api/briefs` `400` · missing `GET /api/briefs/:id` `404` · `useAi: true` with no key returns explicit `aiWarning` (`mode=deterministic`) |
| Desktop Browser QA (`1440×900`) | Single-row 5-tile KPI header + side-by-side **Original Request (Verbatim)** panel, Midnight Teal `#19343A` / Warm Ivory `#F2EEE5` / Muted Copper `#C98B68`, Timeline `15 February 2027`, Guest Checkout `DOD-04` separated, Brief Studio snapshot + 11 Copy buttons, `P1 · High` / `P2 · Medium` / `P3 · Low` badges, `.txt` download verified, in-app `ConfirmDialog` verified, `CNF-03` Quote A cites `$5,000 fixed, launch next Friday`, **0 console errors** |
| Mobile Browser QA (`390×844`) | Zero horizontal overflow (`382.4px` containers), responsive sidebar drawer opens/closes cleanly |

## Live Gemini Hybrid AI Verification (`POST /v1beta/interactions`)

- **Model Cascade:** `gemini-3.5-flash-lite` (primary fast) → `gemini-3.1-flash-lite` → `gemini-4-hydrogen`
- **Real Test Input:** *"Build a modern website quickly for our organic bakery. We need online catering orders with pickup scheduling, Instagram gallery embed, and allergen labels on every menu item."*
- **Verified Outcome:** Live `hybrid-gemini` mode added **3–4 domain-specific requirements** (`Online catering orders`, `Pickup scheduling`, `Instagram gallery embed`, `Allergen labels`), **all verified verbatim (`evidenceVerified: true`, 0 downgraded)**, plus contextual P1/P2 client questions.
- **Full Downstream Sync (`recalculateAnalysis`):** Verified by automated test + live API check that newly verified `REQ-AI-*` items recalculate **Clarity Score**, **Definition of Done**, **Editable Brief**, **Deliverables Checklist**, **Risk Intelligence**, and **L1–L6 layer metrics**.

## Structured User Testing Log (Round 2 / 3 Evidence — Fill With Real Sessions)

| Tester Role | Scenario Tested | What Worked Well | Confusion / Friction | Action Taken |
| --- | --- | --- | --- | --- |
| `[Freelancer / Peer 1]` | `[e.g., Vague One-Liner]` | `[Record verbatim quote]` | `[Record issue]` | `[Record fix]` |
| `[Student / Peer 2]` | `[e.g., Contradictory App]` | `[Record verbatim quote]` | `[Record issue]` | `[Record fix]` |
| `[Founder / Peer 3]` | `[e.g., E-Commerce Email + Reply Merge]` | `[Record verbatim quote]` | `[Record issue]` | `[Record fix]` |
