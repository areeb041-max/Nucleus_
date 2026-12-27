# AI Context — Nucleus_

## Vision and MVP
Structured, interconnected knowledge from PDFs for students, researchers and technical learners. MVP: PDF import, text extraction, Gemini analysis, graph, human review and editing, Markdown notes, Canvas, source evidence. Details: `PRD.md`.
Deferred: cross-document links, flashcards, quizzes, study material, multiple views, folder monitoring, provider management UI, update detection, spaced repetition, graph customization/filtering, OCR, MCP.

## Stack
TypeScript, Obsidian API, PDF.js (bundled), Gemini Interactions API, JSON graph, Markdown, Canvas, Node.js, npm, Git, GitHub Desktop, VS Code. Windows. Zero budget.

## Architecture
Separate UI, extraction, AI, graph, validation, evidence, storage and output. The JSON graph is canonical, independent of Gemini and Canvas. Avoid overengineering.

## Rules
- Owner is a beginner: give exact clicks/commands, explain terms, show expected output and common errors, one setup step at a time.
- Vertical slices. Before each: objective, result, scope, files, dependencies, complexity, tests, acceptance; wait for approval.
- After each: changes, files, explanation, test steps, actual results, limitations, commit message, docs. Owner verifies before it counts as complete.
- Interrupt only for architecture, ambiguity, data loss, credentials, cost, security, major scope change.
- Verify APIs against official docs (https://docs.obsidian.md/).
- Never hardcode or commit keys.
- Keep the handoff files current without being asked; if context runs low, stop and write the handoff. No keys, personal data or transcripts in them.
- Status words: Planned, In progress, Implemented, Tested, Verified.

## Source of truth
Code → approved requirements → decisions → state documents → past chats.
