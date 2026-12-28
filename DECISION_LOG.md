# Decision Log

**Project:** PDF Knowledge Map Plugin\
**Version:** 0.1\
**Last updated:** 2026-12-28

## Status definitions

-   **Accepted:** Explicitly selected during requirements discovery.
-   **Proposed:** Recommended but not yet approved or technically
    validated.
-   **Open:** Requires future clarification or investigation.
-   **Deferred:** Deliberately postponed beyond the MVP.

## Accepted product decisions

  ----------------------------------------------------------------------------
  ID                      Decision                     Status
  ----------------------- ---------------------------- -----------------------
  D-001                   Address scattered            Accepted
                          information, difficult       
                          comprehension, disconnected  
                          knowledge and manual         
                          note-taking                  

  D-002                   Initial audiences include    Accepted
                          students, developers and     
                          researchers                  

  D-003                   Long-term outputs include    Accepted
                          graphs, Markdown, summaries  
                          and study materials          

  D-004                   Support multiple             Accepted
                          visualization modes          
                          eventually                   

  D-005                   Use semi-automated AI        Accepted
                          analysis with human review   

  D-006                   Support vault PDFs and       Accepted
                          computer imports             

  D-007                   Build toward a unified       Accepted
                          cross-document knowledge     
                          ecosystem                    

  D-008                   Aim for deep conceptual      Accepted
                          understanding                

  D-009                   Canvas is the primary MVP    Accepted
                          visualization                

  D-010                   Concept cards should provide Accepted
                          expandable/detail-oriented   
                          information                  

  D-011                   Use hybrid source-specific   Accepted
                          and central knowledge        
                          organization                 

  D-012                   MVP supports text-based PDFs Accepted
                          only                         

  D-013                   Gemini is the initial AI     Accepted
                          provider                     

  D-014                   Local storage with external  Accepted
                          AI processing                

  D-015                   Aim for adaptive             Accepted
                          hierarchical processing of   
                          large documents              

  D-016                   Automatic defaults with      Accepted
                          optional advanced controls   

  D-017                   Use intelligent hybrid       Accepted
                          duplicate handling           

  D-018                   Aim for a comprehensive      Accepted
                          navigation system            

  D-019                   Aim for comprehensive        Accepted
                          summarization                

  D-020                   Aim for comprehensive study  Accepted
                          material generation          

  D-021                   Aim for an integrated        Accepted
                          Obsidian interface           

  D-022                   Aim for comprehensive API    Accepted
                          usage management             

  D-023                   Presets plus advanced graph  Accepted
                          customization                

  D-024                   Comprehensive verification   Accepted
                          and evidence visibility      

  D-025                   Intelligent document update  Accepted
                          management                   

  D-026                   MVP contains PDF import,     Accepted
                          Gemini, graph generation,    
                          Canvas, review, Markdown and 
                          evidence                     

  D-027                   Folder monitoring should     Accepted
                          detect documents and request 
                          approval before analysis     

  D-028                   Extract text and basic       Accepted
                          document structure           

  D-029                   Long-term multilingual input Accepted
                          with configurable output     
                          language                     

  D-030                   Use a split review workspace Accepted

  D-031                   Multiple visualization modes Accepted
                          share one graph model        

  D-032                   Comprehensive evidence       Accepted
                          tracking                     

  D-033                   Preserve and manage          Accepted
                          conflicting claims rather    
                          than silently choosing a     
                          winner                       

  D-034                   Intelligent dependency       Accepted
                          management for deleted       
                          sources                      

  D-035                   Categorized settings system  Accepted

  D-036                   Comprehensive recovery is a  Accepted
                          long-term goal               

  D-037                   Long-term large-document     Accepted
                          target is approximately      
                          1,500 pages; begin with      
                          small PDFs                   

  D-038                   MVP success is defined by    Accepted
                          the complete core workflow   

  D-039                   Public open-source plugin    Accepted
                          distribution                 

  D-040                   Balanced, incremental        Accepted
                          development                  
  ----------------------------------------------------------------------------

## Proposed technical decisions

  -----------------------------------------------------------------------
  ID                      Proposal                Status
  ----------------------- ----------------------- -----------------------
  T-001                   TypeScript for          Proposed
                          implementation          

  T-002                   PDF.js for initial text Proposed
                          extraction              

  T-003                   Obsidian Canvas         Proposed
                          `.canvas` format for    
                          maps                    

  T-004                   JSON as canonical graph Proposed
                          storage                 

  T-005                   Separate AI provider    Proposed
                          abstraction             

  T-006                   Separate graph model    Proposed
                          from Canvas             
                          representation          

  T-007                   Use a custom Obsidian   Proposed
                          view for review         

  T-008                   Start with small PDFs   Accepted development
                          of approximately 5--30  approach
                          pages                   

  T-009                   Add basic caching and   Proposed
                          recovery early          

  T-010                   Start with English as   Proposed
                          the first thoroughly    
                          tested language         
  -----------------------------------------------------------------------

## Open decisions

-   Final public plugin name.
-   Exact vault folder layout and configuration.
-   Exact Gemini model and current API limits.
-   Final graph schema.
-   Concept identity and duplicate matching strategy.
-   Confidence and evidence representation.
-   Exact review interface layout.
-   Exact Canvas card and edge behavior.
-   Plugin settings defaults.
-   Supported Obsidian versions.
-   Open-source licence.

## Deferred decisions

-   OCR implementation.
-   Cross-document merging algorithm.
-   Advanced contradiction resolution.
-   Multiple visualization engines.
-   Large-scale processing strategy.
-   Local AI providers.
-   Spaced repetition and study progress tracking.

## Change policy

When a decision changes:

1.  Record the old decision.
2.  Explain why it is changing.
3.  Record the new decision.
4.  Update affected project documents.
5.  Check whether implementation tasks are affected.

Never silently change an accepted requirement.

## Approved 2026-12-28 (override earlier entries)

| ID | Decision |
|---|---|
| D-041 | Name is `Nucleus_` |
| D-042 | MIT licence |
| D-043 | Desktop only for the MVP |
| D-044 | Eight vertical slices replace the layered roadmap |
| D-045 | `PROJECT_CONTEXT.md` and `HANDOFF.md` are pointers |
| D-046 | Development on Windows |
| D-047 | Technical adjustments in `TECHNICAL_DESIGN.md` section 0 accepted |
| D-048 | AI implements; owner approves and tests |
| D-049 | Use the installed Node.js 24 LTS instead of 26 |
| D-050 | Cache Gemini results locally (brought forward from Slice 7); `background` mode rejected because it requires Google to store the request |
| D-051 | Explanations are bullet points (owner request) |
| D-052 | Imported PDF is saved when the review opens, not at note creation |
| D-053 | Parts of ~15,000 characters; time limit varies with request size and depth; progress within a part is an estimate |
| D-054 | Owner: user chooses 6–10 parts, also for short PDFs (limited by page count). Replaces automatic size-based splitting |
