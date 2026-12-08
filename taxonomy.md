# Knowledge Base Taxonomy

This document defines the structure, categorization, and usage guidelines for the LoL Overlay Knowledge Base.

---

## 📐 Four-Tier Classification

### 1. **Knowledge** (Fundamental Concepts)

**Purpose**: Document facts, constraints, and observations about APIs, game mechanics, and system behavior.

**Characteristics**:
- Declarative: "What is true"
- Authoritative: Based on API specification or observed behavior
- Passive: Describes state, not action
- Reusable: Applies across multiple overlays/features

**Structure**:
```
# [Concept Name]

## Summary
One-paragraph overview of what this knowledge covers.

## Observation
Detailed explanation with:
  - Code snippets showing API responses
  - Field definitions and value ranges
  - Edge cases and format variations

## Evidence
Sources:
  - File references (e.g., LoL_Api.js:150-160)
  - Live Client Data API endpoints
  - Data Dragon schemas

## Constraints
Limitations, edge cases, and validity conditions:
  - Field availability per game mode
  - Null/missing value handling
  - Format changes across versions

## Recommendations
Best practices when using this knowledge:
  - What to validate before trusting data
  - Fallback strategies
  - Performance optimizations

## Related Knowledge
Links to complementary/dependent knowledge files.
```

**Examples**: gameflow.md, summoner-identification.md, item-gold-valuation.md

**When to Create**:
- Documenting a new API field
- Recording a game mechanic discovery
- Capturing a system constraint
- Formalizing an observed pattern

---

### 2. **Playbooks** (Procedural Guides)

**Purpose**: Provide step-by-step instructions for implementing specific tasks or features.

**Characteristics**:
- Imperative: "How to do X"
- Procedural: Clear sequence of steps
- Actionable: Can be followed directly
- Task-scoped: One feature per playbook

**Structure**:
```
# [Task Title]

## Goal
One sentence describing the end result.

## Prerequisites
What must be true before starting:
  - Data availability
  - Required functions/utilities
  - State assumptions

## Steps
Numbered sequence:
  1. First action
  2. Second action
  ... (can include pseudocode, decision trees)
  N. Final action

## Pitfalls
Common mistakes when following this playbook:
  - Overlooked assumptions
  - Off-by-one errors
  - State leakage
  - Synchronization issues

## Validation
Test cases or assertions proving the playbook works:
  - Input → Expected Output
  - Edge case handling
  - Error scenarios

## Related Knowledge
Links to underlying Knowledge and Patterns.
```

**Examples**: detect-game-flow-stage.md, calculate-item-gold-value.md, deduplicate-events.md

**When to Create**:
- Implementing a core feature
- Documenting a complex multi-step algorithm
- Recording workarounds for API quirks
- Formalizing tribal knowledge

---

### 3. **Patterns** (Design Solutions)

**Purpose**: Document reusable design patterns, architectural solutions, and best practices.

**Characteristics**:
- Prescriptive: "Why to do X"
- Comparative: Discusses alternatives
- General: Applicable to multiple projects
- Justified: Explains tradeoffs

**Structure**:
```
# [Pattern Name]

## Problem
What challenge does this pattern solve? Why is naïve approach insufficient?

## Context
When and where this pattern applies:
  - Use cases
  - Prerequisites
  - Assumptions

## Solution
Description of the pattern:
  - Core concept
  - Key principles
  - Pseudocode or pseudoarchitecture

## Advantages
Benefits of this approach:
  - Correctness
  - Performance
  - Maintainability
  - Composability

## Tradeoffs
Costs and limitations:
  - Performance overhead
  - Complexity increase
  - Assumptions that limit reuse
  - What's optimized vs. what's sacrificed

## Examples
Concrete code examples (pseudocode or real TypeScript).

## Related
Links to implementations, knowledge, and alternatives.
```

**Examples**: event-driven-state-machine.md, polling-with-deduplication.md, fallback-chain-pattern.md

**When to Create**:
- Discovering a reusable solution
- Formalizing architectural decision
- Documenting an engineering tradeoff
- Capturing lessons learned

---

### 4. **Examples** (Reference Implementations)

**Purpose**: Provide working TypeScript code demonstrating patterns and playbooks.

**Characteristics**:
- Executable: Compilable, testable TypeScript
- Complete: Self-contained, minimal dependencies
- Annotated: Inline comments explaining intent
- Reusable: Can be copied into projects

**Files**:
- gameflow-state-machine.ts
- summoner-identifier.ts
- team-detector.ts
- item-gold-calculator.ts
- event-deduplicator.ts
- spectator-mode-detector.ts
- live-connection-manager.ts
- package.json (dependencies)
- tsconfig.json (compiler config)

**When to Create**:
- Implementing a playbook
- Demonstrating a pattern
- Providing type definitions
- Offering a reference implementation

---

## 🗂️ Classification Matrix

| Dimension | Knowledge | Playbook | Pattern | Example |
|-----------|-----------|----------|---------|---------|
| **Nature** | Descriptive | Procedural | Prescriptive | Demonstrative |
| **Scope** | Broad concept | Single task | General principle | Specific code |
| **Question Answered** | What is true? | How do I ...? | Why do we ...? | Show me how |
| **Length** | 2–4 pages | 2–3 pages | 2–4 pages | 100–300 lines |
| **Dependencies** | None | Knowledge + Patterns | Knowledge | Patterns + Playbooks |

---

## 🔗 Linking Strategy

