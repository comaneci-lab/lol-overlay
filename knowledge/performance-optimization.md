# Performance Optimization

## Summary

LoL Overlay's performance depends on three factors: proxy response time (<100ms), browser rendering efficiency, and asset caching. This document covers optimization techniques for each layer, measuring performance, and troubleshooting slowdowns.

---

## Performance Targets

### Response Time Budget

| Layer | Budget | Critical |
|-------|--------|----------|
| Network request | 300ms | <500ms timeout |
| Proxy processing | 50ms | <100ms slow |
| Browser fetch | 100ms | <300ms timeout |
| DOM update | 50ms | <100ms causes jank |
| Total latency | 500ms | <1000ms unacceptable |

**Goal**: 95th percentile response time <200ms

### Frame Rate

| Metric | Target | Minimum |
|--------|--------|---------|
| Overlay FPS | 60 FPS | 30 FPS |
| Update smoothness | No jank | <100ms pauses |
| CPU usage | <5% | <15% |
| Memory usage | 100-200 MB | <500 MB |

---

## Proxy Optimization

### 1. Connection Pooling

**Problem**: Creating new connection each request = overhead

**Solution**: Reuse connections with session

```python
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

# Create session with connection pooling
session = requests.Session()

# Retry strategy
retry_strategy = Retry(
    total=3,
    backoff_factor=0.1,
    status_forcelist=[429, 500, 502, 503, 504],
    method_whitelist=["GET"]
)

adapter = HTTPAdapter(max_retries=retry_strategy, pool_connections=10)
session.mount("https://", adapter)

@app.before_request
def setup():
    g.session = session

def fetch_riot_api(endpoint):
    """Use pooled connection"""
    url = f"https://127.0.0.1:2999/liveclientdata/{endpoint}"
    response = g.session.get(url, verify=False, timeout=0.3)
    return response.json()
```

**Benefit**: 20-30% faster requests due to connection reuse

### 2. Response Caching Headers

**Problem**: Browser caches but doesn't know cache validity

**Solution**: Send proper HTTP headers

```python
@app.route('/ddragon/champion/<champion>')
def get_champion(champion):
    data = fetch_champion_data(champion)
    
    response = make_response(json.dumps(data))
    response.headers['Content-Type'] = 'application/json'
    response.headers['Cache-Control'] = 'public, max-age=3600'  # 1 hour
    response.headers['ETag'] = hashlib.md5(json.dumps(data).encode()).hexdigest()
    
    return response
```

**Benefit**: Browser uses cache without checking server

### 3. Compression

**Problem**: Large JSON responses (2-5 MB champion data)

**Solution**: Gzip compression

```python
from flask_compress import Compress

Compress(app)  # Automatically gzip responses >500 bytes

# Or manual compression
@app.route('/ddragon/champion.json')
def get_all_champions():
    data = fetch_all_champions()
    
    response = make_response(json.dumps(data))
    response.headers['Content-Type'] = 'application/json'
    response.headers['Content-Encoding'] = 'gzip'
    
    return response
```

**Benefit**: 80-90% reduction for JSON (5 MB → 500 KB)

### 4. Lazy Loading Assets

**Problem**: Load all assets on startup

**Solution**: Load only what's needed

```python
# Don't load all champions at once
# Load only champions in current game

def get_active_champions():
    """Get only champions in current game"""
    game_data = fetch_from_riot_api('allgamedata')
    
    active_champs = set()
    for player in game_data['players']:
        active_champs.add(player['championName'])
    
    return active_champs

def fetch_champion_data(champion_names):
    """Fetch only active champions"""
    data = {}
    for champ in champion_names:
        data[champ] = fetch_champion(champ)
    return data
```

**Benefit**: Initial load 5x faster (load 10 champs instead of 150+)

---

## Browser Rendering Optimization

### 1. Batch DOM Updates

**Problem**: Multiple DOM updates cause multiple reflows

```javascript
// BAD: 5 reflows (one per update)
element.innerHTML = '<li>Item 1</li>'
element.innerHTML += '<li>Item 2</li>'
element.innerHTML += '<li>Item 3</li>'
```

**Solution**: Batch updates

```javascript
// GOOD: 1 reflow (single update)
const html = [
  '<li>Item 1</li>',
  '<li>Item 2</li>',
  '<li>Item 3</li>'
].join('')
element.innerHTML = html

// Or use document fragment
const fragment = document.createDocumentFragment()
items.forEach(item => {
  const li = document.createElement('li')
  li.textContent = item
  fragment.appendChild(li)
})
element.appendChild(fragment)
```

