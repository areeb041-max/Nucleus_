# Current State (2026-12-28)
- Last completed slice: Slice 4 (owner verified)
- Current: version 0.5.2 (Slice 5 fixes), tested with fake replies only; Slice 6 not yet approved. Owner: 3.8-flash needed more than 3 minutes or was busy; flash-lite worked but results were weak
- 0.5.2: 10-minute limit; results cached in the plugin folder `cache/` (contains document-derived text); identical pending requests shared; depth setting (default medium); stronger prompt. 41 tests pass, lint has 5 warnings, 0 errors. Thinking levels not confirmed for flash-lite
- Commands: "Create concept notes from a PDF" (Gemini), "... (sample, no AI)", "Preview text of a PDF"
- Added: `src/ai/gemini-provider.ts`, `src/settings.ts`, `src/review/consent-modal.ts`, `tests/gemini.test.ts`
- API: POST `v1beta/interactions`, `store: false`, JSON schema `response_format`; default model `gemini-3.8-flash` (format checked in official docs, stored copies from Nov 2026; free-tier availability not confirmed)
- Key: Obsidian SecretStorage; only the secret name is in `data.json`
- Added after the first real attempt (request seemed stuck): elapsed-seconds notice, 180 s time limit, `thinking_level: low` for Gemini 3 models
- Tested: 38 tests, build passes; lint has one warning (no declarative settings definitions, so settings are missing from settings search on 1.13+); consent/cancel flow checked with stubs
- Git: `D:\Nucleus_`; Slice 4 commit not confirmed
- Environment: Node 24.21.0, npm 11.19.0, test vault `D:\Dev\NucleusTest`

## Known limitations
- Limit 40 pages / 120,000 characters; no chunking, retry or cancel during a request.
- Quote checking confirms the text is on the page, not that it supports the claim.
- Canvas uses a simple grid, so arrows may cross cards with real relationships.
- No text editing in review (Slice 6). Closing the review discards the result, and analysing again uses quota.
- PDF extraction is heuristic; scanned pages are not read.

## Open items
- `Nucleus_` underscore versus directory naming rules.
- Moderate `npm audit` advisories in development tools only.
- Gemini unpaid tier: data use and human review; 18+ (owner confirmed); paid only for apps offered to EEA, Swiss or UK users.
