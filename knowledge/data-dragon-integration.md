# Data Dragon Integration in LoL Overlay

## Summary

LoL Overlay uses Riot's Data Dragon to fetch localized game assets (champion portraits, item icons, spell descriptions, rune definitions). The system implements intelligent caching, language-specific management, and automatic version detection to optimize performance while keeping assets current.

---

## Context

### Why Data Dragon?

- **Authoritative Source**: Official Riot data for all champions, items, spells, runes
- **Localized Content**: Available in 25+ languages
- **Versioned**: Each patch has a specific Data Dragon version
- **Free & Reliable**: Public CDN, no authentication required

### Challenge

Fetching full Data Dragon JSON on every lookup is expensive:
- 1-2 second latency per request
- Unnecessary bandwidth for static data
- Blocks UI rendering while loading

**Solution**: Aggressive caching with intelligent invalidation

---

## Caching Strategy

### Version-Based Invalidation

```
.ddragon-version file → "14.1.1" (current patch)
                ↓
Local cache tag       → "14.0.1" (cached version)
                ↓
Version mismatch? → Clear all caches, fetch fresh data
```

**Implementation**:
```python
# LoLProxy.py
def get_ddragon_version():
    with open('.ddragon-version') as f:
        return f.read().strip()

def should_invalidate_cache(cached_version):
    current = get_ddragon_version()
    return current != cached_version
```

### Language-Specific Caching

```
Data Dragon supports:
  ja_JP, en_US, en_GB, ko_KR, zh_CN, zh_TW, ...

LoL Overlay caches separately per language:
  json/ja_JP/champion.json
  json/en_US/champion.json
  json/ko_KR/champion.json
  ... (independent cache keys)

User changes language:
  settings.ini: language = en_US
  ↓
  Clear ja_JP cache (keep other languages)
  ↓
  Next request fetches en_US from CDN
```

### Cache Location & Structure

```
lol-overlay/
├── json/
│   ├── ja_JP/
│   │   ├── champion.json
│   │   ├── item.json
│   │   ├── summoner.json
│   │   └── rune.json
│   ├── en_US/
│   │   └── [same structure]
│   └── ko_KR/
│       └── [same structure]
│
├── assets/
│   ├── champion/
│   │   ├── Aatrox.png
│   │   ├── Ahri.png
│   │   └── ...
│   ├── item/
│   │   ├── 1001.png (Boots)
│   │   └── ...
│   └── spell/
│       └── ...
│
└── .ddragon-version
    └── "14.1.1"
```

---

## Asset Management

### Image Fallback Chain

When displaying champion portrait:

```
1. Try: assets/champion/<championId>_0.png (default skin)
2. Fail ↓
3. Try: assets/champion/<championId>.png (generic)
4. Fail ↓
5. Try: Use rawSkinName → game_character_displayname_
6. Fail ↓
7. Use: Default placeholder image
```

**Code Example**:
```javascript
function getChampionImage(championName, skinName) {
  const possibilities = [
    `assets/champion/${championName}_0.png`,
    `assets/champion/${championName}.png`,
    `assets/champion/default.png`
  ]
  
  for (const path of possibilities) {
    if (checkImageExists(path)) return path
  }
  
  // Fallback
  return `assets/champion/unknown.png`
}
```

### Data Dragon Asset Configuration

**File**: `config/data_dragon_assets.json`

```json
{
  "version": "14.1.1",
  "source": "http://ddragon.leagueoflegends.com",
  "assets": [
    {
      "type": "champion",
      "language": "all",
      "url": "/cdn/{version}/img/champion/",
      "destination": "assets/champion/",
      "pattern": "*.png"
    },
    {
      "type": "item",
      "language": "all",
      "url": "/cdn/{version}/img/item/",
      "destination": "assets/item/",
      "pattern": "*.png"
    },
    {
      "type": "spell",
      "language": "all",
      "url": "/cdn/{version}/img/spell/",
      "destination": "assets/spell/",
      "pattern": "*.png"
    }
  ]
}
```

---

## JSON Data Structure

### Champion Data

```json
{
  "type": "champion",
  "format": "full",
  "version": "14.1.1",
  "data": {
    "Aatrox": {
      "id": "Aatrox",
      "key": "266",
      "name": "Aatrox",
      "title": "Darkin Blade",
      "blurb": "...",
      "info": {
        "attack": 8,
        "defense": 4,
        "magic": 3,
        "difficulty": 4
      },
      "image": {
        "full": "Aatrox.png",
        "sprite": "champion0.png",
        "group": "champion",
        "x": 0,
        "y": 0,
        "w": 48,
        "h": 48
      },
      "tags": ["Fighter", "Tank"],
      "partype": "Blood Well",
      "stats": {
        "hp": 580,
        "hpperlevel": 90,
        "mp": 0,
        "mpperlevel": 0,
        "movespeed": 345,
        ...
      }
    },
    ...
  }
}
```

