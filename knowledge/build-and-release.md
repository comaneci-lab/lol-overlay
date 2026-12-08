# Build and Release Process

## Summary

LoL Overlay distribution consists of a standalone executable (`LoLAPIGet.exe`) bundled with HTML overlays, assets, and configuration. Build process uses PyInstaller to compile Python to Windows executable. Release workflow includes versioning, testing, packaging, and distribution.

---

## Build System

### Prerequisites

```bash
# Python 3.8+ required
python --version

# Install build dependencies
pip install -r requirements.txt
pip install pyinstaller

# Check all dependencies installed
python -c "import flask; import requests; print('OK')"
```

### Build Dependencies

**requirements.txt**:
```
Flask==2.3.0
requests==2.31.0
pyinstaller==6.1.0
```

### Build Directory Structure

```
LoL-Overlay/
├── build/                     # Temporary build artifacts
│   ├── LoLAPIGet/            # Extracted executable parts
│   └── ...
├── dist/                      # Final executable location
│   └── LoLAPIGet.exe
├── LoLAPIGet.spec            # PyInstaller configuration
├── LoLAPIGet.py              # Main Flask application
├── build.sh                   # Build script
└── requirements.txt           # Python dependencies
```

---

## Build Process

### PyInstaller Configuration

**LoLAPIGet.spec** (PyInstaller spec file):

```python
# -*- mode: python ; coding: utf-8 -*-
import sys
from pathlib import Path

block_cipher = None

a = Analysis(
    ['LoLAPIGet.py'],
    pathex=[],
    binaries=[],
    datas=[
        ('html', 'html'),           # Include HTML overlays
        ('css', 'css'),             # Include stylesheets
        ('js', 'js'),               # Include JavaScript
        ('assets', 'assets'),       # Include default assets
        ('data_dragon_assets.json', '.'),
        ('settings.ini', '.'),
    ],
    hiddenimports=['requests', 'flask'],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludedimports=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.zipfiles,
    a.datas,
    [],
    name='LoLAPIGet',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=True,  # Show console window
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
```

### Build Commands

**Manual build**:
```bash
# Clean previous build
rm -r build dist

# Build executable
pyinstaller LoLAPIGet.spec

# Output: dist/LoLAPIGet.exe
```

**Build script** (build.sh):
```bash
#!/bin/bash

echo "=== LoL Overlay Build ==="

# Check Python
python --version || { echo "Python not found"; exit 1; }

# Check dependencies
pip list | grep -q Flask || { echo "Flask not installed"; exit 1; }
pip list | grep -q pyinstaller || { echo "PyInstaller not installed"; exit 1; }

# Clean
rm -rf build dist LoLAPIGet.spec

# Build
echo "Building executable..."
pyinstaller --onefile \
  --distpath dist \
  --workpath build \
  --specpath . \
  --add-data "html:html" \
  --add-data "css:css" \
  --add-data "js:js" \
  --add-data "assets:assets" \
  --add-data "data_dragon_assets.json:." \
  --add-data "settings.ini:." \
  LoLAPIGet.py

# Verify
if [ -f "dist/LoLAPIGet.exe" ]; then
  echo "✅ Build successful: dist/LoLAPIGet.exe"
  ls -lh dist/LoLAPIGet.exe
else
  echo "❌ Build failed"
  exit 1
fi
```

**Run build**:
```bash
bash build.sh
# or
python build.sh
```

---

## Versioning

### Version Format: Semantic Versioning

```
MAJOR.MINOR.PATCH

Example: 1.2.3
  MAJOR: Breaking changes (1.0 → 2.0)
  MINOR: New features (1.0 → 1.1)
  PATCH: Bug fixes (1.0.0 → 1.0.1)
```

### Version File Location

**Version stored in multiple places**:

1. **LoLAPIGet.py** (source):
```python
__version__ = "1.2.3"
```

2. **VERSION** (plain text file):
```
1.2.3
```

3. **settings.ini** (reported version):
```ini
[settings]
app_version = 1.2.3
```

4. **GitHub Release** (tagged):
```
Tag: v1.2.3
```

### Version Checking

```python
def get_version():
    with open('VERSION', 'r') as f:
        return f.read().strip()

@app.route('/api/version')
def version():
    return {'version': get_version()}
```

**Check version in overlay**:
```javascript
fetch('http://127.0.0.1:8888/api/version')
  .then(r => r.json())
  .then(data => console.log('App version:', data.version))
```

---

## Release Process

### Pre-Release Checklist

