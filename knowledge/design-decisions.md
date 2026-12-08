# Design Decisions & Architectural Rationale

## Summary

This document explains the "why" behind key architectural choices in LoL Overlay. Understanding these decisions helps contributors make consistent choices and avoid re-litigating settled design questions.

---

## 1. Flask Backend (Python) over Other Backends

### Decision
Use Python Flask for the HTTP proxy instead of Node.js, Go, or compiled language.

### Context
LoL Overlay needs:
- Lightweight proxy to Riot Client API
- Asset caching (JSON, images)
- Minimal startup time
- Cross-platform (Windows/Linux/macOS)

### Why Flask (Python)?

**Advantages**:
1. **Fast to develop & modify**
   - Scripts deployable without build step
   - Easier for community contributions
   - Quick prototyping of new endpoints

2. **Minimal dependencies**
   - Only Flask + requests (2 packages)
   - No heavy runtime (vs Node)
   - Smaller download footprint

3. **Standard in LoL integration community**
   - Familiar to Python-using devs
   - Many LoL projects use Python
   - Easier hiring/contributions

4. **System integration**
   - Easy to call system commands
   - Easy file I/O for cache
   - Direct access to OS resources

**Tradeoffs**:
- Performance: ~20ms per request (acceptable for UI polling)
- Startup time: ~2s (acceptable for overlay application)
- CPU usage: Higher than Go, but <5% typical

### Why Not Alternatives?

| Backend | Why Not | Notes |
|---------|---------|-------|
| Node.js | Heavier runtime (100+ MB) | Overkill for simple proxy |
| Go | Harder for contributors | Requires compilation knowledge |
| .NET | Windows-only | LoL exists on Linux too |
| Rust | High barrier to entry | Compiler complexity |

### Conclusion
Flask chosen for **developer velocity** + **community fit** over raw performance. Performance perfectly adequate for overlay use case.

---

## 2. Vanilla HTML/CSS/JS over Frameworks

### Decision
No framework (React, Vue, Angular). Use plain HTML/CSS/JavaScript.

### Context
Overlays are small, single-purpose applications:
- TopBar: ~20 DOM elements
- GoldChart: ~200 elements (chart canvas)
- ObjectiveTimer: ~30 elements

### Why Vanilla JavaScript?

**Advantages**:
1. **Zero dependencies**
   - No build step required
   - Open HTML file directly in browser
   - No NodeJS or bundler needed

2. **Minimal startup overhead**
   - Frameworks: 100+ KB minified
   - Vanilla: <10 KB total JS per overlay
   - Instant load time

3. **Transparent DOM manipulation**
   - Direct `innerHTML` clear to understand
   - No virtual DOM complexity
   - Easier debugging with browser DevTools

4. **Custom CSS simple**
   - No CSS-in-JS abstraction
   - Users can edit `.css` files directly
   - Easy customization

**Tradeoffs**:
- Code repetition: No component abstraction
- State management: Manual tracking of state
- Scalability: Would break at 10+ overlays

### Why Not Frameworks?

| Framework | Problem | Verdict |
|-----------|---------|---------|
| React | 100KB + build complexity | Overkill for simple overlays |
| Vue | Requires build step | Still adds overhead |
| Svelte | Still needs compilation | No benefit for small app |

### When to Reconsider
Only if:
1. LoL Overlay grows to 10+ overlays with complex interactions
2. Code duplication becomes maintenance burden
3. Framework features (routing, state) become necessary

Currently: Vanilla is right choice.

---

## 3. Polling (1 second) over WebSocket

### Decision
Poll Riot Client API every 1 second instead of using WebSocket for push updates.

### Context
Live Client Data API does NOT support WebSocket. Only option is HTTP polling.

### Why Polling?

**Advantages**:
1. **Stateless proxy**
   - No persistent connections to maintain
   - Restart proxy anytime without disconnecting clients
   - Easy horizontal scaling (future)

2. **Simple error handling**
   - Lost connection → retry next poll
   - No reconnection logic needed
   - Transparent to overlay code

3. **Fault tolerance**
   - Proxy crash: overlay waits 1 second, tries again
   - Network hiccup: next poll succeeds
   - No stuck connections

4. **Browser-friendly**
   - No special HTTP/2 requirements
   - Works behind all corporate proxies
   - No firewall issues

**Tradeoffs**:
- Latency: 500ms average (up to 1000ms worst case)
- Network: 60 requests/minute (negligible bandwidth)
- CPU: <1% from polling alone

### Why Not WebSocket?

```
Riot Client Live Client Data API:
  ✅ Supports: HTTP GET only
  ✅ Provides: Updated data on each request
  ❌ Supports: WebSocket NO
  ❌ Supports: Long-polling NO
  ❌ Supports: Server-Sent Events NO
```

**Constraint**: API doesn't support it, so polling only viable option.

### Polling Interval Choice: 1 Second

**Why not 100ms (faster)?**
- API updates every 100ms
- But 60 requests/second = network waste
- Browser poll budget: limited (tab efficiency)
- Empirically: 1s provides good UX + efficiency tradeoff

