# Project Context

**Project:** PDF Knowledge Map Plugin\
**Last updated:** 2026-12-28

## Project identity

-   Working name: PDF Knowledge Map Plugin.
-   Final public name: Undecided.
-   Product: Open-source Obsidian plugin.
-   Development environment: VS Code.
-   Main language: TypeScript (proposed).
-   Initial AI provider: Gemini.
-   Budget: Zero-budget development approach.

## Vision

Transform PDF documents into structured, interconnected knowledge using
AI, with human review and Obsidian-native outputs.

## Confirmed MVP

1.  PDF import.
2.  Text extraction.
3.  Gemini integration.
4.  Knowledge graph generation.
5.  Human review and editing.
6.  Markdown concept notes.
7.  Source evidence and page references.
8.  Obsidian Canvas generation.

## Important constraints

-   Text-based PDFs only in MVP.
-   Start testing with small PDFs.
-   No OCR initially.
-   No mandatory paid infrastructure.
-   User supplies their own Gemini credentials.
-   External AI processing must be disclosed.
-   Preserve source traceability.
-   Do not silently merge uncertain or conflicting knowledge.
-   Do not overwrite existing user content without appropriate
    safeguards.

## Architectural direction

-   Modular TypeScript plugin.
-   PDF extraction separated from AI analysis.
-   AI provider separated from graph logic.
-   Canonical graph stored independently of Canvas.
-   Markdown and Canvas generated from reviewed graph data.
-   Future visualization modes should reuse the graph model.

## Development philosophy

Balanced, incremental development:

-   Usability.
-   Reliability.
-   Extensibility.
-   Cost control.

## Documentation

-   PRD v0.2.
-   Technical Design v0.1.
-   Development Roadmap v0.1.
-   Decision Log v0.1.
-   Project Context.
-   Session Handoff.
-   Name Research.

## Current stage

Requirements discovery is complete. Documentation and technical planning
are underway.

## Next milestones

1.  Select the public plugin name.
2.  Review and approve the proposed technical design.
3.  Confirm the initial folder structure and graph schema.
4.  Set up the TypeScript Obsidian plugin project.
5.  Build the first working plugin command.
6.  Begin PDF extraction.

## Instruction for future sessions

Continue from the latest project documentation and decision log. Do not
repeat the original 40-question requirements session unless explicitly
requested.

Explain technical concepts in beginner-friendly language. Work
incrementally and explain what each file and code section does before
asking the user to implement it.
