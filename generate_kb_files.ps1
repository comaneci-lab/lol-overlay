$baseDir = "C:\Users\kennj\Desktop\git\lol-overlay"

# Knowledge files
$knowledgeFiles = @{
    "assigned-position.md" = @{
        "title" = "Assigned Position"
        "content" = @"
# Assigned Position

## Summary
Live Client Data API provides assigned positions (TOP, JUNGLE, MIDDLE, BOTTOM, UTILITY) in the `position` field of each player object. This field indicates the champion's intended role within the team composition and is used by overlays for role-specific display and stat collection.

## Observation

### Position Field Definition

Each player in `allPlayers[]` includes:

```
player.position ∈ {"TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"}
```

The field represents Riot's internal role assignment from draft/matchmaking. It is **independent of actual gameplay position** (e.g., a player assigned MIDDLE may roam to botlane).

### Storage and Retrieval

Position is typically cached at player-discovery time:

```
assignedPositions = new Map()
for each player in allPlayers:
  assignedPositions.set(player.summonerName, player.position)
```

Fallback candidates when primary position unavailable:
1. Stored assignedPositions map
2. Live-updated player.position from current poll
3. UTILITY (safest default)

### Role-Specific Feature Control

Some overlays (e.g., item build suggestions) may filter by position:

```
function isApplicablePosition(position, allowedRoles) {
  return allowedRoles.includes(position)
}
```

## Evidence

- **Source**: live-client-data-spec.md → allPlayers[].position
- **Implementation**: LoL_Api.js → assignedPositions Map, getPlayerPosition()
- **Enum Values**: {"TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"}

## Constraints

1. **Field Availability**: Not all API modes return position; fallback to null or UTILITY
2. **Immutability During Game**: Position assigned at draft does not update during gameplay
3. **Value Ambiguity**: Position name does not guarantee gameplay location (roaming, swaps possible)
4. **Enum Exhaustiveness**: Only 5 values defined; custom or legacy values not expected

## Recommendations

1. **Store position at player discovery** (first time allPlayers updated after GameStart)
2. **Treat position as metadata**, not as real-time gameplay indicator
3. **Cache across polls** to handle transient API omissions
4. **Provide UTILITY as default** when position unavailable

## Related Knowledge

- [summoner-identification.md](summoner-identification.md) – Position associated with player identity
- [live-client-data-constraints.md](live-client-data-constraints.md) – Player object field definitions
- [playbooks/infer-player-role.md](../playbooks/infer-player-role.md) – Position-based role inference
"@
    }
    "summoner-spells.md" = @{
        "title" = "Summoner Spells"
        "content" = @"
# Summoner Spells

## Summary
Each player summons two Summoner Spells (e.g., Flash, Smite, Heal) selected during champion select. The Live Client Data API provides spell identifiers, cooldown information, and descriptions via `activePlayer.abilities` and `allPlayers[].summonerSpells`. Overlays display current cooldown status and ability icons.

## Observation

### activePlayer Spell Details

For the local player, detailed cooldown information is available:

```
activePlayer.summonerSpellOne.displayName → "Flash"
activePlayer.summonerSpellOne.rawDescription → cooldown text, e.g. "RECHARGE_TIME: 300"
activePlayer.summonerSpellTwo.displayName → "Smite"
```

### allPlayers[] Spell Summary

Allies and enemies show simplified info:

```
player.summonerSpells.summonerSpellOne.displayName
player.summonerSpells.summonerSpellTwo.displayName
// Cooldown details typically absent for other players
```

### Cooldown State Tracking

Spells have cooldown counters that reset per use. The API reports remaining cooldown time (seconds). Tracking requires polling and comparing:

```
previous cooldown time > current cooldown time (reset detected)
→ Spell was used this poll cycle
```

## Evidence

- **Source**: live-client-data-spec.md → allPlayers[].summonerSpells, activePlayer.summonerSpells
- **Implementation**: LoL_Api.js references activePlayer.summonerSpellOne/Two
- **Cooldown Reference**: rawDescription field contains server-side cooldown metadata

## Constraints

1. **Limited Cooldown Detail**: Other players' cooldown times often unavailable; only displayName reliable
2. **Display Name Localization**: Names change with language; store ID or iconKey when possible
3. **Cooldown Not Directly Exposed**: Extract from rawDescription or poll differential
4. **Icon Path Convention**: Typically "assets/spell/{spellId}.png" or variants

## Recommendations

1. **For activePlayer**: Poll cooldown regularly and track changes
2. **For allies/enemies**: Display available spell names; don't guess cooldown
3. **Cache summoner spell metadata** (name, icon) to reduce display flicker
4. **Handle missing rawDescription gracefully** (use static cooldown defaults)

## Related Knowledge

- [live-client-data-constraints.md](live-client-data-constraints.md) – Player object abilities section
- [data-dragon-spec.md](data-dragon-spec.md) – Summoner spell icon and metadata
- [playbooks/extract-summoner-identity.md](../playbooks/extract-summoner-identity.md) – Identifying active player for detailed spell info
"@
    }
    "item-gold-valuation.md" = @{
        "title" = "Item Gold Valuation"
        "content" = @"
# Item Gold Valuation

## Summary
Gold economics in overlays are **not based on earned gold** (unavailable in Live Client Data API), but on **current item value**: the sum of prices of items in the player's inventory, multiplied by quantity. Data Dragon's `gold.total` field (item's completed price) provides unit cost; multiply by count and sum across all items.

## Observation

### Calculation Formula

```
playerTotalGold = Σ(item[i].gold.total × item[i].count)
                 ∀ item ∈ player.items[]
```

**Example**:
- Boots (1100 gold) × 1 = 1100
- Sword (3100 gold) × 1 = 3100
- Control Ward (75 gold) × 2 = 150
- Total = 4350

### Data Sources

**Live Client Data API** (`player.items[]`):
```
item = {
  itemID: 2003,
  count: 1,
  slot: 0
}
```

**Data Dragon** (`item.json` → `data["2003"].gold.total`):
```
gold.total: 1100
```

### Missing Price Fallback

If Data Dragon data unavailable:
1. Check item.price field (sometimes provided by API)
2. Use hardcoded lookup table (last-known prices)
3. Assign 0 (conservative estimate)

## Evidence

- **Source**: gold-valuation-pattern.md, live-client-data-spec.md
- **Implementation**: LoL_GoldChart.js, LoL_CSPerMinute.js → getPlayerTotalGold()
- **Data Dragon Schema**: data-dragon-spec.md → item.gold.total

## Constraints

1. **Not Earned Gold**: Reflects inventory value, not lifetime gold gained
2. **Consumable Waste**: Potion usage, ward purchases not reflected in final value
3. **Sold Item Loss**: Partial refund on resale (typically 70%) not modeled
4. **Multi-Stack Items**: Items with count > 1 (wards, potions) must include count multiplier
5. **Missing Prices**: Some items may lack gold.total; fallback strategy required

## Recommendations

1. **Cache Data Dragon item prices** to avoid repeated lookups
2. **Validate item.count** (default to 1 if missing or invalid)
3. **Sort items by slot** before processing to match UI order
4. **Log missing prices** for debugging data integrity
5. **Display as "Gold Value" not "Earned Gold"** to avoid user confusion

## Related Knowledge

- [data-dragon-spec.md](data-dragon-spec.md) – Item price schema
- [live-client-data-constraints.md](live-client-data-constraints.md) – Player items array
- [playbooks/calculate-item-gold-value.md](../playbooks/calculate-item-gold-value.md) – Step-by-step calculation
"@
    }
    "websocket-events.md" = @{
        "title" = "WebSocket Events"
        "content" = @"
# WebSocket Events

## Summary
Live Client Data API provides only HTTP polling; real-time event delivery requires either short-interval polling or integration with external event systems (e.g., OBS WebSocket for stream updates). Some projects use custom WebSocket layers atop HTTP polling to broadcast events to multiple consumers.

## Observation

### HTTP Polling as Event Source

The Live Client Data API endpoints return data snapshots. Event detection occurs via comparison:

```
Previous poll: events = [GameStart]
Current poll:  events = [GameStart, ChampionKill(id=1)]
Diff: ChampionKill is new → emit event
```

### Event Deduplication by ID

Events include an `EventID` field (monotonically increasing) or rely on array position:

```
seen = Set()
for event in events:
  key = event.EventID ?? index
  if key not in seen:
    seen.add(key)
    dispatch(event)
```

### Custom WebSocket Bridges

Projects may expose a WebSocket server to consume HTTP polling and republish:

```
HTTP Poller → Event Deduplicator → WebSocket Broadcaster
                                   ↓
                            Multiple Listeners
```

This enables sub-second latency to downstream consumers without saturating Live Client Data API.

## Evidence

- **Source**: live-client-data-spec.md → events.Events[], event-deduplication-and-history.md
- **Polling Interval**: 1 second (LoL_Api.js, LoL_MatchOrder.js)
- **Event IDs**: EventID field present in most events, fallback to array index

## Constraints

1. **No Native WebSocket**: Live Client Data API is HTTP-only
2. **Polling Latency**: 1-second intervals introduce ≥1s delay; real-time features limited
3. **Event Loss Risk**: If poller skips a cycle, events between cycles lost
4. **Duplicate Event Risk**: If poller repeats data, deduplication required

## Recommendations

1. **Implement event deduplication** (EventID-based, with fallback to position)
2. **Consider WebSocket bridge** for multi-consumer scenarios (OBS, Discord bot, etc.)
3. **Store event history** to replay for new consumers or recovery
4. **Monitor polling gaps** (e.g., > 3s without update) and alert on stalls

## Related Knowledge

- [live-client-data-constraints.md](live-client-data-constraints.md) – Event schema and EventID field
- [in-game-events.md](in-game-events.md) – Event types and payloads
- [patterns/polling-with-deduplication.md](../patterns/polling-with-deduplication.md) – Dedup strategy
"@
    }
    "live-client-data-constraints.md" = @{
        "title" = "Live Client Data Constraints"
        "content" = @"
# Live Client Data Constraints

## Summary
The Live Client Data API (Local Endpoint) exposes game state via HTTP but has strict limitations: single-game scope, no historical data, mode-specific field availability, and no authentication. Understanding these constraints prevents invalid assumptions about data completeness.

## Observation

### API Scope and Boundaries

The API provides **current game state only**:
- **Single Game**: One active match per game client
- **No History**: Previous games not accessible
- **Real-Time Snapshots**: Each poll returns current state; no event log
- **Local Only**: Requires localhost connection; accessible only from client machine or network bypass

### Mode-Specific Field Availability

Not all fields return in all game modes (CLASSIC, ARAM, PRACTICETOOL, SPECTATOR):

```
Field Availability:
  - activePlayer: Present in CLASSIC, ARAM, PRACTICETOOL; often absent in SPECTATOR
  - events.Events: Full in CLASSIC, partial or empty in SPECTATOR
  - position: Present in CLASSIC draft-based modes; may be missing in ARAM
  - spellbooks: Detailed only for activePlayer; simplified for others
```

### Response Wrapper Format

Proxy wraps all responses:

```
Success:
{
  "ok": true,
  "data": { ... }
}

Failure:
{
  "ok": false,
  "error": "Connection timeout"
}
```

No HTTP status code variation; `ok` field is the authoritative status indicator.

### Null and Missing Fields

Fields may be:
- **Absent**: Key not in JSON object
- **Null**: Key present, value is null
- **Empty Array**: events.Events = []
- **Zero**: gameTime = 0 (valid lobby state)

Defensive code must handle all variants.

## Evidence

- **Source**: live-client-data-api.md, live-client-data-spec.md
- **API Base**: https://127.0.0.1:2999/liveclientdata (self-signed HTTPS)
- **Polling Interval**: Typically 1 second minimum

## Constraints

1. **Game Mode Filtering**: Each feature must check gameMode against whitelist
2. **Null Safety**: Defensive checks for missing/null fields required
3. **No Backfill**: Can't recover missed events from previous polls
4. **Single Threat**: API access is not thread-safe across pollers
5. **SSL Certificate**: Self-signed; certificate validation must be disabled

## Recommendations

1. **Whitelist Game Modes** per feature; fail gracefully for unsupported modes
2. **Check field existence before access**; use optional chaining or typeof guards
3. **Validate `ok` field** before reading `data`
4. **Log unexpected null/missing** to track API format changes
5. **Cache fallback data** (e.g., previous gameMode) for transient API gaps

## Related Knowledge

- [gameflow.md](gameflow.md) – Mode-aware feature activation
- [team-identification.md](team-identification.md) – Handling missing activePlayer
- [patterns/event-driven-state-machine.md](../patterns/event-driven-state-machine.md) – Defensive state handling
"@
    }
    "champ-select-sequence.md" = @{
        "title" = "Champion Select Sequence"
        "content" = @"
# Champion Select Sequence

## Summary
Champion Select is the phase between queue acceptance and game start. The Live Client Data API does not directly expose ban/pick events, but detects the phase via absence of `events.GameStart` and presence of `championName` in `allPlayers[]`. Overlays use this to coordinate champion lock timing, role swap notifications, and pre-game metadata.

## Observation

### Phase Detection

```
In Champion Select:
  - events.Events array exists but lacks GameStart
  - allPlayers[] populated with assigned champions
  - championName filled in
  - position assigned (in CLASSIC mode)
  
Out of Champion Select:
  - GameStart event present
  → Proceed to Loaded/In-Game phase
```

### Champion Lock Detection

Champion name changes indicate a lock action. Tracking previous vs current:

```
Previous: player.championName = null
Current:  player.championName = "Aatrox"
Diff:     Champion locked
```

### Role Swap Mechanics

If position changes between champion select phase snapshots, role swap detected:

```
Poll 1: assignedPositions[player] = "TOP"
Poll 2: assignedPositions[player] = "MIDDLE"
→ Role swap occurred (must update cached positions)
```

## Evidence

- **Source**: gameflow-state-machine.md, live-client-data-spec.md
- **Detection**: hasGameEvent(events, "GameStart") === false && allPlayers.length > 0
- **Champion Data**: allPlayers[].championName

## Constraints

1. **No Pick/Ban Events**: Champion Select actions not exposed; only final assignments
2. **Late Arrival**: If overlay starts mid-champ-select, early locks missed
3. **Role Swap Timing**: Role swap detection relies on successive polls; swaps between gaps not detected
4. **Position Reassignment**: position field may update during select; not constant

## Recommendations

1. **Store snapshot of assignedPositions** at GameStart to detect mid-game role swaps
2. **Track championName changes** to detect champion locks for notifications
3. **Cache role assignments** to reference original intended role after swap
4. **Provide "Champ Select In Progress" indicator** when no GameStart but allPlayers present

## Related Knowledge

- [gameflow.md](gameflow.md) – Game phase detection
- [assigned-position.md](assigned-position.md) – Position role assignments
- [live-client-data-constraints.md](live-client-data-constraints.md) – Field availability by phase
"@
    }
    "in-game-events.md" = @{
        "title" = "In-Game Events"
        "content" = @"
# In-Game Events

## Summary
Live Client Data API provides structured events (GameStart, ChampionKill, DragonKill, TurretKilled, BaronKill, etc.) in the `events.Events` array. Each event has an `EventID` for deduplication and event-type-specific payloads (e.g., KillerName, DeadChampion, TurretKilled). Events form the basis for event-driven overlays and historical timeline reconstruction.

## Observation

### Event Structure

```
Event {
  EventID: number (unique within game),
  EventName: "GameStart" | "ChampionKill" | "DragonKill" | "TurretKilled" | ...,
  EventTime: number (seconds since GameStart)
}
```

### Common Event Types

**Combat Events**:
- **ChampionKill**: {KillerName, DeadChampion, KillerTeam, Assistants}
- **TurretKilled**: {KillerName, TurretKilled, KillerTeam} → parsed via regex

**Objective Events**:
- **DragonKill**: {KillerName, DragonType (Fire, Air, Water, Earth, etc.), KillerTeam}
- **BaronKill**: {KillerName, KillerTeam}
- **HeraldKill**: {KillerName, KillerTeam}

**Buff Events**:
- **baronBuff**: {KillerTeam, BuffDuration} → implies Baron kills grant buff until EventTime + BuffDuration

**Milestone Events**:
- **GameStart**: {EventTime: 0}
- **GameEnd**: {EventTime: match duration}

### Event Payload Variability

Different event types carry different fields. Missing fields indicate event-type mismatch or API omission:

```
ChampionKill always has KillerName and DeadChampion
TurretKilled may lack KillerTeam; must deduce from TurretKilled string parse
DragonKill always has DragonType
```

## Evidence

- **Source**: live-client-data-spec.md → events.Events[], event-deduplication-and-history.md
- **Event Types**: 15+ distinct types (see LoL_GoldChart.js → GOLD_CHART_EVENT_NAMES map)
- **EventID**: Present in most events; fallback to array index if missing

## Constraints

1. **Field Incompleteness**: Not all events carry all fields (design varies by type)
2. **Text Parsing Required**: Some data encoded in strings (e.g., TurretKilled regex)
3. **Timing Sensitivity**: EventTime relative to GameStart; ensure GameStart is first
4. **Event Loss on API Gap**: If poller stalls > poll cycle, in-between events lost

## Recommendations

1. **Use EventID as primary dedup key**; fall back to array index only if missing
2. **Validate event structure** before processing payload
3. **Store event history** separately (beyond ephemeral poll buffers)
4. **Handle missing fields gracefully** per event type (defensive null checks)
5. **Log unparseable events** for debugging format drift

## Related Knowledge

- [dragon-system.md](dragon-system.md) – Dragon/Baron objectives and buff tracking
- [websocket-events.md](websocket-events.md) – Event transmission and deduplication
- [live-client-data-constraints.md](live-client-data-constraints.md) – Event array schema
- [playbooks/deduplicate-events.md](../playbooks/deduplicate-events.md) – Dedup algorithm
"@
    }
    "spectator-mode-detection.md" = @{
        "title" = "Spectator Mode Detection"
        "content" = @"
# Spectator Mode Detection

## Summary
Spectator mode (observing a live game without controlling a champion) is detected via multiple signals: `gameMode === "SPECTATOR"`, absence of `activePlayer`, or inability to find activePlayer in allPlayers[]. Overlay features must gracefully degrade or disable when in spectator mode, as event data is limited and no personal stats available.

## Observation

### Primary Detection Signals

**Signal 1: Explicit Mode**
```
gameMode === "SPECTATOR" → Spectator mode confirmed
```

**Signal 2: Missing activePlayer**
```
!activePlayer → Likely spectator (but could be loading/error)
```

**Signal 3: Failed Player Match**
```
allPlayers array exists
activePlayer exists
But isSamePlayer(activePlayer, any allPlayers entry) === false
→ activePlayer not in team list (spectator signal)
```

**Signal 4: Invalid Team**
```
activePlayer.team ∉ {"ORDER", "CHAOS"}
→ Not assigned to valid team (spectator indicator)
```

### Decision Logic

```
function isSpectatorMode(data):
  if gameMode === "SPECTATOR"
    return true
  if !activePlayer
    return true
  if activePlayer.team ∉ {"ORDER", "CHAOS"}
    return true
  if !findActivePlayerInList(allPlayers, activePlayer)
    return true
  return false
```

**Rationale**: OR logic provides defense-in-depth; any signal sufficient for spectator classification.

### Feature Degradation

**Disabled in Spectator**:
- Personal cooldown tracking (no activePlayer detail)
- Ability level notifications (no activePlayer skills)
- Personal gold/CS display (no ownership)

**Enabled in Spectator**:
- Team stats (allPlayers team-wide aggregates)
- Event timeline (if events.Events available)
- Persistent spectator data (manual input backup)

## Evidence

- **Source**: state-management-patterns.md, aram-and-practicetool-specifics.md
- **Implementation**: LoL_Api.js → isSpectatorGameData(), getMyTeam()
- **API Spec**: live-client-data-spec.md → gameMode, activePlayer

## Constraints

1. **Multi-Signal Ambiguity**: API gaps may trigger false positives; best to require multiple signals
2. **Event Data Limited**: Spectator events often sparse or delayed
3. **No Real-Time Personal Data**: Can't display activePlayer stats reliably
4. **Persistent Data Only**: Spectator_data.json manual logs used as fallback

## Recommendations

1. **Store spectator mode state** at game phase transition to avoid re-detecting every poll
2. **Provide visual indicator** when in spectator mode (UI badge or theme change)
3. **Use persistent spectator_data.json** for event fill-in (dragon kills, baron, etc.)
4. **Cache team composition** (allPlayers list) even in spectator for consistent reference

## Related Knowledge

- [team-identification.md](team-identification.md) – Team deduction in spectator scenarios
- [gameflow.md](gameflow.md) – Game phase and mode detection
- [spectator-data-persistence.md](spectator-data-persistence.md) – Persistent metadata in spectator
- [playbooks/spectator-mode-toggle.md](../playbooks/spectator-mode-toggle.md) – Feature toggle implementation
"@
    }
    "dragon-system.md" = @{
        "title" = "Dragon System and Buffs"
        "content" = @"
# Dragon System and Buffs

## Summary
Dragons, Heralds, Barons, and other objectives grant buffs to the team that defeats them. The Live Client Data API reports objective kills via events (DragonKill, BaronKill, HeraldKill) with timing and team attribution. Buffs expire after a fixed duration, tracked via spectator_data.json (in spectator mode) or derived from event timestamps (in live mode).

## Observation

### Dragon Types and Buff Mechanics

Each dragon type grants a unique stacking buff:

```
Fire Dragon (Infernal): Attack Damage + Health
Air Dragon (Cloud): Movement Speed + Attack Speed
Water Dragon (Ocean): Health Regeneration + Omnivamp
Earth Dragon (Mountain): Armor + Magic Resist
Hextech Dragon: Grants Hextech mana bar

Elder Dragon: Amplifies all other dragon buffs (multiplicative scaling)
```

**Buff Duration**: Typically 90 seconds (depends on dragon type and Rift version).

### Soul Mechanic

Defeating 4 dragons grants the team a **Dragon Soul** (permanent buff):

```
soul_acquired_at = last_dragon_kill_time
dragons_defeated = 4
→ Dragon Soul active until end of game
```

### Herald and Baron

```
Herald (Rift Herald):
  - Grants massive burst damage cannon minion summon
  - Duration: ~3 minutes
  - Can be summoned during combat

Baron Nashor:
  - Grants "Baron Buff" (AD/AP + minion wave buff)
  - Duration: 3 minutes (industry standard)
  - Team-wide
  - Expires at: baronKillTime + 180
```

### Event-Driven Tracking

Live events include objective kills:

```
Event {
  EventID: X,
  EventName: "DragonKill",
  DragonType: "Fire",
  KillerTeam: "ORDER",
  EventTime: 1200
}
```

Buff expiry computed as:

```
bufferExpiryTime = EventTime + bufferDurationSeconds
```

## Evidence

- **Source**: live-client-data-spec.md → DragonKill, BaronKill events, in-game-events.md, spectator-data-persistence.md
- **Implementation**: LoL_GoldChart.js (event-based tracking), spectator_data.json (persistent storage)
- **Buff Duration**: 90s typical, 180s for Baron

## Constraints

1. **Event-Based Only**: No direct "current active buffs" field; derived from event history
2. **Soul Complexity**: 4-kill threshold + permanent scaling requires explicit counter
3. **Multiple Buffs**: Stacking behavior requires careful accumulation logic
4. **Spectator Data Fallback**: Events limited in spectator; manual spectator_data.json required

## Recommendations

1. **Track all objective kills** in event history with timestamps
2. **Compute active buffs** as: kills with EventTime > now - bufferDuration
3. **Store soul acquisition** state separately (once acquired, permanent)
4. **Cache buff expiry times** to avoid repeated computation
5. **Persist objective history** for overlay restore on reconnect

## Related Knowledge

- [in-game-events.md](in-game-events.md) – DragonKill, BaronKill event schemas
- [spectator-data-persistence.md](spectator-data-persistence.md) – Manual objective logging
- [playbooks/detect-game-switch.md](../playbooks/detect-game-switch.md) – Clearing buff state on new game
"@
    }
}

# Generate Knowledge files
foreach ($file in $knowledgeFiles.GetEnumerator()) {
    $path = Join-Path $baseDir "knowledge" $file.Key
    @"
$($file.Value.content)
"@ | Out-File -FilePath $path -Encoding UTF8 -Force
    Write-Host "✓ Created: knowledge/$($file.Key)"
}
