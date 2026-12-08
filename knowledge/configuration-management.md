# Configuration Management

## Summary

LoL Overlay uses `settings.ini` as the primary configuration file, managed through a web-based settings UI. Configuration is divided into user preferences (language, theme, overlay positions) and system settings (API ports, polling intervals). Changes are persisted immediately and require no restart for most settings.

---

## Configuration File Location

```
LoL-Overlay/
├── LoLAPIGet.exe              # Main executable
├── settings.ini               # Primary configuration (user-editable)
├── data_dragon_assets.json    # Asset list and versions
├── .ddragon-version           # Cached Data Dragon version
└── config/
    └── overlay-positions.json # Individual overlay positions/sizes
```

### Runtime Settings Storage

```
Windows: %APPDATA%/LoL-Overlay/settings.ini
Linux:   ~/.config/LoL-Overlay/settings.ini
macOS:   ~/Library/Application Support/LoL-Overlay/settings.ini
```

---

## settings.ini Structure

### Template

```ini
[settings]
# Language for UI and game data
language = ja_JP

# Proxy server listening port
proxy_port = 8888

# Riot Client API port (should not change)
api_port = 2999

# Update check interval (seconds)
update_check_interval = 86400

# Data Dragon update check
ddragon_check_interval = 3600

# Enable analytics (opt-in)
enable_analytics = false

# Log level: DEBUG, INFO, WARNING, ERROR
log_level = INFO

# Theme: dark, light, custom
theme = dark

# Asset quality: low (SD), medium (HD), high (4K)
asset_quality = medium

# Network timeout (milliseconds)
network_timeout = 300

# Cache location
cache_dir = ./cache

# Polling interval (milliseconds)
polling_interval = 1000

[language]
# Supported languages
# ja_JP: 日本語
# en_US: English
# ko_KR: 한국어
# zh_CN: 简体中文
# Default: ja_JP
supported_languages = ja_JP,en_US,ko_KR,zh_CN

[overlays]
# Enable/disable individual overlays
topbar_enabled = true
goldchart_enabled = true
timer_enabled = true
match_order_enabled = true

# Overlay auto-hide when game ends
auto_hide_on_game_end = true

# Overlay position memory
position_memory_enabled = true

[performance]
# Update frequency per overlay (ms)
# Reduce for lower-end systems
update_frequency = 1000

# Maximum cached items
max_cache_items = 1000

# Asset preloading
preload_assets = true

# DOM batch updates
batch_updates = true

[debugging]
# Enable console logging
debug_mode = false

# Log API responses
log_api_responses = false

# Display network latency
show_latency = false

# Profiling
enable_profiling = false
```

---

## Configuration Options

### Language Settings

```ini
[settings]
language = ja_JP
```

**Supported values**:
- `ja_JP` - 日本語
- `en_US` - English
- `ko_KR` - 한국어
- `zh_CN` - 简体中文
- `pt_BR` - Português
- `es_ES` - Español
- `fr_FR` - Français
- `de_DE` - Deutsch
- `ru_RU` - Русский

**Effect**:
- Reloads all overlay UI text
- Fetches Data Dragon assets in this language
- Invalidates JSON cache

### Network Settings

```ini
[settings]
proxy_port = 8888
api_port = 2999
network_timeout = 300
polling_interval = 1000
```

| Setting | Range | Default | Purpose |
|---------|-------|---------|---------|
| `proxy_port` | 1024-65535 | 8888 | Flask proxy listening port |
| `api_port` | 1024-65535 | 2999 | Riot Client API port (fixed) |
| `network_timeout` | 100-5000 ms | 300 ms | HTTP request timeout |
| `polling_interval` | 100-5000 ms | 1000 ms | Data refresh rate |

### Theme Settings

```ini
[settings]
theme = dark
asset_quality = medium
```

**Theme options**:
- `dark` - Dark theme (default)
- `light` - Light theme
- `custom` - User customizations from `LoLOverlay.custom.css`

