# LoL Overlay System Architecture Overview

## Summary

LoL Overlay は、League of Legends の Live Client Data API を利用して、ゲーム情報を OBS Studio にリアルタイム表示するシステムです。ローカルプロキシ（Flask）を介して API を受信し、HTML/CSS/JavaScript で複数のオーバーレイを構成・表示します。

---

## System Architecture

### High-Level Flow

```
┌─────────────────────────────────────────────────────────┐
│                 Riot Client (PC)                        │
│         Live Client Data API (127.0.0.1:2999)           │
└────────────────────────┬────────────────────────────────┘
                         │ HTTPS (self-signed cert)
                         │
        ┌────────────────▼────────────────┐
        │   LoL Overlay (Flask Proxy)     │
        │   127.0.0.1:8888                │
        │  - Cache management            │
        │  - Language localization        │
        │  - Data normalization           │
        └────────────────┬────────────────┘
                         │ HTTP
        ┌────────────────▼────────────────┐
        │   OBS Browser Source            │
        │  HTML/CSS/JavaScript            │
        │  ├─ TopBar Overlay              │
        │  ├─ GoldChart                   │
        │  ├─ ObjectiveTimer              │
        │  └─ [Other overlays]            │
        └─────────────────────────────────┘
```

---

## Core Components

### 1. Flask Proxy (`LoLProxy.py`)

**Purpose**: Acts as a bridge between Riot Client API and browser overlays

**Responsibilities**:
- Accept HTTPS connections from Live Client Data API (127.0.0.1:2999)
- Transform API responses (wrap in `{ok, data}` envelope)
- Manage caching (language-specific, version-based)
- Normalize data format for browser consumption
- Serve JSON endpoints: `/allgamedata`, `/playerlist`, `/activeplayer`, `/eventdata`, `/gamestats`

**Key Features**:
- Self-signed SSL/TLS certificate handling
- Language-based Data Dragon asset management
- Polling interval management (typically 1 second)
- Error handling and fallback strategies

**Configuration**:
```ini
[settings]
language = ja_JP
proxy_port = 8888
api_port = 2999
```

### 2. Frontend (HTML/CSS/JavaScript)

**Location**: `html/`, `css/`, `js/`

**Overlays**:
- **LoL_TopBar_Overlay.html**: Player stats, kills/deaths, roles
- **LoL_GoldChart.html**: Team gold over time
- **LoL_ObjectiveTimer.html**: Dragon/Baron respawn timers
- **LoL_MatchOrder.html**: Game timer and phase
- [Additional overlays in `html/` directory]

**Key JavaScript Files**:
- `LoL_Api.js`: HTTP client for proxy communication
- `LoL_Config.js`: Configuration management
- `LoL_Language.js`: Localization
- `LoL_[Feature].js`: Feature-specific logic

**Technology Stack**:
- Vanilla JavaScript (no frameworks)
- CSS Grid/Flexbox for responsive layout
- Real-time polling (1 sec interval)
- DOM manipulation with event listeners

### 3. Data Dragon Integration

**Purpose**: Cache and serve localized game assets (champions, items, spells, runes)

**Location**: `assets/`, `json/`

**Management**:
- Version tracking: `.ddragon-version` file
- Language-specific caching: `json/<language>/`
- Automatic update detection
- Fallback strategies for missing assets

**Supported Languages**: 25+ (ja_JP, en_US, ko_KR, zh_CN, etc.)

---

## Data Flow

### Polling Cycle (1 second interval)

```
1. Browser requests LoL_Api.js function
       ↓
2. Proxy fetches from Live Client Data API
       ↓
3. Cache check (version + language)
       ↓
4. Response wrapping: {ok: true, data: {...}}
       ↓
5. Browser processes data
       ↓
6. Update DOM with new state
```

### Cache Invalidation Triggers

| Trigger | Action |
|---------|--------|
| **Patch update** | `.ddragon-version` changes → Clear all caches |
| **Language change** | User updates `settings.ini` → Clear language-specific cache |
| **Connection loss** | Reconnect detected → Resync all state |
| **Manual refresh** | User clicks "Update" button → Force refresh |

---

## Configuration & Customization

### Settings File (`settings.ini`)

```ini
[settings]
language = ja_JP           # Data Dragon language
proxy_port = 8888          # Proxy listening port
api_port = 2999            # Riot Client API port
update_interval = 1.0      # Polling interval (seconds)
timeout = 0.3              # HTTP timeout
```

### Custom CSS (`css/custom/LoLOverlay.custom.css`)

Developers can override styles without modifying core CSS:
- Color schemes
- Font sizes
- Layout adjustments
- Animation effects

### Overlay HTML Customization

