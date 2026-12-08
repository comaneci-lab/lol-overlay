# LoL Overlay Project-Specific Knowledge

This directory contains **project-specific implementation knowledge** for LoL Overlay. These documents explain how LoL Overlay is built, configured, deployed, and maintained—distinct from the generic LoL integration knowledge in the [lol-knowledge-base](https://github.com/comaneci-lab/lol-knowledge-base) repository.

**Key distinction**:
- **lol-knowledge-base**: Reusable knowledge applicable to any LoL integration project (GameFlow states, API constraints, design patterns)
- **lol-overlay/knowledge**: LoL Overlay-specific implementation (Flask proxy, HTML overlays, settings management, build process)

---

## 📂 Project-Specific Knowledge Files (12 Documents, 149 KB)

### 1️⃣ Architecture & Design (25.8 KB)

| File | Purpose | Size |
|------|---------|------|
| **[architecture-overview.md](architecture-overview.md)** | System design: Flask proxy, frontend, data flow, design patterns | 10.1 KB |
| **[design-decisions.md](design-decisions.md)** | Why each architectural choice: Flask vs Node, Polling vs WebSocket, etc. | 15.7 KB |

### 2️⃣ Implementation & Configuration (38.8 KB)

| File | Purpose | Size |
|------|---------|------|
| **[flask-proxy-design.md](flask-proxy-design.md)** | Backend: endpoints, SSL/TLS, polling, caching, error handling | 9.4 KB |
| **[ui-framework-patterns.md](ui-framework-patterns.md)** | Frontend: HTML templates, CSS, JavaScript modules, state management | 13.5 KB |
| **[configuration-management.md](configuration-management.md)** | Settings: settings.ini, validation, migration, customization | 15.9 KB |

### 3️⃣ Features & Operations (37.9 KB)

| File | Purpose | Size |
|------|---------|------|
| **[data-dragon-integration.md](data-dragon-integration.md)** | Asset management: caching, language support, versioning | 9.5 KB |
| **[update-mechanism.md](update-mechanism.md)** | Updates: executable version checking, asset invalidation, migration | 16.1 KB |
| **[language-and-localization.md](language-and-localization.md)** | Languages: 16+ codes, i18n framework, runtime switching | 12.4 KB |

### 4️⃣ Build, Release & Deployment (24.7 KB)

| File | Purpose | Size |
|------|---------|------|
| **[build-and-release.md](build-and-release.md)** | Building: PyInstaller config, versioning, CI/CD pipeline | 13.4 KB |
| **[cross-platform-considerations.md](cross-platform-considerations.md)** | Platforms: Windows/Linux/macOS, distribution, file paths | 11.3 KB |

### 5️⃣ Performance & Troubleshooting (31.3 KB)

| File | Purpose | Size |
|------|---------|------|
| **[performance-optimization.md](performance-optimization.md)** | Optimization: proxy pooling, DOM batching, asset loading, caching | 13.4 KB |
| **[troubleshooting-guide.md](troubleshooting-guide.md)** | Debugging: 6 categories, diagnostic steps, log analysis | 17.9 KB |

---

## 🗺️ Recommended Reading Path

### I'm New to LoL Overlay

```
START HERE:
  1. architecture-overview.md (10 min) → Understand the system
  2. design-decisions.md (15 min) → Understand the why

THEN:
  3. Choose based on your role (Backend/Frontend/DevOps)
```

### I'm a Backend Developer

```
1. architecture-overview.md
2. flask-proxy-design.md
3. data-dragon-integration.md
4. build-and-release.md
5. troubleshooting-guide.md
```

### I'm a Frontend Developer

```
1. architecture-overview.md
2. ui-framework-patterns.md
3. language-and-localization.md
4. performance-optimization.md
5. configuration-management.md
```

### I'm a DevOps/Release Engineer

```
1. architecture-overview.md
2. build-and-release.md
3. cross-platform-considerations.md
4. configuration-management.md
5. update-mechanism.md
```

### I'm Troubleshooting an Issue

```
1. troubleshooting-guide.md (find your symptom)
2. Performance issue? → performance-optimization.md
3. Configuration issue? → configuration-management.md
4. Backend issue? → flask-proxy-design.md
5. Frontend issue? → ui-framework-patterns.md
```

---

## 🔄 Relationship to lol-knowledge-base

LoL Overlay uses generic LoL knowledge from the separate `lol-knowledge-base` repository:

```
lol-knowledge-base/          (Generic, Reusable)
├── knowledge/
│   ├── gameflow.md           ← Used by: architecture-overview.md
│   ├── live-client-data-constraints.md ← Used by: flask-proxy-design.md
│   └── data-dragon-assets.md ← Used by: data-dragon-integration.md
├── playbooks/
│   ├── detect-game-flow-stage.md
│   └── [Generic implementation guides]
└── patterns/
    ├── event-driven-state-machine.md ← Used by: architecture-overview.md
    └── polling-with-deduplication.md ← Used by: ui-framework-patterns.md

lol-overlay/knowledge/       (Project-Specific)
├── architecture-overview.md  (How LoL Overlay uses generic patterns)
├── flask-proxy-design.md     (How LoL Overlay implements backend)
├── ui-framework-patterns.md  (How LoL Overlay implements frontend)
└── [9 other project-specific files]
```

**Cross-Reference Guide**:

| LoL Overlay File | Relates to lol-knowledge-base |
|------------------|------------------------------|
| **architecture-overview.md** | `patterns/event-driven-state-machine.md`, `knowledge/gameflow.md` |
| **flask-proxy-design.md** | `knowledge/live-client-data-constraints.md`, `playbooks/connect-to-lcu.md` |
| **ui-framework-patterns.md** | `patterns/polling-with-deduplication.md`, `examples/gameflow-state-machine.ts` |
| **data-dragon-integration.md** | `knowledge/data-dragon-assets.md`, `playbooks/fetch-champion-data.md` |
| **design-decisions.md** | All `patterns/` files |
| **troubleshooting-guide.md** | `playbooks/troubleshoot-*.md` |
| **language-and-localization.md** | `knowledge/data-dragon-assets.md` (localization section) |

---

## 📖 Documentation Standards

Each file includes:
- **Summary**: 1-2 sentence elevator pitch
- **Structured sections**: Clear organization with examples
- **Code examples**: Real code from LoL Overlay or pseudocode
- **Troubleshooting**: Common issues and solutions
- **Related Documentation**: Links to related files
- **Metadata**: Version, Last Updated, Scope

---

## 💡 Contribution Guidelines

### When Adding Knowledge

1. **New feature**: Document in relevant file
2. **Bug fix**: Update `troubleshooting-guide.md` if applicable
3. **Performance change**: Update `performance-optimization.md`
4. **Configuration option**: Update `configuration-management.md`
5. **Platform issue**: Update `cross-platform-considerations.md`

### File Naming

- Use kebab-case (lowercase-with-dashes)
- Technical concepts, not feature names
- ✅ Good: `flask-proxy-design.md`, `language-and-localization.md`
- ❌ Bad: `role-fix.md`, `overlay-bug.md`

### Knowledge Lifecycle

**Stage 1: Observation** → Document as GitHub issue with label `knowledge-candidate`

**Stage 2: Candidate** → Add to relevant file section with Context, Observation, Impact, Recommendation

**Stage 3: Knowledge** → Verified by multiple projects or tests

**Stage 4: Base Knowledge** → Move to `lol-knowledge-base` if reusable across 2+ projects

---

## ✅ Quick Start

### I Want to Understand LoL Overlay

1. Read [architecture-overview.md](architecture-overview.md) (10 min)
2. Read [design-decisions.md](design-decisions.md) (15 min)
3. Skim relevant implementation file (5-10 min)
4. Done! Start reading source code.

### I Want to Fix a Bug

1. Check [troubleshooting-guide.md](troubleshooting-guide.md)
2. Find your symptom and follow diagnostic steps
3. Read implementation file for relevant component
4. Make code changes
5. Update Knowledge file with any new insights

### I Want to Add a Feature

1. Read [design-decisions.md](design-decisions.md) (understand philosophy)
2. Read implementation file (understand current approach)
3. Check [architecture-overview.md](architecture-overview.md) (understand data flow)
4. Implement feature
5. Add documentation to relevant file
6. Add troubleshooting section if applicable

---

## 📊 Document Statistics

| Category | Files | Total Size |
|----------|-------|-----------|
| Architecture & Design | 2 | 25.8 KB |
| Implementation | 3 | 38.8 KB |
| Features & Operations | 3 | 37.9 KB |
| Build & Release | 2 | 24.7 KB |
| Performance & Troubleshooting | 2 | 31.3 KB |
| **TOTAL** | **12** | **149 KB** |

---

## 🔗 External References

- **[lol-knowledge-base](https://github.com/comaneci-lab/lol-knowledge-base)** - Generic LoL integration Knowledge Base (GitHub)
- **[LoL Overlay README.md](../README.md)** - Project overview, features, usage
- **[GitHub Repository](https://github.com/comaneci-lab/lol-overlay)** - Source code, issues, PRs
- **[GitHub Discussions](https://github.com/comaneci-lab/lol-overlay/discussions)** - Community questions

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay project-specific Knowledge Base  
**Created in**: Session 32fd2656 - Comprehensive project-specific Knowledge documentation
