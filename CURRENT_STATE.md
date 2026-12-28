# Current State (2026-12-28)
- Last completed slice: Slice 3 (owner reported working; individual checks not reported)
- Current: Slice 4, Implemented and tested by AI; awaiting owner verification (version 0.4.0). `src/output/canvas.ts` writes `Map.canvas` beside the notes and opens it
- Implemented: command "Create concept notes from a PDF (sample AI)": mock analysis → validation with quote checking → review window (nothing ticked by default) → `graph.json`, concept notes and `Index.md`. Both commands offer "Import from computer" in the PDF list; the separate import command was removed (owner request); an imported PDF is saved only after approval
- Code added: `src/knowledge/`, `src/ai/`, `src/review/`, `src/output/`, `src/create-notes.ts`, `tests/graph.test.ts`, `tests/fixtures/concepts.pdf`
- Tested (AI, Linux): 25 tests, build and lint pass. The map has not been opened in Obsidian
- Verified by owner: Slice 3 reported working after the 0.3.1 update
- Git: `D:\Nucleus_`; Slice 3 commit not confirmed
- Environment: Node 24.21.0, npm 11.19.0, test vault `D:\Dev\NucleusTest`

## Known limitations
- The mock is not AI: headings become concepts; "comes before" links are placeholders; at most 30 concepts.
- Closing the review window discards the analysis. No text editing until Slice 6.
- PDF structure detection is heuristic; three or more columns and rotated text are not handled; scanned pages are not read.
- If writing fails part way, the new folder may be incomplete (existing files are unaffected).

## Open items
- `Nucleus_` underscore versus directory naming rules.
- Moderate `npm audit` advisories in development tools only.
- Gemini unpaid tier: data use and human review; 18+; paid only for apps offered to EEA, Swiss or UK users.
