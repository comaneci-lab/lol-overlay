# Flask Proxy Design (LoLProxy.py)

## Summary

LoL Overlay's backend proxy (`LoLProxy.py`) bridges the gap between Riot Client's Live Client Data API (127.0.0.1:2999) and browser-based overlays. It handles SSL/TLS connections, caches responses, normalizes data format, and manages language-specific asset localization.

---

## Purpose & Responsibilities

### Why a Proxy?

**Direct Browser API Connection**: Not possible
- Riot Client API requires HTTPS with self-signed certificate
- Browsers block self-signed certificates by default
- Cross-origin requests blocked due to CORS

**Solution**: Local proxy acts as trusted intermediary

### Core Responsibilities

1. **API Connection**: Establish and maintain HTTPS to 127.0.0.1:2999
2. **Certificate Handling**: Trust self-signed certificate
3. **Data Transformation**: Wrap responses in `{ok, data}` envelope
4. **Caching**: Store responses with version/language invalidation
5. **Language Localization**: Fetch Data Dragon in configured language
6. **Error Handling**: Graceful fallback and retry logic

---

## Architecture

### Endpoints Provided

```
GET  http://127.0.0.1:8888/allgamedata          → /liveclientdata/allgamedata
GET  http://127.0.0.1:8888/playerlist           → /liveclientdata/playerlist
GET  http://127.0.0.1:8888/activeplayer         → /liveclientdata/activeplayer
GET  http://127.0.0.1:8888/eventdata            → /liveclientdata/eventdata
GET  http://127.0.0.1:8888/gamestats            → /liveclientdata/gamestats
GET  http://127.0.0.1:8888/champion/<champion>  → /ddragon/champion/<champion>.json
GET  http://127.0.0.1:8888/item                 → /ddragon/item.json
GET  http://127.0.0.1:8888/summoner             → /ddragon/summoner.json
GET  http://127.0.0.1:8888/rune                 → /ddragon/rune.json
```

### Response Format

**All endpoints return**:
```json
{
  "ok": true,
  "data": { ... }
}
```

**On error**:
```json
{
  "ok": false,
  "error": "Connection timeout"
}
```

---

## Implementation Details

### SSL/TLS Certificate Handling

```python
import ssl
import requests

# Trust self-signed certificate
ssl_context = ssl.create_default_context()
ssl_context.check_hostname = False
ssl_context.verify = False

# Suppress SSL warnings
requests.packages.urllib3.disable_warnings(
    requests.packages.urllib3.exceptions.InsecureRequestWarning
)

def fetch_from_lcu(endpoint):
    url = f"https://127.0.0.1:2999/liveclientdata/{endpoint}"
    response = requests.get(url, verify=False, timeout=0.3)
    return response.json()
```

### Polling & Caching

```python
class PolingCache:
    def __init__(self):
        self.cache = {}
        self.cache_version = None
        self.language = "ja_JP"
    
    def get(self, endpoint):
        # Check if cache is valid
        current_version = self.get_ddragon_version()
        if current_version != self.cache_version:
            self.cache.clear()
            self.cache_version = current_version
        
        # Check cache
        cache_key = f"{endpoint}_{self.language}"
        if cache_key in self.cache:
            return self.cache[cache_key]
        
        # Fetch and cache
        data = fetch_from_lcu(endpoint)
        self.cache[cache_key] = data
        return data
```

### Language Localization

```python
# settings.ini
[settings]
language = ja_JP

# LoLProxy.py
def get_ddragon_data(data_type):
    language = config.get("settings", "language")
    
    # Check cache
    cache_path = f"json/{language}/{data_type}.json"
    if os.path.exists(cache_path):
        with open(cache_path) as f:
            return json.load(f)
    
    # Fetch from CDN
    url = f"http://ddragon.leagueoflegends.com/cdn/data/{language}/{data_type}.json"
    data = requests.get(url).json()
    
    # Cache locally
    os.makedirs(f"json/{language}", exist_ok=True)
    with open(cache_path, 'w') as f:
        json.dump(data, f)
    
    return data
```

### Error Handling & Retry

```python
def fetch_with_retry(endpoint, max_retries=3, timeout=0.3):
    for attempt in range(max_retries):
        try:
            response = requests.get(
                f"https://127.0.0.1:2999/liveclientdata/{endpoint}",
                verify=False,
                timeout=timeout
            )
            if response.status_code == 200:
                return {"ok": True, "data": response.json()}
        except requests.exceptions.Timeout:
            if attempt == max_retries - 1:
                return {"ok": False, "error": "Connection timeout"}
            time.sleep(0.1 * (2 ** attempt))  # Exponential backoff
        except requests.exceptions.ConnectionError:
            return {"ok": False, "error": "Connection refused"}
        except Exception as e:
            return {"ok": False, "error": str(e)}
```

