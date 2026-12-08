# Contributing to LoL Overlay Knowledge Base

This guide explains how to propose, review, and promote changes to the Knowledge Base.

---

## 🤝 Contribution Types

### **1. Add New Knowledge**

**When**: Discovered new API field, documented a game mechanic, formalized an observed pattern

**How**:
1. Create a file in `knowledge/` following the template
2. Ground all observations in Evidence (code references, API responses)
3. Enumerate Constraints clearly
4. Link to related Playbooks/Patterns
5. Submit PR with description of what knowledge fills

**Example PR Title**: "Add knowledge/dragon-soul-stacking.md: Document Dragon Soul acquisition mechanics"

---

### **2. Add New Playbook**

**When**: Implementing a repeated task, documenting a workaround, formalizing tribal knowledge

**How**:
1. Create a file in `playbooks/` following the template
2. Ensure Goal is narrow and achievable in one session
3. Exhaustively list Prerequisites
4. Number Steps atomically
5. Document Pitfalls from actual mistakes
6. Write Validation test cases
7. Link Prerequisites to Knowledge, Patterns
8. Submit PR with use case description

**Example PR Title**: "Add playbooks/extract-dragon-history.md: Step-by-step guide for parsing dragon kill events from spectator data"

---

### **3. Propose New Pattern**

**When**: Discovering a reusable design solution, formalizing architectural decision, capturing lessons learned

**How**:
1. Create a file in `patterns/` following the template
2. Justify Problem clearly (why naive approach fails)
3. Keep Solution general (applicable to multiple projects)
4. Balance Advantages and Tradeoffs (no silver bullets)
5. Provide Examples in pseudocode or TypeScript
6. Link Related implementations and alternatives
7. Submit PR with design rationale

**Example PR Title**: "Add patterns/cascading-team-inference.md: Multi-level team deduction with fallbacks"

---

### **4. Add Reference Implementation**

**When**: Implementing a Playbook or Pattern in production, want to share working code

**How**:
1. Create a file in `examples/` as TypeScript
2. Implement one Pattern/Playbook per file
3. Add inline comments explaining intent
4. Keep external dependencies minimal
5. Ensure code compiles with provided tsconfig.json
6. Add unit test examples (can be pseudocode)
7. Link to related Pattern/Playbook
8. Submit PR with feature description

**Example PR Title**: "Add examples/dragon-history-extractor.ts: Reference implementation for dragon kill deduplication"

---

### **5. Update Existing Content**

**When**: API behavior changed, found a mistake, adding clarity, updating for new game version

**How**:
1. Edit the file directly
2. Update Evidence section with new information
3. If changing constraints, update Related content too
4. Submit PR with "bump reason" (e.g., "Updated for Patch 16.24")

**Example PR Title**: "Update knowledge/gameflow.md: Document new ORNNRAID game mode support"

---

## 📋 Review Process

### **Self-Review Checklist** (before submitting PR)

**All Contributions**:
- [ ] File follows the correct template for its category
- [ ] All links are relative paths and work locally
- [ ] Related Knowledge section is populated
- [ ] No broken cross-references
- [ ] Spelling and grammar checked
- [ ] File is added to appropriate folder (knowledge/, playbooks/, patterns/, examples/)

**Knowledge Files**:
- [ ] Evidence section includes file/line references
- [ ] Constraints are specific, not generic
- [ ] Recommendations are actionable
- [ ] No implementation details (defer to Playbooks)

**Playbook Files**:
- [ ] Goal is achievable in one session
- [ ] Prerequisites completely listed
- [ ] Steps are atomic and ordered
- [ ] Pitfalls cover actual mistakes
- [ ] Validation test cases prove playbook works
- [ ] Related Knowledge linked (prerequisites)
- [ ] Related Patterns linked (design decisions)

**Pattern Files**:
- [ ] Problem clearly justified
- [ ] Solution is general, not project-specific
- [ ] Tradeoffs balanced (no "perfect" claims)
- [ ] Examples are concrete
- [ ] Related section links to implementations

**Example Files**:
- [ ] TypeScript compiles (checked with provided tsconfig.json)
- [ ] Standalone (minimal external imports)
- [ ] Annotated with inline comments
- [ ] Demonstrates one specific Pattern/Playbook
- [ ] Link to related Pattern/Playbook in top comment

### **Community Review**

