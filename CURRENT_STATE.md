# Current State (2026-12-28)
- Last completed slice: Slice 6 (owner verified)
- Current: Slice 7 adjustments (version 0.7.2), awaiting owner verification
- Added: `src/core/processing.ts` (user-chosen 6–10 parts by slider, fewer if the PDF has fewer pages; whole pages only; preselects the choice with most saved parts; merge, two retries, cancel); size-based time limit; status bar loading bar (estimate within a part); similar-name hint; `tests/fixtures/long.pdf`
- Resume = run the same command again; finished parts come from the cache
- Tested: 61 tests; build passes; lint 0 errors, 8 style warnings; cancel/resume with slider choice checked with a stubbed API
- Not verified: in Obsidian or with the real API
- Git: `D:\Nucleus_`; recent commits not confirmed
- Environment: Node 24.21.0, npm 11.19.0, test vault `D:\Dev\NucleusTest`

## Known limitations
- About 200 pages of text maximum. A single page over the part size is sent whole.
- Only identical concept names merge; relationships between parts rely on the model reusing names.
- Cancel stops waiting; a request already sent still completes and uses quota.
- No new concepts in review, no undo, scanned pages not read, quote checks confirm presence only.
- Cache and drafts are in the plugin folder.

## Open items
- `Nucleus_` underscore versus directory naming rules.
- Moderate `npm audit` advisories in development tools only.
- Gemini unpaid tier: data use and human review; 18+ (owner confirmed); paid only for apps offered to EEA, Swiss or UK users.