---

## Connection Lifecycle

### Startup

```
1. LoLAPIGet.exe starts
2. Flask proxy initializes
3. Listen on 127.0.0.1:8888
4. Wait for browser connections
5. Attempt initial connection to Riot Client
   - If Riot Client not running: State = "disconnected"
   - If Riot Client running: State = "connected"
6. Begin polling (every 1 second)
```

### During Game

```
Connected state:
  Every 1 second:
    1. Fetch /allgamedata from Riot Client
    2. Check cache validity (version/language)
    3. If changed: Invalidate cache
    4. Return wrapped response to browser
    5. Browser processes and updates UI

Error during fetch:
    1. Log error
    2. Retry with exponential backoff
    3. After 3 retries: Return error response
    4. Browser handles gracefully
```

### Game End

```
When game ends:
  1. Riot Client stops sending API data
  2. Proxy detects connection loss
  3. Transition to "disconnected" state
  4. Browser detects {"ok": false}
  5. UI fades out or shows "game ended"
```

### Reconnection

```
After Riot Client restart:
  1. Proxy detects new connection
  2. Clear all cached state
  3. Transition to "connected"
  4. Begin fresh polling cycle
  5. Browser detects gameStarted = false
  6. UI resets to initial state
```

---

## Configuration

### settings.ini

```ini
[settings]
# Language for Data Dragon assets
language = ja_JP

# Proxy listening port
proxy_port = 8888

# Riot Client API port (usually fixed at 2999)
api_port = 2999

# Polling interval in seconds
update_interval = 1.0

# HTTP request timeout
timeout = 0.3
```

### data_dragon_assets.json

```json
{
  "version": "14.1.1",
  "source": "http://ddragon.leagueoflegends.com",
  "assets": [
    {
      "type": "champion",
      "language": "all",
      "url": "/cdn/{version}/img/champion/",
      "destination": "assets/champion/"
    },
    {
      "type": "item",
      "language": "all",
      "url": "/cdn/{version}/img/item/",
      "destination": "assets/item/"
    }
  ]
}
```

---

## Troubleshooting

### "Cannot Connect to Riot Client"

**Symptoms**: `{"ok": false, "error": "Connection refused"}`

**Diagnosis**:
1. Riot Client not running
2. Port 2999 blocked by firewall
3. SSL certificate issue

**Solutions**:
```python
# 1. Check if port is open
netstat -ano | findstr :2999

# 2. Verify SSL connection manually
python -c "
import requests
requests.get('https://127.0.0.1:2999/liveclientdata/allgamedata', verify=False)
"

# 3. Restart Riot Client and proxy
```

### "Cache Not Clearing"

**Symptoms**: Old champion data displayed after patch

**Diagnosis**:
1. `.ddragon-version` not updated
2. Cache invalidation not triggered
3. Browser cache not cleared

**Solutions**:
```python
# Force clear cache
import shutil
shutil.rmtree("json/")

# Manually update version
with open(".ddragon-version", "w") as f:
    f.write("14.1.1")  # Patch version
```

### "Timeout on Every Request"

**Symptoms**: Constant `{"ok": false, "error": "Connection timeout"}`

**Diagnosis**:
1. Riot Client API slow to respond
2. Network latency high
3. Timeout value too low (0.3s)

**Solutions**:
```ini
[settings]
timeout = 0.5    # Increase from default 0.3s
```

---

## Performance Considerations

### Polling Interval

```
1 second interval:
  - 60 requests per minute per overlay
  - Minimal latency for UI updates
  - Reasonable server load
  - Acceptable bandwidth usage
```

### Cache Benefits

```
Without caching:
  2.5 MB champion.json × 60 requests = 150 MB/min

With caching:
  First request: 2.5 MB
  Next 59 requests: <1 KB (cache hit)
  Total: 2.5 MB/min (99.3% reduction)
```

### Memory Usage

```
Typical footprint:
  - Flask process: 50-100 MB
  - JSON cache: 10-50 MB (all languages)
  - In-memory response: <5 MB
  - Total: 60-150 MB
```

---

## Related Documentation

- **[architecture-overview.md](architecture-overview.md)** - System design
- **[data-dragon-integration.md](data-dragon-integration.md)** - Asset management
- **[configuration-management.md](configuration-management.md)** - Settings
- **[lol-knowledge-base/knowledge/live-client-data-constraints.md](../knowledge-base/knowledge/live-client-data-constraints.md)** - API constraints
- **[lol-knowledge-base/patterns/polling-with-deduplication.md](../knowledge-base/patterns/polling-with-deduplication.md)** - Polling strategy

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay Flask proxy implementation