**Maintainers will check**:
1. **Correctness**: Does the content match Live Client Data API?
2. **Clarity**: Can a new developer understand and apply this?
3. **Completeness**: Are all edge cases covered?
4. **Linkage**: Do cross-references work and make sense?
5. **Consistency**: Does style match other files?
6. **Stability**: Will this remain valid across game patches?

**Review Comments**:
- Maintainers may request clarifications, additional examples, or adjustments
- Respond to all comments before merge
- If major changes requested, may request resubmission after revisions

---

## 🎓 Promotion Path

### **Knowledge → Playbook**

If a Knowledge file generates multiple Playbooks, consider promoting to canonical playbook:
- Good sign: "Every project using this knowledge implements the same steps"
- Action: Generalize as a Playbook, link from Knowledge

### **Playbook → Pattern**

If a Playbook is implemented multiple ways and each has distinct tradeoffs:
- Good sign: "Different projects solve this differently; there's a tradeoff to document"
- Action: Extract as a Pattern, reference from Playbooks

### **Example → Best Practice**

If an Example implementation is used widely and proves robust:
- Good sign: "Teams copy this implementation into their projects"
- Action: Consider documenting its design as a Pattern

---

## 🛠️ Workflow

### **Creating a File**

1. Copy the appropriate template (see below)
2. Fill in sections
3. Test cross-references locally
4. Run spell-check
5. Submit PR

### **Templates**

**Knowledge**:
```markdown
# [Concept Name]

## Summary
...

## Observation
...

## Evidence
...

## Constraints
...

## Recommendations
...

## Related Knowledge
...
```

**Playbook**:
```markdown
# [Task Title]

## Goal
...

## Prerequisites
...

## Steps
...

## Pitfalls
...

## Validation
...

## Related Knowledge
...
```

**Pattern**:
```markdown
# [Pattern Name]

## Problem
...

## Context
...

## Solution
...

## Advantages
...

## Tradeoffs
...

## Examples
...

## Related
...
```

**Example** (TypeScript):
```typescript
/**
 * [Brief description]
 * 
 * Related Pattern: [path to pattern or playbook]
 * 
 * This example demonstrates:
 * - [Key concept 1]
 * - [Key concept 2]
 */

// Implementation...
```

---

## 🚀 PR Submission

### **PR Title Format**
```
[type]: [Description]

Types:
- add      : Add new Knowledge/Playbook/Pattern/Example
- update   : Modify existing content
- fix      : Correct errors (typos, broken links, etc.)
- refactor : Reorganize without changing meaning
```

### **PR Description Template**
```markdown
## What

One-paragraph summary of changes.

## Why

Why is this change valuable? What problem does it solve?

## Related

Links to related files, issues, PRs.

## Checklist

- [ ] Self-review completed
- [ ] Links verified locally
- [ ] Follows template format
- [ ] No external dependencies (examples only)
```

### **Example PR Description**
```markdown
## What

Add playbooks/extract-dragon-history.md documenting how to identify and extract dragon kill events from spectator_data.json when live events unavailable.

## Why

Teams integrating spectator mode frequently ask: "How do I track dragon kills when the API doesn't provide events?" This playbook answers that by walking through JSON parsing, timestamp correlation, and error handling.

## Related

- knowledge/spectator-mode-detection.md (prerequisite)
- knowledge/dragon-system.md (domain knowledge)
- patterns/fallback-chain-pattern.md (design pattern)
- examples/spectator-data-parser.ts (reference implementation)
```

---

## 🔄 Maintenance

### **Quarterly Reviews**

Maintainers perform quarterly audits:
1. **Freshness**: Which files haven't been updated in 6 months?
2. **Linkage**: Are all cross-references still valid?
3. **Coverage**: What topics lack Playbooks?
4. **Deprecation**: Are any files obsolete after game updates?

### **Community Help**

- **Issue Reports**: "I found a mistake in..."
- **Feature Requests**: "We should document how to..."
- **Questions**: "Can you clarify..."

All are welcome. File an Issue if unsure whether to open a PR.

---

## 📞 Questions?

- **On contribution process**: Open an Issue asking for guidance
- **On content accuracy**: Comment directly in PR
- **On taxonomy or structure**: Ask a Maintainer

---

## ✨ Code of Conduct

All contributors agree to:
- Be respectful in feedback
- Assume good intent in questions
- Help others learn and contribute
- Focus on content quality, not perfection
- Share knowledge openly

---

**Last Updated**: 2026-12-08  
**Current Maintainers**: LoL Overlay Team  
**How to Become a Maintainer**: Contribute consistently, demonstrate domain expertise, volunteer in Issues
