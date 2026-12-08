# Auto-Update Mechanism

## Summary

LoL Overlay includes automatic update detection and management for both the application executable and Data Dragon assets. Updates are triggered by version changes (patches), language switches, and scheduled checks. The mechanism gracefully handles failures and maintains backward compatibility.

---

## Update Types

### 1. Executable Updates

**What**: New version of LoLAPIGet.exe

**When**:
- Scheduled check every 24 hours (configurable)
- Manual check via settings UI
- After crashes (verify if patch needed)

**How**:
1. Check GitHub releases for latest version
2. Compare with current version
3. If newer: Notify user
4. User can download and replace manually

### 2. Data Dragon Asset Updates

**What**: Champion images, item icons, game data (JSON)

**When**:
- Automatically on game start (patch detection)
- When version in `.ddragon-version` differs from CDN version
- Language change detected

**How**:
1. Check `.ddragon-version` file
2. Query CDN for current version
3. If mismatch: Clear cache, re-fetch

### 3. Configuration Updates

**What**: New settings.ini options added in new version

**When**:
- Application startup
- After executable update

**How**:
1. Load existing settings.ini
2. Merge with defaults
3. Add missing keys without overwriting user settings

---

## Executable Update Flow

### Check for Updates

```python
import requests
from packaging import version

def check_for_updates():
    """Check GitHub API for newer release"""
    
    current_version = __version__  # e.g., "1.2.3"
    
    try:
        # Query GitHub API
        resp = requests.get(
            'https://api.github.com/repos/comaneci-lab/lol-overlay/releases/latest',
            timeout=5
        )
        
        if resp.status_code != 200:
            return None  # API unavailable
        
        release = resp.json()
        latest_version = release['tag_name'].lstrip('v')  # "v1.2.3" → "1.2.3"
        
        # Compare versions
        if version.parse(latest_version) > version.parse(current_version):
            return {
                'available': True,
                'version': latest_version,
                'url': release['html_url'],
                'download_url': release['assets'][0]['browser_download_url'],
                'release_notes': release['body']
            }
        else:
            return {'available': False}
    
    except Exception as e:
        print(f"Update check failed: {e}")
        return None  # Fail silently
```

### Update Check Scheduler

```python
import threading
import time
from datetime import datetime, timedelta

class UpdateChecker:
    def __init__(self, app, check_interval_seconds=86400):  # 24 hours
        self.app = app
        self.check_interval = check_interval_seconds
        self.last_check = None
        self.update_info = None
        self.start_checker()
    
    def start_checker(self):
        """Start background update checking thread"""
        thread = threading.Thread(target=self._check_loop, daemon=True)
        thread.start()
    
    def _check_loop(self):
        """Background loop to check for updates"""
        while True:
            try:
                self.update_info = check_for_updates()
                self.last_check = datetime.now()
                
                if self.update_info and self.update_info['available']:
                    print(f"Update available: {self.update_info['version']}")
                    # Could emit notification here
            
            except Exception as e:
                print(f"Update check error: {e}")
            
            # Wait for next check interval
            time.sleep(self.check_interval)
    
    def get_status(self):
        """Get current update status"""
        return {
            'last_check': self.last_check.isoformat() if self.last_check else None,
            'update_available': self.update_info and self.update_info.get('available', False),
            'update_info': self.update_info
        }

# Initialize in Flask app
update_checker = UpdateChecker(app, check_interval_seconds=86400)

@app.route('/api/update-status')
def update_status():
    return update_checker.get_status()
```

### Browser Notification

**JavaScript**:
```javascript
// Check for updates on page load
async function checkForUpdates() {
  try {
    const response = await fetch('http://127.0.0.1:8888/api/update-status')
    const data = await response.json()
    
    if (data.update_available) {
      showUpdateNotification(data.update_info)
    }
  } catch (error) {
    console.log('Could not check for updates:', error)
  }
}

function showUpdateNotification(updateInfo) {
  const banner = document.createElement('div')
  banner.className = 'update-banner'
  banner.innerHTML = `
    <strong>New Version Available!</strong>
    <p>Version ${updateInfo.version} is now available.</p>
    <a href="${updateInfo.url}" target="_blank">Download</a>
  `
  
  // Add to page
  document.body.insertBefore(banner, document.body.firstChild)
}

// Check on page load
document.addEventListener('DOMContentLoaded', checkForUpdates)
```

**Styling**:
```css
.update-banner {
  background: #4CAF50;
  color: white;
  padding: 12px;
  margin: 8px;
  border-radius: 4px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.update-banner a {
  color: white;
  text-decoration: underline;
  font-weight: bold;
  cursor: pointer;
}
```

### Manual Update Process