**Asset quality**:
- `low` - 256x256 (SD) - for older systems
- `medium` - 512x512 (HD) - balanced
- `high` - 1024x1024 (4K) - high-res displays

### Cache Settings

```ini
[performance]
max_cache_items = 1000
preload_assets = true

[settings]
cache_dir = ./cache
ddragon_check_interval = 3600
```

**Cache behavior**:
1. JSON responses cached in `cache/json/<language>/`
2. Image assets cached in `cache/assets/`
3. Version file: `.ddragon-version`
4. Auto-invalidates on:
   - Language change
   - Patch version change
   - 24-hour period (default)

---

## Configuration Loading

### Initialization Sequence

```python
class ConfigManager:
    def __init__(self):
        self.config_file = self.find_config_file()
        self.settings = {}
        self.load()
    
    def find_config_file(self):
        # Check current directory first
        if os.path.exists("./settings.ini"):
            return "./settings.ini"
        
        # Check application directory
        app_dir = os.path.dirname(os.path.abspath(__file__))
        if os.path.exists(os.path.join(app_dir, "settings.ini")):
            return os.path.join(app_dir, "settings.ini")
        
        # Check user config directory
        config_dir = self.get_config_dir()
        if os.path.exists(os.path.join(config_dir, "settings.ini")):
            return os.path.join(config_dir, "settings.ini")
        
        # Create default
        return self.create_default_config()
    
    def get_config_dir(self):
        if os.name == 'nt':  # Windows
            return os.path.join(os.getenv('APPDATA'), 'LoL-Overlay')
        elif os.name == 'posix':
            if sys.platform == 'darwin':  # macOS
                return os.path.expanduser('~/Library/Application Support/LoL-Overlay')
            else:  # Linux
                return os.path.expanduser('~/.config/LoL-Overlay')
    
    def load(self):
        import configparser
        config = configparser.ConfigParser()
        config.read(self.config_file)
        
        # Convert to dict
        for section in config.sections():
            self.settings[section] = dict(config[section])
    
    def get(self, section, key, default=None):
        return self.settings.get(section, {}).get(key, default)
    
    def set(self, section, key, value):
        if section not in self.settings:
            self.settings[section] = {}
        self.settings[section][key] = value
        self.save()
    
    def save(self):
        import configparser
        config = configparser.ConfigParser()
        for section, options in self.settings.items():
            config[section] = options
        with open(self.config_file, 'w') as f:
            config.write(f)

# Usage
config = ConfigManager()
language = config.get('settings', 'language', 'ja_JP')
proxy_port = int(config.get('settings', 'proxy_port', 8888))
```

---

## Settings UI

### Web-Based Configuration

**Access**: `http://127.0.0.1:8888/settings`

### Settings Sections

#### 1. Language & Localization

```html
<fieldset>
  <legend>Language</legend>
  <select id="language">
    <option value="ja_JP">日本語</option>
    <option value="en_US">English</option>
    <option value="ko_KR">한국어</option>
    <option value="zh_CN">简体中文</option>
  </select>
  <p class="note">UI and game data will update after selection</p>
</fieldset>
```

**JavaScript**:
```javascript
document.getElementById("language").addEventListener("change", async (e) => {
  const newLanguage = e.target.value
  
  // Send to backend
  const response = await fetch("http://127.0.0.1:8888/api/config/language", {
    method: "POST",
    body: JSON.stringify({ language: newLanguage })
  })
  
  if (response.ok) {
    // Reload all overlays
    location.reload()
  }
})
```

#### 2. Network Settings

```html
<fieldset>
  <legend>Network</legend>
  <label>
    Proxy Port:
    <input type="number" id="proxy_port" min="1024" max="65535" value="8888">
  </label>
  <label>
    Network Timeout (ms):
    <input type="number" id="network_timeout" min="100" max="5000" value="300">
  </label>
  <label>
    Polling Interval (ms):
    <input type="number" id="polling_interval" min="100" max="5000" value="1000">
  </label>
  <button onclick="saveNetworkSettings()">Save & Restart Proxy</button>
</fieldset>
```

