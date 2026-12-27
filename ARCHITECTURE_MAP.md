# Architecture Map
Implemented: `src/main.ts` (command) and `scripts/deploy.mjs` (copy to test vault). The rest is planned. Workflow: import → extract → analyse → validate → review → output.

| Planned folder | Responsibility | Slice |
|---|---|---|
| `src/main.ts` | Entry point, commands | 1 |
| `src/pdf/`, `src/ui/` | Import, extraction, pickers | 2 |
| `src/knowledge/`, `src/review/`, `src/output/`, `src/storage/` | Graph, review, notes, persistence | 3–6 |
| `src/ai/`, `src/settings.ts` | Provider interface, mock, Gemini | 3, 5 |
| `src/core/` | Chunking and recovery | 7 |

Interfaces: `AIProvider`, `KnowledgeGraph`, `Source`, `Concept`, `Relationship`, `Evidence`. External API: Gemini only.
Current layout: documents at the root, superseded notes in `docs/planning/`.