**Current**: Manual download and replace
1. User downloads LoL-Overlay-vX.X.X.zip
2. Extracts to same directory
3. Closes old LoLAPIGet.exe
4. Runs new LoLAPIGet.exe

**Future**: Auto-update capability
```python
def auto_update(download_url):
    """Download and install new executable"""
    import shutil
    import subprocess
    from pathlib import Path
    
    # Download new version
    new_exe = Path('LoLAPIGet_new.exe')
    with requests.get(download_url, stream=True) as r:
        with open(new_exe, 'wb') as f:
            f.write(r.content)
    
    # Backup current
    current_exe = Path('LoLAPIGet.exe')
    shutil.copy(current_exe, 'LoLAPIGet.exe.bak')
    
    # Replace
    shutil.move(new_exe, current_exe)
    
    # Restart
    subprocess.Popen([str(current_exe)])
    sys.exit(0)
```

---

## Data Dragon Asset Updates

### Version Detection

```python
def get_ddragon_version():
    """Get latest Data Dragon version from CDN"""
    try:
        resp = requests.get(
            'http://ddragon.leagueoflegends.com/api/versions.json',
            timeout=5
        )
        versions = resp.json()
        return versions[0]  # Latest first
    except Exception as e:
        print(f"Failed to fetch Data Dragon version: {e}")
        return None
```

### Version Tracking

**File**: `.ddragon-version`

```
14.1.1
```

**Check on startup**:

```python
def should_update_ddragon():
    """Check if Data Dragon cache needs updating"""
    
    # Get stored version
    version_file = Path('.ddragon-version')
    stored_version = None
    if version_file.exists():
        with open(version_file, 'r') as f:
            stored_version = f.read().strip()
    
    # Get current version from CDN
    current_version = get_ddragon_version()
    
    if current_version is None:
        # Network error: use cache as-is
        return False
    
    # Update needed if versions differ
    if stored_version != current_version:
        print(f"Data Dragon update: {stored_version} → {current_version}")
        return True
    
    return False
```

### Cache Invalidation

**On update triggered**:

```python
def invalidate_ddragon_cache():
    """Clear cached Data Dragon assets"""
    import shutil
    
    # Clear JSON cache
    json_cache = Path('cache/json')
    if json_cache.exists():
        shutil.rmtree(json_cache)
    
    # Clear image cache (optional)
    image_cache = Path('cache/images')
    if image_cache.exists():
        shutil.rmtree(image_cache)
    
    # Update version file
    current_version = get_ddragon_version()
    with open('.ddragon-version', 'w') as f:
        f.write(current_version)
    
    print(f"Cache invalidated, version: {current_version}")
```

### Asset Fetching on Update

```python
class DataDragonCache:
    def __init__(self):
        self.version = None
        self.language = "en_US"
        self.refresh_version()
    
    def refresh_version(self):
        """Update version and clear cache if needed"""
        should_update = should_update_ddragon()
        if should_update:
            invalidate_ddragon_cache()
        
        # Load version
        version_file = Path('.ddragon-version')
        if version_file.exists():
            with open(version_file, 'r') as f:
                self.version = f.read().strip()
    
    def get_champion_data(self, champion_name):
        """Get champion data, fetching if not cached"""
        
        # Ensure cache fresh
        self.refresh_version()
        
        # Check local cache
        cache_path = Path(f'cache/json/{self.language}/champion/{champion_name}.json')
        if cache_path.exists():
            with open(cache_path, 'r') as f:
                return json.load(f)
        
        # Fetch from CDN
        url = f'http://ddragon.leagueoflegends.com/cdn/{self.version}/data/{self.language}/champion/{champion_name}.json'
        data = requests.get(url).json()
        
        # Cache locally
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        with open(cache_path, 'w') as f:
            json.dump(data, f)
        
        return data
```

---

## Language-Aware Updates

### Language Change Trigger

```python
def set_language(new_language):
    """Switch language and invalidate old cache"""
    
    # Store old language
    old_language = config.get('settings', 'language', 'en_US')
    
    # Update config
    config.set('settings', 'language', new_language)
    
    # Clear old language cache
    if new_language != old_language:
        old_cache = Path(f'cache/json/{old_language}')
        if old_cache.exists():
            import shutil
            shutil.rmtree(old_cache)
        
        print(f"Language changed: {old_language} → {new_language}")
        print(f"Cleared cache for {old_language}")
```

### Cache Structure

```
cache/
├── json/
│   ├── en_US/
│   │   ├── champion.json
│   │   ├── item.json
│   │   └── champion/
│   │       ├── Ahri.json
│   │       └── ...
│   ├── ja_JP/
│   │   ├── champion.json
│   │   ├── item.json
│   │   └── champion/
│   │       ├── Ahri.json
│   │       └── ...
│   └── [other languages]/
└── images/
    ├── champion/
    │   ├── Ahri.png
    │   └── ...
    └── item/
        ├── 1001.png
        └── ...
```

