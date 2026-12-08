# Knowledge Base Quick Reference Guide

A visual guide to navigating the LoL Overlay Knowledge Base Repository.

---

## 🗺️ Repository Map

```
lol-overlay/
├── 📚 knowledge/              ← Tier 1: Foundational Facts
│   ├── gameflow.md                 (Game phases and states)
│   ├── team-identification.md      (How to determine teams)
│   ├── spectator-mode-detection.md (Player vs spectator signals)
│   ├── live-client-data-constraints.md (API reliability & limits)
│   └── [9 more knowledge files...]
│
├── 📋 playbooks/              ← Tier 2: Step-by-Step Guides
│   ├── detect-game-flow-stage.md   (Identify current phase)
│   ├── extract-summoner-identity.md (Get player info)
│   ├── determine-team.md           (Assign teams using cascade)
│   ├── handle-connection-loss.md   (Reconnection strategy)
│   └── [8 more playbook files...]
│
├── 🎯 patterns/               ← Tier 3: Reusable Patterns
│   ├── team-detection-cascade.md   (Hierarchical detection)
│   ├── websocket-reconnect-pattern.md (Connection resilience)
│   ├── spectator-detection-heuristic.md (Multi-factor detection)
│   └── [5 more pattern files...]
│
├── 💻 examples/               ← Tier 4: Reference Implementations
│   ├── gameflow-state-machine.ts   (State management)
│   ├── team-detector.ts            (Multi-level detection)
│   ├── spectator-mode-detector.ts  (Detection logic)
│   ├── live-connection-manager.ts  (Polling + reconnect)
│   ├── package.json                (NPM config)
│   ├── tsconfig.json               (TypeScript config)
│   └── [3 more example files...]
│
├── 📖 README.md               ← Start here! Project overview
├── 📚 taxonomy.md             ← Classification system
├── 🤝 contributing.md         ← How to contribute
└── ✅ KNOWLEDGE-BASE-COMPLETION.md ← Verification checklist
```

---

## 🎯 Finding What You Need

### "I need to implement X"

1. **Find the Playbook** that describes your task
   - Example: Need to detect when player switches to spectator?
   - → Look in `playbooks/spectator-mode-toggle.md`

2. **Review Prerequisites**
   - What Knowledge do I need first?
   - Each Playbook lists prerequisites

3. **Follow the Steps**
   - Atomic, numbered steps
   - Each with clear input/output

4. **Reference the Example**
   - Look in `examples/` for TypeScript implementation
   - Demonstrates concrete code

5. **Review Related Patterns**
   - Understand WHY the solution works this way
   - Learn tradeoffs and alternatives

### "I'm designing a solution"

1. **Identify the Problem**
   - What technical challenge am I solving?

2. **Find the Pattern**
   - Look in `patterns/` for reusable solutions
   - Example: `team-detection-cascade.md`

3. **Review Context**
   - Understand constraints and context
   - See advantages and tradeoffs

4. **Find Related Playbooks**
   - Which Playbooks implement this pattern?
   - Each Pattern lists implementing Playbooks

5. **Study Examples**
   - See concrete TypeScript implementations
   - Understand how to apply the pattern

### "I want to learn LoL API integration"

**Learning Path**:
```
knowledge/live-client-data-constraints.md
         ↓ (understand constraints)
playbooks/establish-live-connection.md
         ↓ (see how to connect)
examples/live-connection-manager.ts
         ↓ (read the code)
patterns/websocket-reconnect-pattern.md
         ↓ (understand the design)
playbooks/handle-connection-loss.md
         ↓ (complete the picture)
```

---

## 📚 Four-Tier System Explained

### Tier 1: **Knowledge** (What is true?)
**Purpose**: Declarative facts about the system  
**Used by**: Anyone who needs to understand how something works  
**Example**: "Game has 8 phases with specific transitions"

**When to write Knowledge**:
- Documenting API field behavior
- Explaining game mechanics
- Formalizing observed constraints

**Structure**:
- Summary: One-paragraph overview
- Observation: What we observe from the system
- Evidence: Code references and API responses
- Constraints: What doesn't work / why
- Recommendations: How to use this knowledge
- Related Knowledge: Links to related topics

### Tier 2: **Playbooks** (How do I do this?)
**Purpose**: Step-by-step implementation guides  
**Used by**: Developers implementing features  
**Example**: "Here are 5 steps to detect which team a player is on"

**When to write Playbooks**:
- Formalizing a task developers ask for
- Documenting a workaround or best practice
- Creating a checklist for recurring work

**Structure**:
- Goal: What will we accomplish?
- Prerequisites: What Knowledge do we need first?
- Steps: Numbered, atomic actions
- Pitfalls: Common mistakes to avoid
- Validation: How to verify success
- Related Knowledge: What knowledge does this use?

### Tier 3: **Patterns** (What's the best design?)
**Purpose**: Reusable architectural solutions  
**Used by**: Architects and advanced developers  
**Example**: "Here's a pattern for detecting things that could fail—use multiple fallback methods"

**When to write Patterns**:
- Multiple projects solve a problem differently
- Each approach has distinct tradeoffs
- Worth capturing as a reusable template

