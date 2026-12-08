# Cross-Platform Considerations

## Summary

LoL Overlay targets Windows as primary platform (95% user base) but architecture supports Linux and macOS deployment. Cross-platform differences appear in file paths, certificate handling, process management, and distribution. This document covers each platform's requirements and differences.

---

## Platform Target Matrix

| Platform | Status | Python | Browser | Riot Client | Support |
|----------|--------|--------|---------|-------------|---------|
| **Windows 10/11** | ✅ Primary | 3.8+ | Chrome/Edge | Official | Full |
| **Linux (Ubuntu)** | ⚠️ Secondary | 3.8+ | Chrome/Firefox | Unofficial | Partial |
| **macOS (Intel/M1)** | ⚠️ Secondary | 3.8+ | Chrome/Safari | No official | Limited |

---

## Windows (Primary Target)

### Distribution Format

**Standalone executable** via PyInstaller:
```
LoLAPIGet.exe  (bundled with Python runtime)
  ├── Flask server
  ├── HTML/CSS/JS overlays
  ├── Asset cache directories
  └── settings.ini
```

### Path Handling

**Configuration directory**:
```python
import os
from pathlib import Path

if os.name == 'nt':  # Windows
    config_dir = Path(os.getenv('APPDATA')) / 'LoL-Overlay'
else:
    # Linux/macOS
    config_dir = Path.home() / '.config' / 'LoL-Overlay'
```

**Cache directory**:
```python
# Windows
cache_dir = Path('cache')  # Next to .exe
# or
cache_dir = Path(os.getenv('LOCALAPPDATA')) / 'LoL-Overlay' / 'cache'

# Linux/macOS
cache_dir = Path.home() / '.cache' / 'lol-overlay'
```

### File Path Formats

```python
# Always use pathlib.Path for compatibility
path = Path('cache') / 'json' / 'en_US' / 'champion.json'

# Never hardcode backslashes
# BAD:  'cache\\json\\en_US'
# GOOD: Path('cache') / 'json' / 'en_US'

# File operations
with open(path, 'r', encoding='utf-8') as f:
    data = json.load(f)
```

### Process Management

**Start Riot Client connection**:
```python
import subprocess

# Windows: Use CreateProcess via subprocess
process = subprocess.Popen(
    ['cmd.exe', '/c', 'start', 'LeagueClient.exe'],
    creationflags=subprocess.CREATE_NEW_PROCESS_GROUP
)
```

**Find Riot Client process**:
```python
import psutil

def find_riot_client():
    for proc in psutil.process_iter(['name']):
        if 'RiotClientServices' in proc.name():
            return proc
    return None
```

---

## Linux Support

### Installation

**Prerequisites**:
```bash
sudo apt-get update
sudo apt-get install -y python3 python3-pip
pip install -r requirements.txt
```

**Build Linux executable**:
```bash
# Install PyInstaller
pip install pyinstaller

# Build for Linux
pyinstaller --onefile \
  --distpath dist \
  --add-data "html:html" \
  --add-data "css:css" \
  --add-data "js:js" \
  --add-data "assets:assets" \
  LoLAPIGet.py

# Output: dist/LoLAPIGet
chmod +x dist/LoLAPIGet
./dist/LoLAPIGet
```

**Or use AppImage**:
```bash
pip install appimage-builder

# Create AppImage.yml with metadata
appimage-builder --recipe AppImage.yml
```

### Path Handling Differences

**Configuration**:
```python
# Linux uses ~/.config/ standard
config_dir = Path.home() / '.config' / 'lol-overlay'

# Create if not exists
config_dir.mkdir(parents=True, exist_ok=True)

# Config file
config_file = config_dir / 'settings.ini'
```

**Cache**:
```python
# Linux uses ~/.cache/ standard
cache_dir = Path.home() / '.cache' / 'lol-overlay'
cache_dir.mkdir(parents=True, exist_ok=True)
```

### Socket Permissions