**Why not 5 seconds (slower)?**
- Gold chart becomes jittery (5s gaps between points)
- Timers become visibly delayed
- Player actions delayed in display

**1 second**: empirically optimal for LoL game events
- Cooldowns tick every second (align with game logic)
- Gold changes at ~1s intervals typical
- Smooth enough for real-time feel

### Conclusion
Polling is **only viable option** given API constraints. 1 second interval **optimal for game mechanics**.

---

## 4. Caching Strategy: Version + Language Invalidation

### Decision
Cache JSON/images with invalidation triggered by version change or language switch, not TTL.

### Context
Data Dragon assets are:
- Large (2-50 MB total)
- Infrequently updated (new patch every 2 weeks)
- Language-specific (12+ languages)

### Why Version-Based Cache?

**Problem with TTL (Time-To-Live)**:
```
TTL cache expires in 24 hours → old assets served for 24 hours after patch
Players stuck with old champion images/stats
```

**Problem with No Cache**:
```
No cache → download 2-50 MB on every game start
Slow startup, high bandwidth
```

**Solution: Version-Based**:
```
1. Store version in .ddragon-version file
2. On startup: check if file version == CDN version
3. If different: clear cache, download new version
4. If same: use cached assets (instant startup)
```

**Benefits**:
- Assets always up-to-date after patch
- Instant startup if no patch
- Automatic migration to new version
- Language changes don't break cache

### Why Separate Cache Per Language?

**Problem with single cache**:
```
User switches language (ja_JP → en_US)
Still shows old language files
```

**Solution: Language-aware cache**:
```
cache/json/ja_JP/champion.json
cache/json/en_US/champion.json
cache/json/ko_KR/champion.json
```

**When language changes**:
```
1. Clear cache/json/OLD_LANGUAGE/ folder
2. Fetch cache/json/NEW_LANGUAGE/ from CDN
3. UI updates with new language
```

### Cache Invalidation Events

| Event | Action |
|-------|--------|
| Patch detected | Clear all cache folders |
| Language changed | Clear old language cache |
| Manual refresh | Manual clear (optional) |
| App restart | Validate version, keep if matches |

---

## 5. Single HTML File per Overlay

### Decision
Each overlay is standalone HTML file (TopBar.html, GoldChart.html, etc.) not dynamically generated.

### Context
Overlays have different:
- UI structure (table vs chart vs timeline)
- JavaScript logic (player list vs gold trend)
- Styling needs (compact vs wide)

### Why Single File?

**Advantages**:
1. **Independent deployment**
   - Each overlay works standalone
   - Update one without affecting others
   - Easy for users to customize individually

2. **Clear separation**
   - No shared component state
   - No complex coupling
   - Easy to understand each overlay

3. **Fast development**
   - New overlay: copy template, modify
   - No build system needed
   - Direct HTML editing

**Tradeoffs**:
- Code repetition: common CSS/JS copied
- Maintenance: changes in common logic replicated
- Scalability: messy at 20+ overlays

### Why Not Single Page App?

```
Single Page App (SPA) problems:
  ❌ Requires build step
  ❌ Requires router logic
  ❌ Users can't edit HTML directly
  ❌ Single point of failure (app crashes = all overlays down)
```

### Why Not Server-Rendered?

```
Server-rendered templates (Jinja2) problems:
  ❌ Tight coupling to Flask
  ❌ Requires Flask restart for changes
  ❌ Template compilation overhead
  ❌ Harder for community to extend
```

### Conclusion
Single HTML files chosen for **simplicity** and **user customization ease**. Code duplication acceptable at current scale (4-6 overlays).

---

## 6. No Real-Time Collaboration

### Decision
Single user per proxy instance. No multiplayer overlay sync.

### Context
Overlays designed for:
- Personal streaming setup
- Solo ranked climbing
- Personal stats tracking

### Why No Collaboration?

**Problems with collaboration**:
1. **State sync complexity**
   - WebSocket needed between proxies
   - Conflict resolution (who wins if both update?)
   - Eventual consistency issues

2. **Tournament constraints**
   - Tournament rules often forbid "unauthorized tools"
   - Collaboration feature increases scrutiny
   - Simpler tool = safer legally

3. **Low demand**
   - Community hasn't requested
   - Use case unclear (why share overlay?)
   - Additional complexity not justified

### Why Single User?

**Advantages**:
1. **No backend state management**
   - Proxy doesn't track users
   - Restart anytime
   - Simple architecture

2. **Privacy**
   - No user tracking
   - No data sent to servers
   - Fully local execution

3. **Legal clarity**
   - Single-user tool less scrutinized
   - Easier Riot approval

### Future Consideration
If 10+ requests for collaboration: revisit with limited scope (same LAN only, no server storage).

---

## 7. No Machine Learning / Prediction

### Decision
Display only observed data. No ML predictions, ML-based recommendations, or AI-generated insights.

### Context
Could theoretically predict:
- Next buff timer based on game state
- Recommended builds using ML
- Enemy cooldown predictions
- Win probability estimates