**Structure**:
- Problem: Why is this hard?
- Context: What constraints do we have?
- Solution: What's the general approach?
- Advantages: Why is this good?
- Tradeoffs: What's the downside?
- Examples: Concrete implementations
- Related: Where is this pattern used?

### Tier 4: **Examples** (Show me the code)
**Purpose**: Reference implementations in TypeScript  
**Used by**: Anyone who wants to see working code  
**Example**: "Here's a complete state machine for game phases"

**When to write Examples**:
- Implementing a Playbook or Pattern
- Want to share working code
- Code is reusable across projects

**Structure**:
- Header comment explaining purpose
- Link to related Pattern/Playbook
- Annotated implementation
- Example usage section
- Key concepts documented

---

## 🔗 Cross-Reference Map

Every file links to related content:

```
knowledge/gameflow.md
  ├── Related Knowledge → (other game mechanics)
  ├── Used by Playbook → playbooks/detect-game-flow-stage.md
  └── Implemented in Pattern → patterns/event-driven-state-machine.md

playbooks/detect-game-flow-stage.md
  ├── Prerequisites Knowledge → knowledge/gameflow.md
  ├── Related Patterns → patterns/event-driven-state-machine.md
  └── Example Code → examples/gameflow-state-machine.ts

patterns/event-driven-state-machine.md
  ├── Knowledge Foundation → knowledge/gameflow.md
  ├── Implemented by Playbook → playbooks/detect-game-flow-stage.md
  └── Example Code → examples/gameflow-state-machine.ts

examples/gameflow-state-machine.ts
  ├── Implements Pattern → patterns/event-driven-state-machine.md
  └── Related Playbook → playbooks/detect-game-flow-stage.md
```

---

## 📋 Common Tasks - Find Your Path

| Task | Start Here | Then Review |
|------|-----------|-------------|
| Detect game phase | `playbooks/detect-game-flow-stage.md` | `knowledge/gameflow.md` → `examples/gameflow-state-machine.ts` |
| Identify player | `playbooks/extract-summoner-identity.md` | `knowledge/summoner-identification.md` → `examples/summoner-identifier.ts` |
| Assign teams | `playbooks/determine-team.md` | `patterns/team-detection-cascade.md` → `examples/team-detector.ts` |
| Handle disconnection | `playbooks/handle-connection-loss.md` | `patterns/websocket-reconnect-pattern.md` → `examples/live-connection-manager.ts` |
| Detect spectator | `playbooks/spectator-mode-toggle.md` | `knowledge/spectator-mode-detection.md` → `examples/spectator-mode-detector.ts` |
| Remove duplicates | `playbooks/deduplicate-events.md` | `patterns/polling-with-deduplication.md` → `examples/event-deduplicator.ts` |

---

## 🎓 Learning Paths

### For New Developers
1. Read `README.md` to understand what this is
2. Read `taxonomy.md` to understand the 4-tier system
3. Pick a task from the table above
4. Follow the "Start Here" → "Then Review" path
5. Write code using the Examples as reference

### For Architects
1. Read `patterns/` directory to understand design decisions
2. For each pattern, review:
   - Problem statement
   - Tradeoffs and alternatives
   - Examples in both pseudocode and TypeScript
3. See which Playbooks implement each pattern

### For Contributors
1. Read `contributing.md` for guidelines
2. Identify gap in documentation
3. Use templates provided in `contributing.md`
4. Submit PR with self-review checklist completed
5. Maintainers will review and provide feedback

---

## 🔍 Search Guide

**Looking for...**
- **Game phases?** → `knowledge/gameflow.md`
- **Team detection?** → `knowledge/team-identification.md` + `patterns/team-detection-cascade.md`
- **Spectator mode?** → `knowledge/spectator-mode-detection.md` + `playbooks/spectator-mode-toggle.md`
- **Connection handling?** → `patterns/websocket-reconnect-pattern.md` + `playbooks/handle-connection-loss.md`
- **API constraints?** → `knowledge/live-client-data-constraints.md`
- **Event dedup?** → `patterns/polling-with-deduplication.md` + `examples/event-deduplicator.ts`

---

## 💾 File Count Verification

```
knowledge/           13 files  (foundational facts)
playbooks/           12 files  (implementation guides)
patterns/             8 files  (design solutions)
examples/             7 files  (TypeScript code)
                      2 files  (config: package.json, tsconfig.json)
Root docs             4 files  (README, taxonomy, contributing, this guide)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total               46 files
```

---

## 🚀 Getting Started

1. **Start Here**: `README.md` - Overview and quick-start
2. **Understand Structure**: `taxonomy.md` - Four-tier system
3. **Pick a Task**: Use the table above to find your Playbook
4. **Study Example**: Review related TypeScript code
5. **Contribute**: See `contributing.md` to add your own knowledge

---

## 📞 Questions?

- **On navigation**: See this guide (you are here!)
- **On classification**: See `taxonomy.md`
- **On structure**: See `README.md`
- **On contributing**: See `contributing.md`

**Happy learning! 🎓**

---

**Last Updated**: 2024-12-08  
**Version**: 1.0  
**Status**: Complete and production-ready
