# Architecture Map
Implemented: `src/main.ts` → `src/preview-pdf.ts` (preview) and `src/create-notes.ts` (`AIProvider`/`MockProvider` → `validateGraph` → `ReviewModal`/`applyReview` → `writeGraph`). `src/knowledge/types.ts` holds `KnowledgeGraph`. `src/pdf/` extracts text. `writeGraph` includes graph JSON storage via a small `Store` interface. `src/output/canvas.ts` (`buildCanvas`) makes the map. `GeminiProvider` (network call injected; `requestUrl` in `src/settings.ts`) is used after `askToSend` consent. Chunking is planned.

| Planned folder | Responsibility | Slice |
|---|---|---|
| `src/main.ts` | Entry point, commands | 1 |
| `src/pdf/`, `src/ui/` | Import, extraction, pickers | 2 |
| `src/knowledge/`, `src/review/`, `src/output/`, `src/storage/` | Graph, review, notes, persistence | 3–6 |
| `src/ai/`, `src/settings.ts` | Provider interface, mock, Gemini | 3, 5 |
| `src/core/` | Chunking and recovery | 7 |

Interfaces: `AIProvider`, `KnowledgeGraph`, `Source`, `Concept`, `Relationship`, `Evidence`. External API: Gemini only.
Current layout: documents at the root, superseded notes in `docs/planning/`.