### Item Data

```json
{
  "type": "item",
  "version": "14.1.1",
  "data": {
    "1001": {
      "name": "Boots",
      "description": "+25 Move Speed",
      "colloq": "boots",
      "plaintext": "...",
      "into": ["2422", "2423", ...],
      "image": {
        "full": "1001.png",
        ...
      },
      "gold": {
        "base": 300,
        "total": 300,
        "sell": 210
      },
      "tags": ["Boots"],
      "effect": {...},
      "depth": 1,
      "from": []
    },
    ...
  }
}
```

---

## Localization

### Language Code Mapping

| Code | Language | Supported |
|------|----------|-----------|
| `ja_JP` | 日本語 | ✅ |
| `en_US` | English (US) | ✅ |
| `ko_KR` | 한국어 | ✅ |
| `zh_CN` | 中文 (简体) | ✅ |
| `zh_TW` | 中文 (繁體) | ✅ |
| `fr_FR` | Français | ✅ |
| `de_DE` | Deutsch | ✅ |
| `es_ES` | Español | ✅ |

### Language-Specific Content

**Example**: Champion description varies by language

```javascript
// English
"Aatrox is a Darkin who seeks to end all existence."

// Japanese
"アートロックスは、すべての存在を終わらせることを望むダーキンである。"

// Korean
"아트록스는 모든 존재를 끝내기를 원하는 다르킨이다."
```

### Switching Languages at Runtime

```python
# LoLProxy.py
def on_language_change(new_language):
    # 1. Update settings.ini
    update_config("language", new_language)
    
    # 2. Clear language-specific cache
    for cache_file in glob(f"json/{old_language}/*.json"):
        os.remove(cache_file)
    
    # 3. Next request will fetch from Data Dragon in new language
```

---

## Update Mechanism

### Automatic Version Detection

```
1. LoL Overlay starts
   ↓
2. Check .ddragon-version file
   ↓
3. Compare with cached version
   ↓
4. If different → Trigger cache invalidation
   ↓
5. Next request fetches fresh data from CDN
```

### Manual Update Process

**UI**: "Update assets/JSON" button in settings tab

```
User clicks "Update"
   ↓
1. Fetch current patch version from Data Dragon
2. Download asset manifest
3. Merge assets into local `assets/` directory
4. Clear all JSON caches
5. Display success/error message
   ↓
Overlays automatically use new assets
```

### Backup on CSS Update

When official CSS is updated locally:

```python
if local_css != official_css:
    # Create backup folder
    backup_dir = f".overlay-css-backup-{timestamp}"
    copy_tree("css/", backup_dir)
    
    # Warn user
    show_dialog("CSS backup created. Migrate custom changes to custom/ folder.")
```

---

## Troubleshooting

### "Assets Not Displaying"

1. ✅ Check `.ddragon-version` file exists
2. ✅ Verify `assets/` directory is populated
3. ✅ Confirm `config/data_dragon_assets.json` is valid
4. ✅ Click "Update assets/JSON" button to refresh

### "Icons are Wrong Language"

1. ✅ Update `settings.ini` language
2. ✅ Clear browser cache (Ctrl+Shift+Delete)
3. ✅ Restart `LoLAPIGet.exe`
4. ✅ Reload OBS browser source

### "Cache Not Clearing"

1. ✅ Restart application to force refresh
2. ✅ Manually delete `json/` folder
3. ✅ Check `.ddragon-version` for version change
4. ✅ Verify language setting in `settings.ini`

---

## Performance Optimization

### CDN Caching

```
First request: 1.5-2.0 seconds (network + parsing)
Cached request: <10ms (file I/O only)

Impact: 95+ overlays per minute become 95+ cache hits
```

### Image Sprite Sheets

Data Dragon provides sprite sheets to reduce HTTP requests:

```
Instead of: 160+ individual 48x48 pixel files
Use: 1-2 large sprite sheets with sprite coordinates
Result: Single HTTP request instead of 160+
```

### Compression

```
Uncompressed: champion.json = 2.5 MB
Compressed (gzip): ~400 KB
Benefit: Faster CDN transfer, smaller disk footprint
```

---

## Related Documentation

- **[architecture-overview.md](architecture-overview.md)** - System design
- **[configuration-management.md](configuration-management.md)** - Settings
- **[lol-knowledge-base/knowledge/data-dragon-spec.md](../knowledge-base/knowledge/data-dragon-spec.md)** - Generic Data Dragon schema
- **[lol-knowledge-base/patterns/cache-invalidation-trigger.md](../knowledge-base/patterns/cache-invalidation-trigger.md)** - Cache invalidation pattern
- **[lol-knowledge-base/patterns/fallback-chain-pattern.md](../knowledge-base/patterns/fallback-chain-pattern.md)** - Asset resolution fallback

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay Data Dragon integration
