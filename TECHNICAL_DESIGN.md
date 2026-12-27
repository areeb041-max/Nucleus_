# Technical Design Document (TDD)

**Project:** Nucleus_\
**Version:** 0.1\
**Status:** Initial technical proposal\
**Language:** TypeScript (proposed)\
**Platform:** Obsidian\
**Initial AI provider:** Google Gemini

## 0. Approved adjustments (2026-12-28, override sections below)

-   PDF.js: Obsidian's bundled copy via `loadPdfJs()`.
-   Gemini: Interactions API via `requestUrl`, no SDK, `store: false`, JSON schema output. Initial model `gemini-3.8-flash`, configurable; confirm free availability in Slice 5.
-   API key: Obsidian `SecretStorage`; `minAppVersion` at least 1.11.4.
-   Data model: separate `origin`, `reviewStatus`, `confidence`; add `Source`; a concept holds multiple statements, each with origin and evidence.
-   Quoted evidence is checked against the cited page and flagged if absent.
-   Output folder `Nucleus_/<document>/`; re-runs create a numbered folder; never overwrite.
-   Merge exact duplicate names only; flag similar ones. Page numbers are PDF page positions.
-   Canvas cards show a summary and link to the note. Review uses a custom view (Slice 6).
-   Tests: Vitest for logic outside Obsidian.

## 1. Architecture overview

Proposed processing pipeline:

`PDF Import → Text Extraction → AI Analysis → Graph Processing → Validation → Human Review → Output Generation`

Each stage should have a clear responsibility and communicate through
explicit data structures.

## 2. Proposed technology stack

  Component           Technology        Purpose
  ------------------- ----------------- -----------------------------------
  Plugin language     TypeScript        Main implementation
  Runtime             Obsidian API      Vault and interface integration
  PDF extraction      PDF.js            Extract text and page information
  AI provider         Gemini API        Analyze document content
  Knowledge storage   JSON              Store structured graph data
  Written output      Markdown          Generate concept notes
  Visual output       Obsidian Canvas   Generate knowledge maps
  Development         VS Code           Coding environment
  Version control     Git and GitHub    Source control

Versions and API compatibility must be checked when implementation
begins.

## 3. Proposed module structure

``` text
src/
  main.ts

  core/
    plugin-settings.ts
    processing-manager.ts
    graph-manager.ts

  pdf/
    pdf-importer.ts
    pdf-extractor.ts
    document-structure.ts

  ai/
    ai-provider.ts
    gemini-provider.ts
    prompts.ts
    response-validator.ts

  knowledge/
    graph-types.ts
    concept-manager.ts
    relationship-manager.ts
    evidence-manager.ts

  review/
    review-view.ts
    review-controller.ts

  output/
    markdown-generator.ts
    canvas-generator.ts

  storage/
    graph-storage.ts
    cache-manager.ts

  utils/
    logger.ts
    errors.ts
```

This is a proposed organization, not a requirement to create every file
immediately.

## 4. Processing pipeline

### Stage 1: Import

-   Receive a PDF selected by the user.
-   Verify that the file is accessible.
-   Identify the document.
-   Calculate a content fingerprint where practical.

### Stage 2: Extraction

-   Use PDF.js to extract text page by page.
-   Preserve page numbers.
-   Recover headings and basic structure where possible.
-   Produce a structured extraction result.

### Stage 3: AI analysis

-   Divide content into manageable chunks when necessary.
-   Send chunks to Gemini.
-   Request structured output.
-   Validate returned data.
-   Retry failed requests within sensible limits.

### Stage 4: Graph processing

-   Normalize concept names.
-   Build concept and relationship records.
-   Attach source evidence.
-   Identify duplicates and ambiguous matches.
-   Preserve uncertainty rather than silently merging concepts.

### Stage 5: Review

-   Show generated concepts and relationships.
-   Allow editing and approval.
-   Keep the graph preview synchronized with changes.

### Stage 6: Output

-   Generate Markdown notes.
-   Generate a Canvas file.
-   Store graph data so it can be reused without reanalyzing the PDF
    unnecessarily.

## 5. Initial knowledge data model

The graph should be independent of the AI provider and visualization
format.

``` ts
interface KnowledgeGraph {
  id: string;
  documentId: string;
  concepts: Concept[];
  relationships: Relationship[];
  evidence: Evidence[];
}

interface Concept {
  id: string;
  title: string;
  definition: string;
  explanation?: string;
  evidenceIds: string[];
  status: "pending" | "approved" | "rejected";
}

interface Relationship {
  id: string;
  sourceConceptId: string;
  targetConceptId: string;
  relationType: string;
  evidenceIds: string[];
  origin: "document-supported" | "ai-inferred";
  status: "pending" | "approved" | "rejected";
}

interface Evidence {
  id: string;
  documentId: string;
  pageNumber: number;
  passage: string;
  evidenceType: "direct" | "supporting";
}
```

This is a teaching model and requires refinement before production use.
Later versions may separate claims from concepts so conflicting claims
can be preserved without treating them as separate concepts.

## 6. AI provider abstraction

The rest of the plugin should not need to know whether Gemini or another
provider performs analysis.

Illustrative interface:

``` ts
interface AIProvider {
  analyzeDocument(
    input: DocumentInput
  ): Promise<AIAnalysisResult>;
}
```

The Gemini implementation will satisfy this interface. Future providers
can implement the same contract.

## 7. AI response validation

AI output must not be trusted as automatically valid application data.

The plugin should:

-   Request structured JSON.
-   Parse the response.
-   Validate required fields and data types.
-   Check that relationship endpoints refer to existing concepts.
-   Check evidence references.
-   Reject or safely repair malformed output.
-   Display errors rather than silently producing incomplete notes.

## 8. Storage design

Suggested vault structure:

``` text
Vault/
  Sources/
    Example Document/
      Original.pdf

  Knowledge Library/
    Concepts/
      Concept A.md
      Concept B.md

    Knowledge Maps/
      Example Document.canvas

  Plugin Data/
    Graphs/
      example-document.json

    Cache/
      ...
```

Exact folder names should eventually be configurable.

The original PDF should not be modified by the plugin. Graph data should
be stored separately from the visual Canvas representation so the same
graph can generate different visualizations later.

## 9. Review workspace

The planned review interface is a custom Obsidian view.

Proposed layout:

-   Concept and relationship list.
-   Graph preview.
-   Selected item's details and evidence.

The exact layout may change after testing Obsidian's view APIs. Canvas
should be treated as a generated knowledge-map output, not as the entire
review engine.

## 10. Security and privacy

-   Never hardcode API credentials.
-   Never commit credentials to Git.
-   Explain the external AI processing step.
-   Avoid logging full document contents unnecessarily.
-   Handle API errors without exposing credentials.
-   Do not claim locally stored API keys are protected against someone
    with access to the user's local files.

## 11. Testing strategy

Test each module independently:

-   PDF extraction: text and page numbers are correct.
-   AI integration: errors and malformed responses are handled.
-   Graph validation: invalid relationships are rejected.
-   Evidence: page references remain attached.
-   Markdown output: links and references are valid.
-   Canvas output: generated JSON opens in Obsidian.
-   End-to-end: one small PDF completes the full workflow.

## 12. Technical risks

1.  PDF text extraction may not preserve visual reading order.
2.  Complex tables may lose structure.
3.  AI may invent relationships or incorrect evidence.
4.  Gemini quotas and pricing may change.
5.  Canvas capabilities may not support every desired interaction.
6.  Large PDFs may require sophisticated chunking and reconciliation.

Test each risk before building advanced features around it.
