# Current State (2026-12-28)
- Last completed slice: Slice 1 (owner verified)
- Current: Slice 2, Implemented and tested by AI; awaiting owner verification (version 0.2.0)
- Implemented: commands "Preview text of a PDF in this vault" and "Import a PDF from computer and preview its text"; the Slice 1 check command was removed
- Code: `src/main.ts`, `src/preview-pdf.ts`, `src/pdf/{extract,structure,preview,paths}.ts`, `src/ui/{pdf-picker,choose-file}.ts`, `tests/extract.test.ts`, sample PDFs in `tests/fixtures/` (password of `password.pdf`: secret)
- Tested (AI, Linux): 9 tests pass using `pdfjs-dist`; build and lint pass; command flow run against a stubbed vault
- Not verified: inside Obsidian, its bundled PDF.js, the file dialog, Windows paths
- Git: `D:\Nucleus_`; whether Slice 1 was committed is not confirmed
- Environment: Node 24.21.0, npm 11.19.0, test vault `D:\Dev\NucleusTest`

## Known limitations
- Heading, list, table and column detection are heuristics. Tables become lines with `|` separators. Three or more columns and rotated text are not handled.
- Headers, footers and page numbers appear in the text.
- Scanned pages are not read.

## Open items
- `Nucleus_` underscore versus directory naming rules.
- Moderate `npm audit` advisories in development tools only.
- Gemini unpaid tier: data use and human review; 18+; paid only for apps offered to EEA, Swiss or UK users.
