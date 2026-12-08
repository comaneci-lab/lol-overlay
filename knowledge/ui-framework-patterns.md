# UI Framework Patterns (HTML/CSS/JavaScript)

## Summary

LoL Overlay's frontend is built with vanilla HTML/CSS/JavaScript (no frameworks). Each overlay is a standalone HTML file with:
- Real-time polling (1 second interval)
- Dynamic DOM updates
- CSS Grid/Flexbox layouts
- Event-driven state management
- Localization support

---

## Project Structure

### File Organization

```
html/                                  # Overlay HTML files
├── LoL_TopBar_Overlay.html            # Player stats, roles
├── LoL_GoldChart.html                 # Team gold over time
├── LoL_ObjectiveTimer.html            # Dragon/Baron timers
├── LoL_MatchOrder.html                # Game timer and phase
├── LoL_[Feature]_Overlay.html         # Other overlays
└── [Additional overlays...]

css/                                   # Stylesheets
├── common/
│   ├── base.css                       # Reset, variables, fonts
│   ├── grid.css                       # Grid system
│   └── animations.css                 # Keyframe animations
├── overlay/
│   ├── LoL_TopBar_Overlay.css         # TopBar styles
│   ├── LoL_GoldChart.css              # GoldChart styles
│   └── [Other overlay styles...]
└── custom/
    └── LoLOverlay.custom.css          # User customizations

js/                                    # JavaScript modules
├── LoL_Api.js                         # HTTP client
├── LoL_Config.js                      # Configuration
├── LoL_Language.js                    # Localization
├── LoL_[Feature].js                   # Feature logic
└── [Other modules...]
```

---

## HTML Structure

### Minimal Overlay Template

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>LoL Overlay</title>
  
  <!-- Base styles -->
  <link rel="stylesheet" href="../css/common/base.css">
  <link rel="stylesheet" href="../css/common/grid.css">
  
  <!-- Overlay-specific styles -->
  <link rel="stylesheet" href="../css/overlay/LoL_Feature_Overlay.css">
  
  <!-- Custom overrides (optional) -->
  <link rel="stylesheet" href="../css/custom/LoLOverlay.custom.css">
</head>
<body>
  <div class="overlay-container">
    <div class="feature-content">
      <!-- Content populated by JavaScript -->
    </div>
  </div>
  
  <!-- Scripts -->
  <script src="../js/LoL_Config.js"></script>
  <script src="../js/LoL_Api.js"></script>
  <script src="../js/LoL_Language.js"></script>
  <script src="../js/LoL_Feature.js"></script>
</body>
</html>
```

### Key Patterns

#### 1. Display Container

```html
<div id="overlay" class="game-unavailable">
  <!-- Content hidden when game unavailable -->
  <div class="player-stats">
    <!-- Dynamic content -->
  </div>
</div>
```

**CSS**:
```css
.game-unavailable {
  display: none;  /* Hidden until GameStart */
}

.game-available {
  display: grid;  /* Visible during game */
}
```

#### 2. Dynamic Lists

```html
<ul id="player-list" class="players">
  <!-- <li> tags inserted by JavaScript -->
  <li class="player" data-summoner-id="">
    <img class="champion-icon" src="">
    <span class="player-name"></span>
    <span class="player-role"></span>
  </li>
</ul>
```

**JavaScript**:
```javascript
function updatePlayerList(players) {
  const list = document.getElementById("player-list")
  list.innerHTML = ""  // Clear
  
  players.forEach(player => {
    const li = document.createElement("li")
    li.className = "player"
    li.dataset.summonerId = player.summonerId
    
    li.innerHTML = `
      <img class="champion-icon" src="assets/champion/${player.championName}.png">
      <span class="player-name">${player.summonerName}</span>
      <span class="player-role">${player.position}</span>
    `
    
    list.appendChild(li)
  })
}
```

#### 3. Conditional Rendering

```javascript
function render(gameData) {
  const container = document.getElementById("overlay")
  
  if (!gameData.gameStarted) {
    container.className = "game-unavailable"
    return
  }
  
  container.className = "game-available"
  
  if (gameData.isSpectatorMode) {
    document.body.classList.add("spectator")
  } else {
    document.body.classList.remove("spectator")
  }
}
```

---

## CSS Architecture

### Design System Variables

**common/base.css**:
```css
:root {
  /* Colors */
  --color-order: #0a66c2;      /* Blue team */
  --color-chaos: #d32f2f;      /* Red team */
  --color-bg: #0a0a0a;         /* Background */
  --color-text: #e0e0e0;       /* Text */
  
  /* Fonts */
  --font-family: "Segoe UI", sans-serif;
  --font-size-base: 14px;
  --font-size-large: 18px;
  
  /* Spacing */
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  
  /* Transitions */
  --transition-fast: 150ms ease-in-out;
  --transition-normal: 300ms ease-in-out;
}
```

### Responsive Layout

**common/grid.css**:
```css
.overlay-container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--color-bg);
}