Each overlay can be customized independently:
- Include only needed overlays in OBS
- Adjust width/height per overlay
- Modify CSS classes for styling
- Extend with additional JavaScript

---

## Key Design Patterns

### 1. Event-Driven State Management

**Pattern**: Track `wasStarted` state before updating `gameStarted`
```javascript
const before = gameStarted
gameStarted = hasGameEvent(events, "GameStart")
if (!before && gameStarted) {
  activateOverlays()  // Transition detected
}
```

**Benefit**: Idempotent state transitions, prevents duplicate triggers

### 2. Polling with Deduplication

**Pattern**: Use Event ID to track seen events
```javascript
if (currentEventID < event.EventID) {
  processEvent(event)
  currentEventID = event.EventID
}
```

**Benefit**: Handles polling gaps, prevents event replay

### 3. Fallback Chain

**Pattern**: Try primary, fallback to secondary, then tertiary
```javascript
team = player.team ||          // Primary
      teamMap.get(player) ||    // Secondary
      inferTeam(player) ||      // Tertiary
      "UNKNOWN"                 // Default
```

**Benefit**: Graceful degradation, robust handling of missing data

### 4. Cache Invalidation

**Pattern**: Version-based cache keys with language awareness
```javascript
cacheKey = `ddragon_${type}_${language}_${version}`
```

**Benefit**: Automatic detection of patch updates, language-specific caching

---

## Connection & Error Handling

### Live Client Data API Connection

1. **Initialization**: Detect when Riot Client starts
2. **Connection**: Establish HTTPS to 127.0.0.1:2999
3. **Polling**: Fetch game data every 1 second
4. **Error Handling**:
   - Timeout (0.3s) → Retry with exponential backoff
   - Certificate error → Trust self-signed cert
   - Connection lost → Reset state, attempt reconnection

### Recovery Strategy

```
Connected → Data flowing
   ↓ (error)
Attempting reconnection
   ↓ (timeout)
Waiting for Riot Client restart
   ↓ (detected)
Reconnected → Data flowing
```

---

## Multi-Overlay Coordination

### State Synchronization

Multiple overlays running simultaneously must share:
- Game phase (lobby, champ select, in-game, ended)
- Player list and states
- Event history
- Asset cache

**Solution**: Store state in `localStorage` or shared module-level variables

### Event Deduplication

Events from Live Client Data API may be delivered to multiple overlays:

**Pattern**: Central event processing with ID tracking
```javascript
// Global event processor
class EventProcessor {
  processedEventIDs = new Set()
  
  process(event) {
    if (!this.processedEventIDs.has(event.EventID)) {
      this.processedEventIDs.add(event.EventID)
      this.notify(event)
    }
  }
}
```

---

## Performance Considerations

### Polling Interval

- **1 second**: Default polling interval (balance between latency and load)
- **Limitation**: Events between polls are missed
- **Mitigation**: Use monotonically increasing Event ID to detect gaps

### Asset Caching

- **Data Dragon assets**: Cached per language in `assets/`
- **Game data**: Cached with version in `json/`
- **In-memory**: Current game state in JavaScript variables
- **Invalidation**: Automatic on patch/language change

### DOM Update Optimization

```javascript
// Avoid reflow thrashing
requestAnimationFrame(() => {
  // Update all DOM nodes at once
  updatePlayerList()
  updateGoldChart()
  updateTimers()
})
```

---

## Troubleshooting Guide

### No Data Displayed

1. ✅ Verify `LoLAPIGet.exe` is running
2. ✅ Check OBS browser source URL is correct
3. ✅ Confirm Riot Client is in a supported game mode
4. ✅ Check proxy logs for connection errors

### Language Mismatch

1. ✅ Update `settings.ini` language
2. ✅ Restart `LoLAPIGet.exe`
3. ✅ Clear browser cache
4. ✅ Update OBS browser source

### Assets Not Displaying

1. ✅ Verify `assets/` directory is populated
2. ✅ Check Data Dragon version in `.ddragon-version`
3. ✅ Use "Update assets/JSON" button to refresh
4. ✅ Restart application

---

## Related Documentation

- **[data-dragon-integration.md](data-dragon-integration.md)** - Asset management details
- **[flask-proxy-design.md](flask-proxy-design.md)** - Backend implementation
- **[ui-framework-patterns.md](ui-framework-patterns.md)** - Frontend architecture
- **[configuration-management.md](configuration-management.md)** - Settings and customization
- **[lol-knowledge-base/patterns/event-driven-state-machine.md](../knowledge-base/patterns/event-driven-state-machine.md)** - Generic state machine pattern
- **[lol-knowledge-base/patterns/polling-with-deduplication.md](../knowledge-base/patterns/polling-with-deduplication.md)** - Generic polling pattern

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay system architecture