### Hierarchy
```
Knowledge (bottom, foundational)
    ↑
Playbooks (use Knowledge)
    ↑
Patterns (justify Playbooks, refine Knowledge)
    ↑
Examples (implement Patterns, demonstrate Playbooks)
```

### Cross-Links
Every file should include **Related Knowledge** section:

**From Knowledge**:
```
## Related Knowledge
- [team-identification.md](team-identification.md) – Team deduction uses player identity as key
- [playbooks/extract-summoner-identity.md](../playbooks/extract-summoner-identity.md) – How to implement
- [patterns/identity-resolution-pattern.md](../patterns/identity-resolution-pattern.md) – Why we match this way
```

**From Playbooks**:
```
## Related Knowledge
- [summoner-identification.md](../knowledge/summoner-identification.md) – Player identity formats
- [patterns/identity-resolution-pattern.md](../patterns/identity-resolution-pattern.md) – Matching strategy
- [playbooks/identify-active-player.md](identify-active-player.md) – Using identities to find player
```

**From Patterns**:
```
## Related
- [event-deduplication-and-history.md](../knowledge/event-deduplication-and-history.md) – Dedup theory
- [websocket-events.md](../knowledge/websocket-events.md) – Event transmission
- [deduplicate-events.md](../playbooks/deduplicate-events.md) – Step-by-step implementation
```

---

## 📝 Naming Conventions

### Knowledge Files
- **dash-case**, descriptive noun phrases
- Examples: gameflow.md, summoner-identification.md, live-client-data-constraints.md
- Avoid: abstract terms (abstractions.md), generic labels (data.md)

### Playbook Files
- **dash-case**, imperative verb-noun pairs
- Format: `{verb}-{object}.md` where verb is action verb (detect, extract, calculate, determine, etc.)
- Examples: detect-game-flow-stage.md, extract-summoner-identity.md, calculate-item-gold-value.md

### Pattern Files
- **dash-case**, pattern-name + "-pattern" suffix
- Format: `{concept}-pattern.md`
- Examples: event-driven-state-machine.md, fallback-chain-pattern.md, identity-resolution-pattern.md

### Example Files
- **dash-case**, {concept}.ts
- Examples: gameflow-state-machine.ts, summoner-identifier.ts, team-detector.ts

---

## 🎯 Usage by Role

### **Overlay Developer** (New Feature)
1. Identify Knowledge (understand constraints)
2. Follow Playbook (step-by-step guide)
3. Review Pattern (design decision)
4. Reference Example (code template)

### **API Integrator** (Troubleshooting)
1. Check Knowledge (API spec)
2. Review Playbook (reproduce issue)
3. Study Pattern (is design wrong?)
4. Inspect Example (compare implementation)

### **System Architect** (Optimization)
1. Study Patterns (tradeoffs)
2. Review Examples (performance implications)
3. Update Knowledge (constraints)
4. Revise Playbooks (if needed)

### **Maintenance Contributor** (Patch/Version Update)
1. Update Knowledge (changed behavior)
2. Review Playbooks (broken assumptions)
3. Revise Patterns (if impact is broad)
4. Update Examples (maintain compatibility)

---

## ✅ Quality Checklist

### Knowledge Files
- [ ] Observation grounded in evidence (code refs, API spec)
- [ ] Constraints clearly enumerated
- [ ] Recommendations specific and actionable
- [ ] Related Knowledge section populated
- [ ] No implementation details (defer to Playbooks)

### Playbook Files
- [ ] Goal achievable in one session
- [ ] Prerequisites exhaustive
- [ ] Steps atomic and sequenced
- [ ] Pitfalls cover common mistakes
- [ ] Validation proves playbook works
- [ ] Related Knowledge linked

### Pattern Files
- [ ] Problem clear and justified
- [ ] Solution general enough to reuse
- [ ] Advantages and tradeoffs balanced
- [ ] Examples concrete and runnable
- [ ] No prescriptive tone (avoid "you must")

### Example Files
- [ ] TypeScript, compiles with provided tsconfig.json
- [ ] Implements one Pattern/Playbook
- [ ] Annotated with inline comments
- [ ] Standalone (minimal external dependencies)
- [ ] Demonstrable (can be tested)

---

## 🚀 Growth Strategy

### Quarterly Review
- Identify gaps (topics without coverage)
- Consolidate duplicates
- Promote stable patterns to Playbooks
- Archive obsolete docs

### New Version/Patch
- Update affected Knowledge files
- Review Playbooks for breaking changes
- Note API version in Evidence section
- Bump Examples to latest compiler

### Community Feedback
- Accept proposals via PRs (see contributing.md)
- Encourage issue reports for missing docs
- Invite case studies for new Patterns

---

## 🔄 Conversion Path

Ideas may start in one category and graduate:

1. **New Discovery** → Write as Knowledge (observation)
2. **Repeated Task** → Document as Playbook
3. **Multiple Implementations** → Generalize as Pattern
4. **Working Implementation** → Add to Examples
5. **Proven Practice** → Promote to canonical Playbook/Pattern

---

## 📊 Metrics

Track knowledge base health:
- **Coverage**: % of features with Playbooks
- **Depth**: Knowledge articles per topic
- **Linkage**: Cross-references per file
- **Freshness**: Age of most-outdated file
- **Completeness**: Files with examples and validation

---

**Last Updated**: 2026-12-08  
**Version**: 1.0  
**Maintainer**: LoL Overlay Team
