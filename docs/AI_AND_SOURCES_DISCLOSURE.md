# Disclosure of Libraries, APIs, AI Models & Assistance

Prepared in accordance with **General Rules #5, #6, #7** and **Submission Integrity** in the BriefReady Project Brief Review.

## Open-Source Libraries & Frameworks

| Package | Purpose | Licence |
| --- | --- | --- |
| `react` / `react-dom` (v19) | Component UI rendering | MIT |
| `tailwindcss` / `@tailwindcss/vite` (v4) | Editorial utility styling & print styles | MIT |
| `lucide-react` | Accessible SVG UI icons | ISC |
| `zod` (v3) | Schema validation (API input/output & TypeScript contracts) | MIT |
| `express` (v5) | Optional backend HTTP API & static production server | MIT |
| `cors` | Explicit allow-listed CORS middleware | MIT |
| `vite` (v6) | Frontend dev server, bundler, and SSR engine build | MIT |
| `typescript` (v5.8) | Static type checking | Apache-2.0 |
| `vitest` (v3) | Automated unit & integration test runner | MIT |

## External Fonts & Services

- **Google Fonts** (`Plus Jakarta Sans`, `Instrument Sans`, `JetBrains Mono`) loaded via stylesheet link in `index.html` with local system font fallbacks.
- **No third-party analytics, trackers, or required cloud integrations.**
- **Optional External AI API:** Google Gemini REST API (`generativelanguage.googleapis.com`, default model `gemini-2.5-flash`) is **disabled by default** and only called if the deployer explicitly supplies their own `GEMINI_API_KEY` environment variable and the user toggles the hybrid option in the UI.

## Templates, Boilerplate & Pre-Existing Material

- Visual colour palette, typography tone, sidebar layout concept, and the 3 signature innovations derive directly from **Team CodeCaines' Round 1 BriefReady Pitch Presentation** (`BRIEFREADY.pdf`).
- Sample project requests in `src/data/samples.ts` include the brief statement's example (`"Build a modern website quickly."`) alongside synthetic demo scenarios authored for testing contradiction detection, change impact diffing, and Definition of Done generation.

## Significant AI Assistance Disclosure

- AI coding assistance (**Antigravity / Gemini Helium**) was used during development to help scaffold project configuration, implement the deterministic TypeScript requirement-intelligence engine, author React UI components, write Vitest unit tests, and draft submission documentation.
- All architecture choices, feature scope, UI behaviour, test verification, and final submission statements must be reviewed, understood, and owned by **Team CodeCaines** prior to judging.
