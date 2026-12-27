# Product Requirements Document (PRD)

**Project:** Nucleus_\
**Version:** 0.3\
**Status:** Requirements discovery complete; technical planning\
**Name:** Nucleus_

## 1. Product overview

The plugin transforms text-based PDF documents into structured,
interconnected knowledge inside Obsidian. It extracts document content,
uses AI to identify concepts and relationships, lets users review the
results, and generates Markdown concept notes and Obsidian Canvas maps.

The long-term vision is a general-purpose knowledge-management system
that builds a growing network of knowledge from multiple documents.

## 2. Problem statement

Users face four connected problems when learning from documents:

1.  Information is scattered across multiple PDFs.
2.  Complex PDFs can be difficult to understand.
3.  Concepts across documents remain disconnected.
4.  Creating organized notes and diagrams manually takes time.

The plugin should reduce this effort without removing user control or
source traceability.

## 3. Target audiences

-   Students.
-   Developers and technical learners.
-   Academic researchers.

The first release will focus on their shared workflow rather than
specializing in one audience.

## 4. Product principles

1.  **Human control:** AI-generated knowledge is reviewable and
    editable.
2.  **Traceability:** Concepts and relationships retain source evidence
    where possible.
3.  **Local-first storage:** Original documents and generated knowledge
    are stored in the user's vault.
4.  **Transparent AI processing:** Users are told when document text is
    sent to an external provider.
5.  **Incremental development:** Build a reliable MVP before expanding.
6.  **Provider independence:** Gemini is the initial provider, not a
    permanent architectural dependency.
7.  **Extensibility:** Future graph views reuse the same underlying
    knowledge model.

## 5. Core user workflow

1.  User selects a text-based PDF from the vault or imports one into the
    vault.
2.  Plugin extracts text and basic document structure.
3.  Plugin preserves page numbers and document order.
4.  User is informed that extracted text will be sent to Gemini.
5.  Gemini analyzes the content.
6.  Plugin validates and converts the result into structured concepts,
    relationships and evidence.
7.  User reviews and edits the generated information.
8.  Plugin generates Markdown concept notes.
9.  Plugin generates an Obsidian Canvas knowledge map.

## 6. MVP functional requirements

### FR-01: PDF import

-   Select a PDF from the Obsidian vault.
-   Support importing a PDF from the computer into the vault.
-   Detect unsupported or unreadable PDFs.
-   Support text-based PDFs only in the MVP.

### FR-02: PDF text extraction

-   Extract text page by page.
-   Identify headings and subheadings where reasonably possible.
-   Preserve numbered and bulleted lists where extraction allows.
-   Recover basic tables where practical.
-   Preserve page numbers and document order.
-   Keep the extraction layer modular so OCR can be added later.

### FR-03: AI integration

-   Integrate Google Gemini as the initial AI provider.
-   Keep provider-specific code separate from graph processing.
-   Do not hardcode or commit API keys.
-   Inform users before transmitting extracted content.
-   Handle API failures and malformed responses.
-   Do not assume that free-tier availability or quotas will remain
    unchanged.

### FR-04: Knowledge generation

Identify, where supported by the document:

-   Important concepts.
-   Definitions and explanations.
-   Relationships between concepts.
-   Dependencies and prerequisites.
-   Similarities and differences.
-   Examples and logical progression.

AI-inferred relationships must not be presented as directly documented
facts.

### FR-05: Human review

-   Display generated concepts and relationships in a review interface.
-   Allow users to edit, approve, reject and delete generated items.
-   Display supporting evidence and source references.
-   Distinguish document-supported information from AI inference.
-   Reflect edits in the review preview.

### FR-06: Markdown notes

-   Generate individual concept notes.
-   Include definitions, explanations, examples and related concepts
    when available.
-   Include source PDF and page references.
-   Link related notes.
-   Avoid unnecessary duplicate concept notes within the initial
    document.
-   Avoid overwriting user-authored content without appropriate
    safeguards.

### FR-07: Canvas generation

-   Generate a valid Obsidian `.canvas` file.
-   Represent concepts as cards.
-   Represent relationships as labeled connections where supported.
-   Link cards to associated Markdown notes.
-   Allow users to rearrange the map using native Obsidian
    functionality.

### FR-08: Evidence and source references

-   Associate evidence with concepts and relationships.
-   Preserve source identity and page references.
-   Store supporting passages where practical.
-   Distinguish direct evidence from AI inference.
-   Allow multiple evidence records to support one concept or
    relationship.

## 7. MVP non-functional requirements

### Reliability

-   Handle invalid PDFs and extraction failures.
-   Handle network and AI response errors.
-   Validate AI output before generating files.
-   Avoid corrupting existing user notes.
-   Preserve successful processing results where practical.

### Performance

-   Begin testing with small PDFs of approximately 5--30 pages.
-   Avoid unnecessary repeated AI requests.
-   Design the processing pipeline to support future chunking and larger
    documents.

### Privacy

-   Keep original PDFs and generated outputs in the vault.
-   Extract text locally.
-   Send extracted text to Gemini only after informing the user.
-   Explain that external processing is subject to Google's applicable
    API data policies.
-   Do not claim that all document content stays local.

### Maintainability

-   Use TypeScript (proposed).
-   Separate extraction, AI integration, graph processing and output
    generation.
-   Keep the graph model independent of Gemini and Canvas.
-   Use clear module boundaries and documented interfaces.

## 7a. Added 2026-12-28 (override earlier text where they differ)

-   MVP is desktop only. Licence: MIT.
-   Document-supported, AI-inferred and user-verified information stay distinct.
-   Conflicting claims and evidence are preserved; confidence is never proof.
-   Human approval is required before notes are generated.
-   No MCP server in the MVP.

## 8. Deferred features

These are future capabilities, not MVP commitments:

-   Cross-document knowledge integration.
-   Automatic folder monitoring and approval queue.
-   Document, chapter and topic summaries.
-   Flashcards, quizzes and revision materials.
-   Multiple graph visualization modes.
-   Advanced usage and token dashboards.
-   Full pause/resume and advanced recovery interface.
-   Intelligent document change detection and reprocessing.
-   OCR and scanned-PDF support.
-   Advanced contradiction management.
-   Large-document optimization up to approximately 1,500 pages.
-   Local AI provider support.

## 9. Long-term vision

Users should eventually be able to add multiple PDFs, reuse existing
concepts, connect new ideas to old ones, identify possible
contradictions, and explore accumulated knowledge through multiple
visualizations.

The architecture should support this vision without requiring the MVP to
implement every feature.

## 10. MVP acceptance criteria

The MVP is successful when a user can:

1.  Import a small text-based PDF.
2.  Extract its text and basic structure.
3.  Send extracted content to Gemini with appropriate disclosure.
4.  Generate meaningful concepts and relationships.
5.  Review and edit the generated knowledge.
6.  Inspect source evidence and page references.
7.  Generate Markdown concept notes.
8.  Generate and open a valid Obsidian Canvas file.

The complete workflow must work reliably on representative test
documents.

## 11. Distribution

-   Public GitHub repository.
-   Open-source licence (exact licence to be selected).
-   User-facing documentation.
-   Privacy and data-processing disclosures.
-   Users provide and manage their own Gemini credentials.
-   Eventual submission to the Obsidian Community Plugins directory.

## 12. Success philosophy

The project follows balanced, incremental development. A smaller
reliable product is preferable to a large collection of incomplete
features.