```bash
# 1. Verify all tests pass
pytest tests/ -v

# 2. Update VERSION file
echo "1.2.3" > VERSION

# 3. Update CHANGELOG.md
# - List all features, fixes, known issues

# 4. Update LoLAPIGet.py
# - Change __version__ = "1.2.3"

# 5. Commit to git
git add VERSION LoLAPIGet.py CHANGELOG.md
git commit -m "Release v1.2.3"

# 6. Tag release
git tag -a v1.2.3 -m "Release version 1.2.3"

# 7. Push to GitHub
git push origin main
git push origin v1.2.3
```

### Build Release Package

```bash
# Clean build
rm -rf build dist

# Build executable
bash build.sh

# Verify executable
./dist/LoLAPIGet.exe --version
# Output: 1.2.3

# Create release folder
mkdir -p release/LoL-Overlay-v1.2.3
cp -r dist/LoLAPIGet.exe release/LoL-Overlay-v1.2.3/

# Optional: Include README, LICENSE
cp README.md LICENSE release/LoL-Overlay-v1.2.3/

# Create zip
cd release
7z a LoL-Overlay-v1.2.3.zip LoL-Overlay-v1.2.3/
```

### GitHub Release

1. **Go to Releases** (GitHub)
2. **Click "New Release"**
3. **Fill in**:
   - Tag: `v1.2.3`
   - Title: `Release v1.2.3`
   - Description:
     ```
     ## Features
     - Feature 1
     - Feature 2
     
     ## Bug Fixes
     - Fix 1
     - Fix 2
     
     ## Downloads
     - [LoL-Overlay-v1.2.3.zip](...)
     
     ## Installation
     1. Download and extract
     2. Run LoLAPIGet.exe
     3. Open overlays in browser
     ```
4. **Upload binary**: Drag `LoL-Overlay-v1.2.3.zip`
5. **Publish**

---

## Continuous Integration

### GitHub Actions Workflow

**.github/workflows/build.yml**:

```yaml
name: Build Executable

on:
  push:
    tags:
      - 'v*'
  pull_request:
    branches:
      - main

jobs:
  build:
    runs-on: windows-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Set up Python
      uses: actions/setup-python@v4
      with:
        python-version: '3.9'
    
    - name: Install dependencies
      run: |
        python -m pip install --upgrade pip
        pip install -r requirements.txt
        pip install pyinstaller
    
    - name: Run tests
      run: |
        pytest tests/ -v
    
    - name: Build executable
      run: |
        bash build.sh
    
    - name: Upload artifact
      uses: actions/upload-artifact@v3
      with:
        name: LoLAPIGet.exe
        path: dist/LoLAPIGet.exe
    
    - name: Create Release
      if: startsWith(github.ref, 'refs/tags/')
      uses: softprops/action-gh-release@v1
      with:
        files: dist/LoLAPIGet.exe
      env:
        GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

**Usage**:
```bash
# When you tag and push:
git tag v1.2.3
git push origin v1.2.3

# GitHub Actions automatically:
# 1. Builds executable
# 2. Runs tests
# 3. Creates GitHub Release
# 4. Uploads binary
```

---

## Distribution

### Download & Installation

**Users should**:
1. Go to Releases: https://github.com/comaneci-lab/lol-overlay/releases
2. Download latest `LoL-Overlay-vX.X.X.zip`
3. Extract to any folder
4. Run `LoLAPIGet.exe`
5. Open `http://127.0.0.1:8888/html/LoL_TopBar_Overlay.html` in browser

**No installation needed**:
- No Python required (bundled in .exe)
- No pip install
- No virtualenv
- Just double-click and run

### Auto-Update Mechanism

**Check for updates**:

```python
def check_for_updates():
    """Check GitHub releases for newer version"""
    current = __version__
    
    try:
        import requests
        resp = requests.get(
            'https://api.github.com/repos/comaneci-lab/lol-overlay/releases/latest',
            timeout=5
        )
        latest = resp.json()['tag_name'].lstrip('v')
        
        if version_tuple(latest) > version_tuple(current):
            return {'update_available': True, 'version': latest}
    except Exception as e:
        print(f"Update check failed: {e}")
    
    return {'update_available': False}

def version_tuple(v):
    return tuple(map(int, v.split('.')))
```

**Notify user**:
```javascript
fetch('http://127.0.0.1:8888/api/check-update')
  .then(r => r.json())
  .then(data => {
    if (data.update_available) {
      alert(`New version ${data.version} available!\n` +
            'Visit GitHub releases to download.')
    }
  })
```

---

## Testing Strategy

