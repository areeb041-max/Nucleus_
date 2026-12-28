# Development Roadmap (approved 2026-12-28)

Each slice depends on the previous one, needs its own approval before work starts, and is complete only after the owner verifies it. Every slice updates documentation. Sessions = focused sittings. File paths are expected, not final.

## Phase 0: Windows setup — Verified (tool versions) / owner reported
Done (owner reported): Obsidian, test vault, VS Code, GitHub account, GitHub Desktop, repository. Remaining: Node.js 24 LTS (`node -v`, `npm -v`), Git command line (`git --version`). Project folder lives outside the vault.

## Slice 1: A plugin that loads — Verified
- Objective: prove build and test loop. Result: a command shows a notification.
- Include: scaffold from official sample plugin, build, copy to test vault, Git, first push. Exclude: PDFs, AI, settings.
- Files: `manifest.json`, `package.json`, `tsconfig.json`, `esbuild.config.mjs`, `src/main.ts`, `.gitignore`, `README.md`, `LICENSE`.
- Depends: Phase 0. Steps: scaffold, remove sample code, add command, build, load, commit, push.
- Test: build, enable, run command, restart Obsidian. Accept: no errors, notice appears, repo on GitHub.
- Complexity low; 1–2 sessions.

## Slice 2: See what is inside a PDF — Verified
- Objective: page-by-page text. Result: pick/import a PDF, get a preview note with page numbers.
- Include: vault picker, computer import, extraction, basic headings/lists, unreadable/scanned errors. Exclude: AI, OCR, advanced tables.
- Files: `src/pdf/`, `src/ui/pdf-picker.ts`, `src/main.ts`, `tests/`.
- Depends: Slice 1. Steps: picker, import, extract, structure, preview.
- Test: single-column, two-column, table, scanned, broken PDFs. Accept: pages match viewer; clear errors.
- Complexity medium; 2 sessions.

## Slice 3: PDF to approved notes, mock AI — Verified (owner reported)
- Objective: first end-to-end path at no cost. Result: approve/reject sample concepts, get linked notes.
- Include: graph model, validator, labelled mock analyser, simple review list, graph JSON, notes with page evidence. Exclude: real AI, text editing, Canvas.
- Files: `src/knowledge/`, `src/ai/mock-provider.ts`, `src/review/review-modal.ts`, `src/output/markdown.ts`, `src/storage/`.
- Depends: Slice 2. Steps: types, validator, mock, review, save, generate.
- Test: validator tests, reject an item, run twice. Accept: only approved notes, working links and pages, no overwrite.
- Complexity medium–high; 2–3 sessions.

## Slice 4: Knowledge map — Verified
- Objective: Canvas from approved graph. Result: labelled map opening notes.
- Include: `.canvas` generation, simple layout. Exclude: other layouts, customization.
- Files: `src/output/canvas.ts`, tests.
- Depends: Slice 3 (mock AI). Steps: map nodes/edges, lay out, write, open.
- Test: format tests, open and rearrange. Accept: matches approved items, no overlap on test graph.
- Complexity low–medium; 1–2 sessions.

## Slice 5: Real analysis with Gemini — Verified (owner reported)
- Objective: replace mock for short PDFs. Result: enter key, test, confirm disclosure, analyse.
- Include: settings, SecretStorage, provider interface, schema, prompt, quote checking, origin labels, error/quota messages. Exclude: chunking, other providers.
- Files: `src/ai/`, `src/settings.ts`.
- Depends: Slice 4, API key. Steps: tiny request, schema, validation, pipeline.
- Test: recorded responses; live bad key and 5-page PDF. Accept: valid results, bad quotes flagged, nothing sent without confirmation.
- Complexity high; 2–3 sessions.

## Slice 6: Full review workspace — Verified
- Objective: real human control. Result: split view of items, evidence, preview.
- Include: edit, approve, reject, delete, verify, conflicting statements, saved progress. Exclude: drag graph editing.
- Files: `src/review/`, `styles.css`.
- Depends: Slice 5 (mocks usable). Steps: view, list, details, edit, persist.
- Test: edit/close/reopen/generate; delete a connected concept. Accept: edits survive restart and match output.
- Complexity high; 3 sessions.

## Slice 7: Longer documents and recovery — Implemented, awaiting verification
- Objective: reliable 5–30 pages. Result: progress, cancel, resume.
- Include: chunking, exact-match merge, limited retries, cached chunks, request count before sending. Exclude: 500+ pages.
- Files: `src/core/processing.ts`, `src/storage/cache.ts`.
- Depends: Slice 6. Steps: chunk, merge, checkpoint, retry, progress.
- Test: simulated failures/quota, 30-page PDF. Accept: resume repeats no finished request.
- Complexity high; 2–3 sessions.

## Slice 8: Release readiness — Planned
- Objective: a stranger can install and use it. Result: documented GitHub release.
- Include: guide, privacy disclosure, licence, submission checks, full test. Exclude: new features.
- Files: `README.md`, `LICENSE`, `versions.json`, release workflow.
- Depends: Slice 7. Steps: audit, document, clean-vault install, release.
- Test: full workflow from release files. Accept: all MVP criteria. Directory submission is the owner's decision.
- Complexity medium; 1–2 sessions.
- Check first: directory name rules (underscore), Gemini terms (18+; paid services only for EEA/Swiss/UK users).