**Flask socket**:
```python
# Windows: 127.0.0.1:8888 (TCP)
# Linux: Can use Unix domain socket (optional)

# Unix socket (faster, more secure)
socket_path = Path('/tmp/lol-overlay.sock')

app.run(
    host=None,
    unix_socket=str(socket_path),
    port=None
)
```

### Desktop Integration

**Create .desktop file** (`~/.local/share/applications/lol-overlay.desktop`):
```ini
[Desktop Entry]
Type=Application
Name=LoL Overlay
Exec=/path/to/LoLAPIGet
Icon=lol-overlay
Categories=Utility;
Terminal=false
```

**Register application**:
```bash
mkdir -p ~/.local/share/applications
cp lol-overlay.desktop ~/.local/share/applications/
update-desktop-database ~/.local/share/applications
```

---

## macOS Support

### Installation

**Prerequisites**:
```bash
# Install Python 3
brew install python3

# Or use system Python
python3 --version

pip3 install -r requirements.txt
```

**Build macOS app**:
```bash
pip install pyinstaller

pyinstaller \
  --windowed \
  --onefile \
  --distpath dist \
  --add-data "html:html" \
  --add-data "css:css" \
  --add-data "js:js" \
  --add-data "assets:assets" \
  LoLAPIGet.py

# Creates dist/LoLAPIGet.app
```

### Code Signing (Required for Distribution)

```bash
# Generate certificate
# Or use existing Apple Developer certificate

# Sign application
codesign --sign - dist/LoLAPIGet.app

# Verify signature
codesign -v dist/LoLAPIGet.app
```

### Notarization (Required for Big Sur+)

```bash
# Request notarization from Apple
xcrun altool --notarize-app \
  -f dist/LoLAPIGet.dmg \
  -t osx \
  -u <apple-id> \
  -p <password>

# Staple notarization
xcrun stapler staple dist/LoLAPIGet.app
```

### Path Handling Differences

**Configuration**:
```python
# macOS uses ~/Library/Application Support/
config_dir = Path.home() / 'Library' / 'Application Support' / 'LoL-Overlay'
config_dir.mkdir(parents=True, exist_ok=True)
```

**Cache**:
```python
# macOS uses ~/Library/Caches/
cache_dir = Path.home() / 'Library' / 'Caches' / 'com.comaneci-lab.lol-overlay'
cache_dir.mkdir(parents=True, exist_ok=True)
```

### Logs**:
```python
# macOS uses ~/Library/Logs/
log_dir = Path.home() / 'Library' / 'Logs' / 'LoL-Overlay'
log_dir.mkdir(parents=True, exist_ok=True)
```

### Font Fallback

**macOS fonts**:
```css
/* System UI font on macOS */
:root {
  --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
```

---

## Cross-Platform Python Code

### Portable Configuration

```python
from pathlib import Path
import os
import sys

class PlatformPaths:
    @staticmethod
    def get_config_dir():
        """Get platform-specific config directory"""
        if sys.platform == 'win32':
            return Path(os.getenv('APPDATA')) / 'LoL-Overlay'
        elif sys.platform == 'darwin':  # macOS
            return Path.home() / 'Library' / 'Application Support' / 'LoL-Overlay'
        else:  # Linux
            return Path.home() / '.config' / 'lol-overlay'
    
    @staticmethod
    def get_cache_dir():
        """Get platform-specific cache directory"""
        if sys.platform == 'win32':
            return Path('cache')  # Local to executable
        elif sys.platform == 'darwin':  # macOS
            return Path.home() / 'Library' / 'Caches' / 'com.comaneci-lab.lol-overlay'
        else:  # Linux
            return Path.home() / '.cache' / 'lol-overlay'
    
    @staticmethod
    def get_log_dir():
        """Get platform-specific log directory"""
        if sys.platform == 'win32':
            return Path('logs')
        elif sys.platform == 'darwin':  # macOS
            return Path.home() / 'Library' / 'Logs' / 'LoL-Overlay'
        else:  # Linux
            return Path.home() / '.local' / 'share' / 'lol-overlay' / 'logs'

# Usage
config_dir = PlatformPaths.get_config_dir()
cache_dir = PlatformPaths.get_cache_dir()
log_dir = PlatformPaths.get_log_dir()

config_file = config_dir / 'settings.ini'
config_file.parent.mkdir(parents=True, exist_ok=True)
```