---

## Configuration Migration

### Version Migration Handler

```python
def migrate_config_if_needed():
    """Handle configuration schema changes between versions"""
    
    current_version = __version__
    
    # Load version from last run
    version_file = Path('.last-version')
    last_version = None
    if version_file.exists():
        with open(version_file, 'r') as f:
            last_version = f.read().strip()
    
    # Compare versions
    from packaging import version as v
    if last_version is None or v.parse(current_version) > v.parse(last_version):
        
        # Migration needed
        print(f"Migrating config: {last_version} → {current_version}")
        
        if last_version is None or v.parse(last_version) < v.parse('1.1.0'):
            migrate_to_v1_1_0()
        
        if v.parse(last_version or '0.0.0') < v.parse('1.2.0'):
            migrate_to_v1_2_0()
        
        # Save new version
        with open(version_file, 'w') as f:
            f.write(current_version)
```

### Migration Examples

**v1.1.0**: Added `asset_quality` setting

```python
def migrate_to_v1_1_0():
    config = ConfigManager()
    # Add new setting if missing
    if not config.get('settings', 'asset_quality'):
        config.set('settings', 'asset_quality', 'medium')
```

**v1.2.0**: Renamed `update_interval` → `polling_interval`

```python
def migrate_to_v1_2_0():
    config = ConfigManager()
    # Rename setting
    old_value = config.get('settings', 'update_interval')
    if old_value:
        config.set('settings', 'polling_interval', old_value)
        # Keep old setting for compatibility
```

---

## Error Handling

### Network Failures

```python
def fetch_with_fallback(url, local_cache_path, timeout=5):
    """Fetch from URL with fallback to local cache"""
    
    try:
        response = requests.get(url, timeout=timeout)
        response.raise_for_status()
        return response.json()
    
    except requests.exceptions.Timeout:
        print(f"Timeout fetching {url}")
        # Fall back to cache
    
    except requests.exceptions.ConnectionError:
        print(f"Connection error fetching {url}")
        # Fall back to cache
    
    except Exception as e:
        print(f"Error fetching {url}: {e}")
        # Fall back to cache
    
    # Try to load from cache
    if Path(local_cache_path).exists():
        with open(local_cache_path, 'r') as f:
            print(f"Using cached data from {local_cache_path}")
            return json.load(f)
    
    # No cache available
    return None
```

### Partial Update Recovery

```python
def recover_from_failed_update():
    """Recover if cache update partially failed"""
    
    # Check if partially updated
    version_file = Path('.ddragon-version')
    cache_exists = Path('cache/json').exists() and any(Path('cache/json').iterdir())
    
    if not cache_exists and version_file.exists():
        # Cache deleted but version file exists: corrupted
        print("Detected corrupted cache, clearing version file")
        version_file.unlink()
        return True
    
    return False
```

---

## Update Status UI

**Settings page** (`http://127.0.0.1:8888/settings`):

```html
<fieldset>
  <legend>Updates</legend>
  
  <div id="update-status">
    <p>Checking for updates...</p>
  </div>
  
  <button onclick="checkUpdates()">Check Now</button>
  <button onclick="clearCache()">Clear Cache</button>
  
  <label>
    <input type="checkbox" id="auto-check-updates" checked>
    Auto-check for updates (daily)
  </label>
</fieldset>

<script>
async function checkUpdates() {
  const response = await fetch('http://127.0.0.1:8888/api/update-status')
  const data = await response.json()
  
  const statusDiv = document.getElementById('update-status')
  if (data.update_available) {
    statusDiv.innerHTML = `
      <p style="color: green;">
        <strong>Update available: v${data.update_info.version}</strong><br>
        <a href="${data.update_info.url}" target="_blank">Download</a>
      </p>
    `
  } else {
    statusDiv.innerHTML = '<p style="color: gray;">You are up to date.</p>'
  }
  
  statusDiv.innerHTML += `<p><small>Last checked: ${data.last_check}</small></p>`
}

function clearCache() {
  if (confirm('Clear all cached assets? They will be re-downloaded on next use.')) {
    fetch('http://127.0.0.1:8888/api/clear-cache', { method: 'POST' })
      .then(() => alert('Cache cleared'))
  }
}

// Check on page load
checkUpdates()
</script>
```

---

## Related Documentation

- **[build-and-release.md](build-and-release.md)** - Release process
- **[data-dragon-integration.md](data-dragon-integration.md)** - Asset management
- **[flask-proxy-design.md](flask-proxy-design.md)** - Backend implementation
- **[configuration-management.md](configuration-management.md)** - Configuration

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay auto-update mechanism
