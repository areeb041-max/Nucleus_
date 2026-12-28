# Architecture Map
Implemented: `src/main.ts` → `src/create-notes.ts` (extract → `GeminiProvider`/`MockProvider`, cache, consent → `validateGraph` → `DraftStore.create`) → `ReviewView` (`src/review/review-view.ts`, edits in `draft.ts`) → `finalise` → `writeGraph` (notes, `graph.json`, `Map.canvas`). `src/storage/drafts.ts` saves reviews; `src/settings.ts` holds settings, secret lookup and result cache; `styles.css` styles the view. `src/core/processing.ts` sits between `create-notes` and the provider: `splitPages`, `countSaved`, `analyseInParts`, `merge`.

| Planned folder | Responsibility | Slice |
|---|---|---|
| `src/main.ts` | Entry point, commands | 1 |
| `src/pdf/`, `src/ui/` | Import, extraction, pickers | 2 |
| `src/knowledge/`, `src/review/`, `src/output/`, `src/storage/` | Graph, review, notes, persistence | 3–6 |
| `src/ai/`, `src/settings.ts` | Provider interface, mock, Gemini | 3, 5 |
| `src/core/` | Chunking and recovery | 7 |

Interfaces: `AIProvider`, `KnowledgeGraph`, `Source`, `Concept`, `Relationship`, `Evidence`. External API: Gemini only.
Current layout: documents at the root, superseded notes in `docs/planning/`.
