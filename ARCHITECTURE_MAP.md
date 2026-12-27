# Architecture Map
Implemented: `src/main.ts` (commands) → `src/ui/` (pickers) → `src/preview-pdf.ts` (vault workflow) → `src/pdf/` (`extractPdf`, `toBlocks`, `renderPreview`, `safeName`, `unusedPath`; types `PageText`, `Block`, `TextItem`). Only `preview-pdf.ts`, `main.ts` and `ui/` use Obsidian. `scripts/deploy.mjs` copies to the test vault. The rest is planned.

| Planned folder | Responsibility | Slice |
|---|---|---|
| `src/main.ts` | Entry point, commands | 1 |
| `src/pdf/`, `src/ui/` | Import, extraction, pickers | 2 |
| `src/knowledge/`, `src/review/`, `src/output/`, `src/storage/` | Graph, review, notes, persistence | 3–6 |
| `src/ai/`, `src/settings.ts` | Provider interface, mock, Gemini | 3, 5 |
| `src/core/` | Chunking and recovery | 7 |

Interfaces: `AIProvider`, `KnowledgeGraph`, `Source`, `Concept`, `Relationship`, `Evidence`. External API: Gemini only.
Current layout: documents at the root, superseded notes in `docs/planning/`.