#### 3. Overlay Management

```html
<fieldset>
  <legend>Overlays</legend>
  <label>
    <input type="checkbox" id="topbar_enabled" checked>
    Top Bar Overlay
  </label>
  <label>
    <input type="checkbox" id="goldchart_enabled" checked>
    Gold Chart
  </label>
  <label>
    <input type="checkbox" id="timer_enabled" checked>
    Objective Timer
  </label>
  <button onclick="saveOverlaySettings()">Save</button>
</fieldset>
```

#### 4. Theme & Display

```html
<fieldset>
  <legend>Display</legend>
  <label>
    Theme:
    <select id="theme">
      <option value="dark">Dark</option>
      <option value="light">Light</option>
      <option value="custom">Custom</option>
    </select>
  </label>
  <label>
    Asset Quality:
    <select id="asset_quality">
      <option value="low">SD (256x256)</option>
      <option value="medium">HD (512x512)</option>
      <option value="high">4K (1024x1024)</option>
    </select>
  </label>
</fieldset>
```

---

## Programmatic Access

### Python

```python
from LoL_Config import ConfigManager

config = ConfigManager()

# Read
language = config.get('settings', 'language')

# Write
config.set('settings', 'language', 'en_US')

# Reload
config.load()
```

### JavaScript

```javascript
// Read from localStorage
const language = localStorage.getItem('language') || 'ja_JP'

// Write to localStorage
localStorage.setItem('language', 'en_US')

// API endpoint
const response = await fetch('http://127.0.0.1:8888/api/config')
const config = await response.json()
```

---

## Environment Variables

### Override Configuration

```bash
# Windows
set LOL_OVERLAY_LANGUAGE=en_US
set LOL_OVERLAY_PROXY_PORT=9999

# Linux/macOS
export LOL_OVERLAY_LANGUAGE=en_US
export LOL_OVERLAY_PROXY_PORT=9999

# Run application
python LoLAPIGet.py
```

### Available Variables

| Variable | Overrides | Type |
|----------|-----------|------|
| `LOL_OVERLAY_LANGUAGE` | `settings.language` | string |
| `LOL_OVERLAY_PROXY_PORT` | `settings.proxy_port` | int |
| `LOL_OVERLAY_API_PORT` | `settings.api_port` | int |
| `LOL_OVERLAY_CACHE_DIR` | `performance.cache_dir` | path |
| `LOL_OVERLAY_DEBUG` | `debugging.debug_mode` | bool |
| `LOL_OVERLAY_PROFILE` | `debugging.enable_profiling` | bool |

---

## Configuration Validation

### Schema

```json
{
  "settings": {
    "language": {
      "type": "string",
      "enum": ["ja_JP", "en_US", "ko_KR", "zh_CN"],
      "default": "ja_JP"
    },
    "proxy_port": {
      "type": "integer",
      "minimum": 1024,
      "maximum": 65535,
      "default": 8888
    },
    "network_timeout": {
      "type": "integer",
      "minimum": 100,
      "maximum": 5000,
      "default": 300
    },
    "polling_interval": {
      "type": "integer",
      "minimum": 100,
      "maximum": 5000,
      "default": 1000
    }
  }
}
```

### Validation Logic

```python
class ConfigValidator:
    SCHEMA = {
        'language': lambda x: x in ['ja_JP', 'en_US', 'ko_KR', 'zh_CN'],
        'proxy_port': lambda x: 1024 <= int(x) <= 65535,
        'network_timeout': lambda x: 100 <= int(x) <= 5000,
        'polling_interval': lambda x: 100 <= int(x) <= 5000,
        'asset_quality': lambda x: x in ['low', 'medium', 'high'],
    }
    
    @classmethod
    def validate(cls, key, value):
        if key not in cls.SCHEMA:
            raise ValueError(f"Unknown config key: {key}")
        
        if not cls.SCHEMA[key](value):
            raise ValueError(f"Invalid value for {key}: {value}")
        
        return True
    
    @classmethod
    def validate_all(cls, settings):
        for section, options in settings.items():
            for key, value in options.items():
                try:
                    cls.validate(key, value)
                except ValueError as e:
                    print(f"Warning: {e}")
                    # Reset to default or skip
```