**Benefit**: 3-5x faster rendering for large lists

### 2. requestAnimationFrame for Updates

**Problem**: Updates fire asynchronously, can conflict with browser paint

**Solution**: Use requestAnimationFrame

```javascript
// BAD: Timing unknown
function updateUI() {
  element.style.left = x + 'px'
  element.style.top = y + 'px'
}

// GOOD: Synced with browser repaint
function updateUI() {
  requestAnimationFrame(() => {
    element.style.left = x + 'px'
    element.style.top = y + 'px'
  })
}
```

**Benefit**: Smoother animations, reduced jank

### 3. CSS will-change

**Problem**: Element will change frequently, browser doesn't optimize

**Solution**: Hint to browser with will-change

```css
/* Elements that change frequently */
.player-stats {
  will-change: transform, opacity;
}

/* After changes complete */
.player-stats.static {
  will-change: auto;
}
```

**Benefit**: Browser creates separate layer for faster repaints

### 4. Avoid Reflow-Triggering Properties

**Problem**: Reading/writing certain properties forces reflow

```javascript
// BAD: Causes multiple reflows
element.style.width = getWidth()      // Forces layout
const h = element.offsetHeight        // Reads layout
element.style.height = h + 10 + 'px'  // Forces layout again
```

**Solution**: Batch reads and writes

```javascript
// GOOD: Read all, then write all
const width = getWidth()
const height = element.offsetHeight

element.style.width = width + 'px'
element.style.height = (height + 10) + 'px'
```

**Reflow-triggering properties**: `offsetHeight`, `offsetWidth`, `scrollTop`, `getComputedStyle()`

---

## Asset Loading Optimization

### 1. Sprite Sheets

**Problem**: 100+ image requests for small icons

**Solution**: Combine into sprite sheets

```
Before (100 requests):
  GET /assets/champion/Ahri.png
  GET /assets/champion/Akali.png
  ...
  Total: 2-5 MB

After (1 request):
  GET /assets/champions-sprite.png  (5 MB)
  CSS background-position offsets
  Total: 1 request
```

**CSS**:
```css
.champion-icon {
  background-image: url('/assets/champions-sprite.png');
  background-size: 7200px 1200px;  /* Sprite dimensions */
  width: 48px;
  height: 48px;
}

.champion-icon.ahri {
  background-position: 0 0;
}

.champion-icon.akali {
  background-position: -48px 0;
}
```

**Benefit**: 90% reduction in requests (100 → 5)

### 2. WebP Format

**Problem**: PNG/JPG large file sizes

**Solution**: Use WebP (30% smaller)

```html
<picture>
  <source srcset="/assets/champion/Ahri.webp" type="image/webp">
  <img src="/assets/champion/Ahri.png" alt="Ahri">
</picture>
```

**Benefit**: 30-40% smaller file sizes

### 3. Lazy Loading Images

**Problem**: Load all images immediately

**Solution**: Lazy load with Intersection Observer

```javascript
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const img = entry.target
      img.src = img.dataset.src
      img.classList.add('loaded')
      observer.unobserve(img)
    }
  })
})

document.querySelectorAll('img[data-src]').forEach(img => {
  observer.observe(img)
})
```

**Benefit**: Faster initial load (defer off-screen images)

---

## Caching Strategy

### 1. Version-Based Cache

**Problem**: Stale cache after patches

**Solution**: Version in cache key

```python
# Cache with version
cache_key = f"champion_{version}_{language}.json"

# If version changes: automatically invalidate
# (new filename = cache miss)
```

**Benefit**: Zero stale data issues

### 2. Local Storage for JSON

**Problem**: Re-fetch large JSON every game

**Solution**: Store in localStorage (5-10 MB available)

```javascript
const CACHE_KEY = `champions_${version}_${language}`

function getChamionData() {
  // Check localStorage
  const cached = localStorage.getItem(CACHE_KEY)
  if (cached) return JSON.parse(cached)
  
  // Fetch and cache
  const data = await fetch('/api/champions').then(r => r.json())
  localStorage.setItem(CACHE_KEY, JSON.stringify(data))
  return data
}
```

**Benefit**: Zero network requests for repeat games

### 3. IndexedDB for Large Assets

**Problem**: localStorage limited to 5-10 MB

**Solution**: IndexedDB for larger caches (50+ MB)