@media (max-width: 1200px) {
  .overlay-container {
    grid-template-columns: 1fr;
  }
}
```

### Animation Framework

**common/animations.css**:
```css
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideIn {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}

.fade-in {
  animation: fadeIn var(--transition-normal);
}

.slide-in {
  animation: slideIn var(--transition-normal);
}
```

### Theme Support

**Dark theme** (default):
```css
body {
  background: #0a0a0a;
  color: #e0e0e0;
}

.player.order {
  background: rgba(10, 102, 194, 0.2);
}

.player.chaos {
  background: rgba(211, 47, 47, 0.2);
}
```

**Custom theme** (user editable):
```css
/* css/custom/LoLOverlay.custom.css */
:root {
  --color-order: #1a7ae0;    /* Brighter blue */
  --color-chaos: #ff3333;    /* Brighter red */
  --font-size-base: 16px;    /* Larger text */
}
```

---

## JavaScript Architecture

### Module Pattern

**LoL_Config.js**:
```javascript
const Config = {
  API_BASE: "http://127.0.0.1:8888",
  POLLING_INTERVAL: 1000,  // 1 second
  TIMEOUT: 300,
  
  get language() {
    return localStorage.getItem("language") || "ja_JP"
  },
  
  set language(lang) {
    localStorage.setItem("language", lang)
    this.invalidateCache()
  }
}
```

**LoL_Api.js**:
```javascript
const Api = {
  async fetch(endpoint) {
    try {
      const response = await fetch(
        `${Config.API_BASE}/${endpoint}`,
        { timeout: Config.TIMEOUT }
      )
      
      if (!response.ok) {
        return { ok: false, error: `HTTP ${response.status}` }
      }
      
      return await response.json()
    } catch (error) {
      return { ok: false, error: error.message }
    }
  },
  
  async getGameData() {
    return this.fetch("allgamedata")
  },
  
  async getPlayerList() {
    return this.fetch("playerlist")
  }
}
```

### Polling Loop

```javascript
class OverlayPoller {
  constructor() {
    this.state = {}
    this.previousState = {}
  }
  
  async poll() {
    // Fetch data
    const result = await Api.getGameData()
    
    if (!result.ok) {
      this.handleError(result.error)
      return
    }
    
    // Store previous state
    this.previousState = this.state
    
    // Update current state
    this.state = result.data
    
    // Detect state transitions
    this.detectTransitions()
    
    // Render UI
    this.render()
  }
  
  detectTransitions() {
    // Check if game started
    if (!this.previousState.gameStarted && this.state.gameStarted) {
      this.onGameStart()
    }
    
    // Check if game ended
    if (this.previousState.gameStarted && !this.state.gameStarted) {
      this.onGameEnd()
    }
  }
  
  onGameStart() {
    console.log("Game started!")
    document.getElementById("overlay").classList.add("game-active")
  }
  
  onGameEnd() {
    console.log("Game ended!")
    document.getElementById("overlay").classList.remove("game-active")
  }
  
  render() {
    // Update DOM
    this.updatePlayerList()
    this.updateTimers()
    this.updateCharts()
  }
  
  start() {
    setInterval(() => this.poll(), Config.POLLING_INTERVAL)
  }
}

// Initialize
const poller = new OverlayPoller()
poller.start()
```

### Event Handling

```javascript
// Listen for player clicks
document.addEventListener("click", (event) => {
  const playerElement = event.target.closest(".player")
  if (playerElement) {
    const summonerId = playerElement.dataset.summonerId
    this.onPlayerSelected(summonerId)
  }
})