### Why No ML?

**Problems with ML**:
1. **Legal risk**
   - Riot ToS unclear on predictions
   - "Unfair advantage" is subjective
   - Easier to defend against factual display

2. **Maintenance burden**
   - Models require updating with patches
   - Balance changes break predictions
   - New champions need new training data

3. **Accuracy issues**
   - Game is too complex for simple models
   - Predictions would be wrong often
   - Erodes user trust

4. **Community concerns**
   - "Is this cheating?" questions
   - Ethical concerns about assistance
   - Reputational risk

### Why Factual Display Only?

**Advantages**:
1. **Clear legal ground**
   - "Just displaying API data"
   - Hard to argue against
   - Aligns with Riot philosophy

2. **Low maintenance**
   - Data format changes: proxy updates endpoint
   - No model retraining needed
   - Scales easily

3. **User trust**
   - "I see what the game sees"
   - Easy to verify correctness
   - No black-box concerns

### Conclusion
Factual display safer and simpler. ML adds complexity without clear benefit.

---

## 8. No Build Step (Direct File Execution)

### Decision
HTML files served directly. No compilation, minification, or transpilation.

### Context
Modern web development uses:
- TypeScript compilation
- CSS preprocessing (SASS)
- Module bundling (Webpack)
- Minification

LoL Overlay doesn't use any of these.

### Why No Build Step?

**Advantages**:
1. **User customization**
   - Open HTML in editor
   - Modify CSS/JS directly
   - Changes apply immediately (F5)
   - No build command needed

2. **Transparent execution**
   - What you see (source) = what runs
   - Debugging straightforward
   - Security auditable

3. **Zero tooling requirement**
   - No NodeJS needed to run
   - No Python virtualenv for users
   - Just LoLAPIGet.exe + web browser

4. **Community friendly**
   - Lower barrier to modify
   - No "build system knowledge" needed
   - Easier for non-programmers to tweak

**Tradeoffs**:
- Performance: No minification (but files small anyway)
- Developer experience: No type checking (but Python checks server-side)
- Code organization: No modules (but scope manageable)

### Why Not TypeScript?

```
TypeScript would require:
  1. Node.js installation (100+ MB)
  2. npm packages (hundreds of files)
  3. Build step (adds 5-10 seconds)
  4. Learning curve for contributors
```

For simple overlays: too much overhead.

### Conclusion
Direct execution prioritizes **user customization** and **simplicity** over developer convenience.

---

## 9. Local Proxy Only (No Cloud Sync)

### Decision
Proxy runs only on local machine (127.0.0.1:8888). No cloud backend, no account system, no data sync.

### Context
Could theoretically:
- Store overlay settings in cloud
- Sync between machines
- Provide cloud backups
- Track statistics on servers

### Why Local Only?

**Advantages**:
1. **Privacy**
   - No data leaves your computer
   - No account creation needed
   - No tracking/analytics by default

2. **Legal safety**
   - No "telemetry" accusations
   - Fully transparent (all code local)
   - Less scrutiny from Riot

3. **Reliability**
   - No cloud outage = still works
   - No dependency on external servers
   - Works offline (mostly)

4. **Simplicity**
   - No authentication logic
   - No database needed
   - No deployment to servers
   - No DevOps burden

**Tradeoffs**:
- Settings not synced across machines
- No statistics collection (user can't track trends across seasons)
- No multi-machine setup

### When to Reconsider
Only if community explicitly requests multi-machine sync AND willing to manage account system.

---

## 10. Minimal Logging by Default

### Decision
Logs disabled by default. Only enable with `debug_mode = true` in settings.ini.

### Context
Could log:
- Every API request/response
- Performance metrics
- Error details
- Telemetry

### Why Minimal Logging?

**Advantages**:
1. **Performance**
   - No I/O overhead
   - No log file bloat
   - Faster polling loop

2. **Privacy**
   - No game data in log files
   - No player names logged
   - Clean shutdown

3. **User experience**
   - Terminal window less cluttered
   - Easier to spot real errors
   - Faster troubleshooting

**When to Enable**:
- Developer debugging new feature
- Troubleshooting connection issue
- Performance profiling

### Logging Levels

```ini
[settings]
log_level = WARNING  # Only errors + warnings (default)
log_level = INFO     # Also informational messages
log_level = DEBUG    # Verbose, include all API calls
```

---

## Summary: Design Philosophy

**LoL Overlay values**:
1. **Simplicity** > Features
2. **User customization** > Polished UI
3. **Transparency** > Performance optimization
4. **Local-first** > Cloud integration
5. **Factual display** > Intelligence/prediction
6. **Community-friendly** > Developer convenience

This philosophy informs all future decisions.

---

## Related Documentation

- **[architecture-overview.md](architecture-overview.md)** - System structure
- **[flask-proxy-design.md](flask-proxy-design.md)** - Backend implementation
- **[ui-framework-patterns.md](ui-framework-patterns.md)** - Frontend patterns
- **[configuration-management.md](configuration-management.md)** - Configuration

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay design decisions
