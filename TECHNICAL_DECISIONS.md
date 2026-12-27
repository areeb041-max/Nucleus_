# Technical Decisions
Full list: `DECISION_LOG.md`. All revisable except portability.

| Decision | Reason | Alternative | Consequence |
|---|---|---|---|
| Bundled PDF.js (`loadPdfJs()`) | No extra dependency | Ship `pdfjs-dist` | Obsidian controls version |
| Interactions API via `requestUrl`, `store: false` | Google's recommended API; less retention | SDK; `generateContent` | We write request/response types |
| `SecretStorage` | Key kept out of `data.json` | Plugin settings | Obsidian 1.11.4+ |
| Vertical slices | Testable progress | Layered phases | Modules grow as needed |
| Desktop only | Less testing | Include mobile | Mobile later |
| Portable handoff files (permanent) | AI independence | Chat history | Docs updated each slice |