// Listen for keyboard shortcuts
document.addEventListener("keydown", (event) => {
  if (event.key === "r") {
    this.forceRefresh()  // Ctrl+R or Cmd+R
  }
})
```

---

## Localization

### Language Files

**js/LoL_Language.js**:
```javascript
const Language = {
  translations: {
    ja_JP: {
      "player": "プレイヤー",
      "team": "チーム",
      "role": "ロール",
      "gold": "ゴールド"
    },
    en_US: {
      "player": "Player",
      "team": "Team",
      "role": "Role",
      "gold": "Gold"
    }
  },
  
  get current() {
    return Config.language
  },
  
  translate(key) {
    return this.translations[this.current]?.[key] || key
  },
  
  t(key) {
    return this.translate(key)  // Shorthand
  }
}
```

**Usage in HTML**:
```html
<span class="label" data-i18n="player"></span>
<span class="label" data-i18n="team"></span>
```

**Update on language change**:
```javascript
function updateLanguage(newLang) {
  Config.language = newLang
  
  // Update all i18n elements
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n
    el.textContent = Language.translate(key)
  })
  
  // Invalidate data cache (requires refetch)
  Api.invalidateCache()
  
  // Trigger new poll
  poller.poll()
}
```

---

## Performance Optimization

### DOM Update Strategy

```javascript
// BAD: Multiple reflows
element.style.left = "100px"
element.style.top = "50px"
element.style.width = "200px"

// GOOD: Batch updates
requestAnimationFrame(() => {
  element.style.left = "100px"
  element.style.top = "50px"
  element.style.width = "200px"
})
```

### Efficient List Updates

```javascript
// BAD: Recreate entire list every poll
listElement.innerHTML = players.map(p => `<li>${p.name}</li>`).join("")

// GOOD: Update only changed items
const existingItems = new Map(
  Array.from(listElement.querySelectorAll("li")).map(li => [
    li.dataset.id,
    li
  ])
)

players.forEach(player => {
  if (existingItems.has(player.id)) {
    // Update existing
    existingItems.get(player.id).textContent = player.name
  } else {
    // Create new
    const li = document.createElement("li")
    li.dataset.id = player.id
    li.textContent = player.name
    listElement.appendChild(li)
  }
})
```

### Image Loading

```javascript
// Use intersection observer to lazy-load images
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const img = entry.target
      img.src = img.dataset.src
      observer.unobserve(img)
    }
  })
})

document.querySelectorAll("img[data-src]").forEach(img => {
  observer.observe(img)
})
```

---

## Customization

### CSS Customization

**Add to `css/custom/LoLOverlay.custom.css`**:

```css
/* Modify champion icon size */
.champion-icon {
  width: 64px !important;    /* Default: 48px */
  height: 64px !important;
}

/* Change color theme */
:root {
  --color-order: #2196f3;
  --color-chaos: #ff5252;
}

/* Adjust text size */
.player-name {
  font-size: 16px !important;  /* Default: 14px */
}
```

### JavaScript Extension

**Add to overlay HTML before closing `</body>`**:

```html
<script>
// Override polling interval
Config.POLLING_INTERVAL = 500;  // Poll every 500ms instead of 1s

// Hook into state changes
const originalRender = poller.render
poller.render = function() {
  originalRender.call(this)
  
  // Custom logic after render
  console.log("Rendered at", new Date().toLocaleTimeString())
}
</script>
```

---

## Troubleshooting

### "Overlay Blank or Not Updating"

1. ✅ Check browser console (F12) for JavaScript errors
2. ✅ Verify API endpoint returns `{"ok": true}`
3. ✅ Check DOM elements exist in HTML
4. ✅ Verify CSS classes match JavaScript selectors

### "Data Outdated"

1. ✅ Check polling interval (should be 1 second)
2. ✅ Verify API is responding (network tab)
3. ✅ Check for JavaScript errors blocking poll

### "Styling Incorrect"

1. ✅ Clear CSS cache (Ctrl+Shift+R in browser)
2. ✅ Check CSS specificity (`.custom.css` should override)
3. ✅ Verify media queries for responsive behavior

---

## Related Documentation

- **[architecture-overview.md](architecture-overview.md)** - System design
- **[configuration-management.md](configuration-management.md)** - Settings
- **[lol-knowledge-base/patterns/event-driven-state-machine.md](../knowledge-base/patterns/event-driven-state-machine.md)** - State management
- **[docs/カスタマイズガイド.md](../docs/カスタマイズガイド.md)** - User customization

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay UI framework patterns