### Unit Tests

**tests/test_proxy.py**:

```python
import pytest
from LoLAPIGet import app, config

def test_version_endpoint():
    client = app.test_client()
    response = client.get('/api/version')
    assert response.status_code == 200
    assert 'version' in response.json

def test_allgamedata_endpoint():
    # This would need Riot Client running
    # Mock for CI/CD
    pass

def test_config_validation():
    config.set('settings', 'polling_interval', 1000)
    assert config.get('settings', 'polling_interval') == '1000'
    
    # Invalid value should not be set
    with pytest.raises(ValueError):
        config.set('settings', 'polling_interval', 'invalid')
```

**Run tests**:
```bash
pytest tests/ -v
pytest tests/ --cov=LoLAPIGet  # With coverage
```

### Integration Tests

```python
def test_full_polling_cycle():
    """Test complete poll cycle with caching"""
    client = app.test_client()
    
    # First request: should fetch and cache
    r1 = client.get('/ddragon/champion/Ahri.json')
    assert r1.status_code == 200
    
    # Second request: should return cached
    r2 = client.get('/ddragon/champion/Ahri.json')
    assert r2.status_code == 200
    assert r1.data == r2.data
```

### Manual Testing Checklist

Before release:

- [ ] Start LoLAPIGet.exe
- [ ] Proxy logs show "Listening on 127.0.0.1:8888"
- [ ] Open browser to `http://127.0.0.1:8888/`
- [ ] Load each overlay HTML
  - [ ] TopBar Overlay
  - [ ] Gold Chart
  - [ ] Objective Timer
- [ ] Start League game
- [ ] Verify overlays update in real-time
- [ ] Stop League game
- [ ] Verify overlays fade/hide
- [ ] Change language in settings
- [ ] Verify UI updates to new language
- [ ] Clear cache manually
- [ ] Verify assets re-download correctly
- [ ] Test on clean Windows install (if possible)

---

## Troubleshooting Build Issues

### "Module not found" error

**Symptom**: `ModuleNotFoundError: No module named 'flask'`

**Solution**:
```bash
# Install missing packages
pip install flask requests

# Rebuild
bash build.sh
```

### "PyInstaller not found"

**Symptom**: `command not found: pyinstaller`

**Solution**:
```bash
# Install PyInstaller
pip install pyinstaller

# Verify
pyinstaller --version
```

### Executable too large

**Symptom**: dist/LoLAPIGet.exe is 100+ MB

**Solution**:
```bash
# Remove unused modules
pyinstaller LoLAPIGet.spec --strip  # Smaller but slower

# Use UPX compression (optional)
# Note: Some antivirus software flags UPX
pyinstaller LoLAPIGet.spec --upx-dir=/path/to/upx
```

### "Access Denied" on Windows

**Symptom**: Cannot delete build/ folder on Windows

**Solution**:
```bash
# Windows sometimes locks files during build
# Close all instances of LoLAPIGet.exe
taskkill /IM LoLAPIGet.exe /F

# Retry build
bash build.sh
```

---

## Release Notes Template

**CHANGELOG.md**:

```markdown
# Changelog

## [1.2.3] - 2024-12-15

### Added
- New feature description
- Another feature

### Fixed
- Bug fix description
- Crash on application start

### Changed
- Changed behavior description
- Improved performance

### Known Issues
- Known issue #123
- Workaround: ...

## [1.2.2] - 2024-12-01

### Fixed
- Critical bug fix
```

---

## Cross-Platform Considerations

### Windows (Primary Target)

```
Tested on:
  - Windows 10 (1909+)
  - Windows 11

Distribution: .exe via GitHub Releases
```

### Linux Support

```bash
# Build on Linux (future)
# Requires:
# - Python 3.8+
# - PyInstaller
# - Python dev headers

# Build AppImage
pip install pyinstaller
pyinstaller LoLAPIGet.spec --onefile

# Output: dist/LoLAPIGet
```

### macOS Support

```bash
# Build on macOS (future)
# Requires:
# - Python 3.8+
# - brew install python

# Build .app bundle
pyinstaller LoLAPIGet.spec --onefile --windowed

# Output: dist/LoLAPIGet.app
```

---

## Related Documentation

- **[architecture-overview.md](architecture-overview.md)** - System design
- **[flask-proxy-design.md](flask-proxy-design.md)** - Backend implementation
- **[configuration-management.md](configuration-management.md)** - Configuration
- **[GitHub Actions Docs](https://docs.github.com/en/actions)** - CI/CD

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay build and release process