```javascript
const db = new Dexie('LoL-Overlay')
db.version(1).stores({
  assets: '++id, type, language, version'
})

// Store asset
await db.assets.put({
  type: 'champion',
  language: 'ja_JP',
  version: '14.1.1',
  data: championData
})

// Retrieve
const data = await db.assets.where({
  type: 'champion',
  language: 'ja_JP',
  version: '14.1.1'
}).first()
```

**Benefit**: Unlimited caching (50+ MB)

---

## Polling Optimization

### 1. Differential Updates

**Problem**: Send full state every poll

**Solution**: Send only deltas

```python
# Polling response
{
  "ok": true,
  "data": {
    "delta": true,
    "timestamp": 1234567890,
    "changes": {
      "players": [
        {
          "summonerId": 123,
          "gold": 2500,
          "level": 5
        }
      ]
    }
  }
}
```

**Benefit**: 50-70% smaller payloads

### 2. Polling Deduplication

**Problem**: Multiple browsers poll separately

**Solution**: Shared proxy cache (future)

```python
# Proxy caches last response
last_response = None
last_response_time = 0

def get_allgamedata():
    global last_response, last_response_time
    
    now = time.time()
    # Cache for 100ms (reduce Riot API load)
    if now - last_response_time < 0.1 and last_response:
        return last_response
    
    # Fetch fresh
    last_response = fetch_from_riot()
    last_response_time = now
    return last_response
```

**Benefit**: Reduced load on Riot API (10x fewer requests)

---

## Measurement & Profiling

### Browser DevTools Profiling

**Chrome/Edge**:
1. F12 → Performance tab
2. Click Record
3. Interact with overlay (wait 5 seconds)
4. Stop recording
5. Analyze:
   - Blue bars: Parsing/compile (should be <100ms)
   - Yellow: Rendering (should be <100ms)
   - Red: Garbage collection (should be infrequent)

**Goal**: 60 FPS (16.7ms per frame)

### Python Profiling

```python
import cProfile
import pstats

# Profile proxy
profiler = cProfile.Profile()
profiler.enable()

# ... run requests

profiler.disable()
stats = pstats.Stats(profiler)
stats.sort_stats('cumulative')
stats.print_stats(20)
```

**Output**: Shows slowest functions

### Network Tab Analysis

**Chrome DevTools > Network**:
1. Filter by `/api/` endpoint
2. Look for slow requests (>300ms)
3. Check response size
4. Verify caching (304 Not Modified is good)

**Goal**: 95% requests <200ms

---

## Troubleshooting Performance

### "Overlay Jittery/Stuttering"

**Diagnosis**:
1. ✅ Check browser DevTools Performance tab
2. ✅ Look for red bars (slow frames)
3. ✅ Check CPU usage (should be <5%)
4. ✅ Check if other apps using CPU

**Solutions**:
- Close other browser tabs
- Reduce polling frequency: `polling_interval = 2000`
- Disable GPU acceleration if causing issues

### "Proxy Responding Slowly"

**Diagnosis**:
```bash
# Check proxy logs (Flask output)
# Should show response times: 0.025s = 25ms (good)
# If >100ms: slow request

# Check which endpoint is slow
# GET /allgamedata - 0.5s (slow!)
```

**Solutions**:
1. ✅ Restart Riot Client (API sometimes sluggish)
2. ✅ Check system CPU/memory
3. ✅ Increase network timeout: `network_timeout = 500`
4. ✅ Check if Data Dragon CDN slow

### "Memory Grows Over Time"

**Diagnosis**:
```bash
# Browser DevTools > Memory tab
# Take heap snapshot every 5 minutes
# If memory grows: memory leak

# Python process memory
Get-Process -Name python | Select-Object WorkingSet
# If >500MB: leak in proxy
```

**Solutions**:
1. ✅ Clear cache: `rm -rf cache/json/`
2. ✅ Restart proxy
3. ✅ Check for DOM nodes not being garbage collected

---

## Performance Best Practices

### Do ✅

- Batch DOM updates
- Use requestAnimationFrame
- Cache aggressively with version keys
- Lazy load off-screen assets
- Use compression
- Monitor with DevTools

### Don't ❌

- Create new DOM elements in tight loop
- Read layout properties without batching
- Fetch same asset twice
- Keep old data in memory
- Poll more than 1 second interval
- Load all assets upfront

---

## Related Documentation

- **[flask-proxy-design.md](flask-proxy-design.md)** - Backend implementation
- **[ui-framework-patterns.md](ui-framework-patterns.md)** - Frontend patterns
- **[data-dragon-integration.md](data-dragon-integration.md)** - Asset management
- **[troubleshooting-guide.md](troubleshooting-guide.md)** - Troubleshooting

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay performance optimization