### Portable SSL/TLS

```python
import ssl
import sys

def create_ssl_context():
    """Create SSL context with platform-specific settings"""
    
    ssl_context = ssl.create_default_context()
    ssl_context.check_hostname = False
    ssl_context.verify = False
    
    # Windows: Require additional cert handling
    if sys.platform == 'win32':
        # Try to load system CA certificates
        try:
            ssl_context.load_default_certs()
        except Exception:
            pass
    
    return ssl_context
```

### Portable Process Management

```python
import subprocess
import sys
import os

def launch_browser(url):
    """Open URL in default browser (cross-platform)"""
    
    if sys.platform == 'win32':
        os.startfile(url)
    elif sys.platform == 'darwin':  # macOS
        subprocess.Popen(['open', url])
    else:  # Linux
        subprocess.Popen(['xdg-open', url])
```

---

## Testing Cross-Platform

### CI/CD Matrix

**.github/workflows/multi-platform.yml**:
```yaml
name: Build Multi-Platform

on: [push, pull_request]

jobs:
  build:
    runs-on: ${{ matrix.os }}
    strategy:
      matrix:
        os: [windows-latest, ubuntu-latest, macos-latest]
        python-version: ['3.8', '3.9', '3.10', '3.11']
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Set up Python
      uses: actions/setup-python@v4
      with:
        python-version: ${{ matrix.python-version }}
    
    - name: Install dependencies
      run: |
        python -m pip install --upgrade pip
        pip install -r requirements.txt
        pip install pyinstaller
    
    - name: Build executable
      run: |
        if [ "$RUNNER_OS" == "Windows" ]; then
          bash build.sh
        elif [ "$RUNNER_OS" == "macOS" ]; then
          bash build-macos.sh
        else
          bash build-linux.sh
        fi
      shell: bash
    
    - name: Upload artifact
      uses: actions/upload-artifact@v3
      with:
        name: ${{ runner.os }}-build
        path: dist/
```

### Manual Testing

**Windows**:
```bash
python LoLAPIGet.py
# Verify: http://127.0.0.1:8888
```

**Linux**:
```bash
python3 LoLAPIGet.py
# Verify: http://127.0.0.1:8888
```

**macOS**:
```bash
python3 LoLAPIGet.py
# Verify: http://127.0.0.1:8888
```

---

## Platform-Specific Limitations

### Windows
- ✅ Full support
- ✅ System tray integration possible
- ✅ Auto-update via installer

### Linux
- ⚠️ Riot Client not officially supported (use proxy only)
- ⚠️ No system integration (AppImage/snap needed)
- ⚠️ No auto-update (manual or package manager)

### macOS
- ⚠️ Riot Client not official  (require translation layer)
- ⚠️ Code signing required
- ⚠️ Notarization required (10.15+)
- ⚠️ Intel vs ARM (M1/M2) compatibility

---

## Future Platform Support

### Windows Portable

**Goal**: No installation, run from USB drive

```
LoL-Overlay-portable/
├── LoLAPIGet.exe
├── python38.dll
├── html/
├── css/
├── js/
├── settings.ini
└── cache/
```

### Linux Snap

**Goal**: One-command installation

```bash
snap install lol-overlay
lol-overlay
```

### macOS DMG Installer

**Goal**: Professional distribution

```
LoL-Overlay.dmg
├── LoLAPIGet.app
├── Applications/ → (symlink)
└── README.txt
```

---

## Related Documentation

- **[build-and-release.md](build-and-release.md)** - Build process
- **[configuration-management.md](configuration-management.md)** - Configuration
- **[flask-proxy-design.md](flask-proxy-design.md)** - Backend implementation

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay cross-platform support
