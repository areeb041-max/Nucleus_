# Current State (2026-12-28)
- Last completed slice: Slice 5 (owner: works; speed is the remaining complaint)
- Current: Slice 6, Implemented and tested by AI; awaiting owner verification (version 0.6.0)
- Implemented: review tab (`src/review/review-view.ts`): edit names, points and labels; approve, reject, delete; mark verified; conflicting flag; open PDF page; note preview; autosaved drafts in the plugin folder `drafts/`; "Resume a review" command. Explanations are bullet points (prompt and notes)
- Removed: `src/review/review-modal.ts`, `src/review/apply-review.ts`
- Behaviour change: an imported PDF is now saved to the vault when the review opens (needed to check pages)
- Tested: 47 tests; build passes; lint 0 errors, 7 style warnings; review screen run in a simulated DOM
- Not verified: the review tab in Obsidian; bullet quality with the real API
- Git: `D:\Nucleus_`; recent commits not confirmed
- Environment: Node 24.21.0, npm 11.19.0, test vault `D:\Dev\NucleusTest`

## Known limitations
- Cannot add new concepts or relationships. No undo.
- Drafts and cached results live in the plugin folder, so uninstalling the plugin removes them.
- 40-page limit; no chunking or automatic retry. Gemini can be slow or busy.
- Quote checking confirms presence on the page, not support for the claim.
- PDF extraction is heuristic; scanned pages are not read.

## Open items
- `Nucleus_` underscore versus directory naming rules.
- Moderate `npm audit` advisories in development tools only.
- Gemini unpaid tier: data use and human review; 18+ (owner confirmed); paid only for apps offered to EEA, Swiss or UK users.
