# Development Roadmap

**Project:** PDF Knowledge Map Plugin\
**Version:** 0.1\
**Status:** Proposed implementation plan

## Development philosophy

Build one small, testable piece at a time. Every milestone should
produce something that works before the next milestone begins.

## Phase 1 --- Project foundation

**Goal:** Create a functioning Obsidian plugin development environment.

Tasks: - Install and configure Node.js and TypeScript. - Create the
plugin project. - Understand the Obsidian plugin entry point. - Build
and load the plugin in a test vault. - Add a basic command. - Set up
Git.

Completion criteria: - Plugin loads successfully in Obsidian. - A
command appears in the command palette. - Changes can be built and
tested repeatedly.

## Phase 2 --- PDF extraction

**Goal:** Extract text from a small PDF.

Tasks: - Integrate PDF.js. - Select a PDF from the vault. - Extract text
page by page. - Preserve page numbers. - Handle PDFs with no extractable
text. - Test with several small PDFs.

Completion criteria: - Extracted text can be inspected. - Page
references are correct. - Extraction failures produce understandable
messages.

## Phase 3 --- Gemini integration

**Goal:** Send extracted content to Gemini and receive structured
results.

Tasks: - Design the AI provider interface. - Add the Gemini
implementation. - Create the initial analysis prompt. - Configure API
credentials. - Parse and validate structured responses. - Handle network
and provider errors.

Completion criteria: - A small PDF can be analyzed. - The response
contains structured concepts and relationships. - Invalid responses do
not corrupt plugin data.

## Phase 4 --- Knowledge graph engine

**Goal:** Convert AI results into reliable graph data.

Tasks: - Define concept and relationship types. - Define evidence
records. - Create graph validation. - Validate relationship endpoints. -
Track approval status. - Preserve document and page references.

Completion criteria: - A valid graph can be stored as JSON. - Concepts
and relationships can be retrieved. - Supported relationships can be
traced to evidence or marked as inferred.

## Phase 5 --- Human review workspace

**Goal:** Allow users to inspect and correct AI-generated knowledge.

Tasks: - Create a custom Obsidian view. - Display concept and
relationship lists. - Display evidence for selected items. - Add editing
and approval actions. - Add rejection and deletion actions. - Maintain a
synchronized preview.

Completion criteria: - Users can correct AI output before generating
final notes. - Rejected content is excluded from approved outputs.

## Phase 6 --- Markdown generation

**Goal:** Generate usable concept notes.

Tasks: - Create Markdown templates. - Generate concept files. - Add
internal links. - Add source and page references. - Prevent unnecessary
duplicate files. - Avoid overwriting user-authored content without
consent.

Completion criteria: - Generated notes open in Obsidian. - Related
concepts link correctly. - Evidence remains accessible.

## Phase 7 --- Canvas generation

**Goal:** Generate a visual knowledge map.

Tasks: - Learn the Obsidian Canvas JSON format. - Convert graph concepts
into Canvas cards. - Convert relationships into Canvas edges. - Link
cards to Markdown notes. - Test generated Canvas files.

Completion criteria: - Canvas opens in Obsidian. - Nodes and edges
represent the reviewed graph. - Users can rearrange the map.

## Phase 8 --- Integration and MVP release

**Goal:** Make the complete workflow reliable.

Tasks: - Connect all modules. - Add progress and error messages. - Test
representative PDFs. - Test cancellation and failed requests where
supported. - Add basic caching/checkpointing where practical. - Write
README and installation instructions. - Add licence and privacy
disclosures. - Prepare the public GitHub repository.

Completion criteria:

A user can complete the full PDF-to-knowledge-map workflow without
manually editing generated JSON.

## Later development

Potential post-MVP milestones:

-   Cross-document knowledge integration.
-   Folder detection and approval queue.
-   Summaries and study materials.
-   Additional graph visualization modes.
-   Intelligent duplicate detection.
-   Contradiction management.
-   Document update detection.
-   Advanced usage management.
-   OCR.
-   Large-document processing.
-   Additional AI providers.
-   Community plugin directory submission.

## Testing progression

Start with small PDFs (approximately 5--30 pages), then expand to:

-   Medium documents (approximately 50--200 pages).
-   Large documents (approximately 500--1,500 pages).

These are development targets, not guaranteed supported limits.