---

## Migration & Defaults

### First Run (No settings.ini)

```python
def create_default_config():
    defaults = {
        'settings': {
            'language': 'ja_JP',
            'proxy_port': '8888',
            'api_port': '2999',
            'network_timeout': '300',
            'polling_interval': '1000',
            'theme': 'dark',
            'asset_quality': 'medium',
            'cache_dir': './cache',
        },
        'overlays': {
            'topbar_enabled': 'true',
            'goldchart_enabled': 'true',
            'timer_enabled': 'true',
            'auto_hide_on_game_end': 'true',
        },
        'performance': {
            'update_frequency': '1000',
            'max_cache_items': '1000',
            'preload_assets': 'true',
            'batch_updates': 'true',
        }
    }
    
    config = configparser.ConfigParser()
    for section, options in defaults.items():
        config[section] = options
    
    config_file = ConfigManager().find_config_file()
    with open(config_file, 'w') as f:
        config.write(f)
    
    return config_file
```

### Version Migration

```python
def migrate_config(old_version, new_version):
    """Handle schema changes between versions"""
    
    if old_version < "1.1.0":
        # Add new 'asset_quality' setting
        config = ConfigManager()
        config.set('settings', 'asset_quality', 'medium')
    
    if old_version < "1.2.0":
        # Rename 'update_interval' to 'polling_interval'
        config = ConfigManager()
        old_value = config.get('settings', 'update_interval')
        if old_value:
            config.set('settings', 'polling_interval', old_value)
            # Remove old setting
```

---

## Customization

### Custom CSS Override

**File**: `css/custom/LoLOverlay.custom.css`

```css
/* Override root variables */
:root {
  --color-order: #2196f3;
  --color-chaos: #ff5252;
  --font-size-base: 16px;
}

/* Custom rules */
.player-name {
  font-weight: bold;
  text-transform: uppercase;
}
```

### Custom JavaScript Extension

**File**: `js/custom/extensions.js`

```javascript
// Hook into polling
const originalPoll = poller.poll
poller.poll = async function() {
  await originalPoll.call(this)
  
  // Custom logic
  console.log('Poll completed:', this.state)
}

// Add custom keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.key === 'F1') {
    console.log('Help key pressed')
  }
})
```

---

## Troubleshooting

### "Settings Not Saving"

**Symptoms**: Changes revert after restart

**Solutions**:
1. ✅ Check file permissions (settings.ini writable)
2. ✅ Verify config file location (use `echo %APPDATA%`)
3. ✅ Check for syntax errors in settings.ini

```bash
# Windows: Verify file permissions
icacls settings.ini /grant %USERNAME%:F
```

### "Invalid Port Number"

**Symptoms**: Overlay cannot connect to proxy

**Solutions**:
1. ✅ Port range: 1024-65535
2. ✅ Avoid common ports: 80, 443, 3306, 5432
3. ✅ Check for port conflicts: `netstat -ano | findstr :8888`

### "Language Not Changing"

**Symptoms**: UI text still in old language

**Solutions**:
1. ✅ Clear browser cache (Ctrl+Shift+R)
2. ✅ Clear JSON cache: `rm -rf cache/json/`
3. ✅ Restart proxy and all overlays

---

## Related Documentation

- **[architecture-overview.md](architecture-overview.md)** - System architecture
- **[data-dragon-integration.md](data-dragon-integration.md)** - Asset management
- **[flask-proxy-design.md](flask-proxy-design.md)** - Backend implementation
- **[docs/カスタマイズガイド.md](../docs/カスタマイズガイド.md)** - User customization guide

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay configuration management
