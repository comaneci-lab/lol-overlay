# Language and Localization

## Summary

LoL Overlay supports multiple languages through Data Dragon's localized assets and UI text strings. Language switching invalidates the cached data for the previous language and fetches fresh assets in the new language. All game text (champion names, item names) comes from Data Dragon's language-specific JSON files.

---

## Supported Languages

### Language Codes

| Code | Language | Region | Support Status |
|------|----------|--------|-----------------|
| `en_US` | English | United States | ✅ Full |
| `en_GB` | English | Great Britain | ✅ Full |
| `en_AU` | English | Australia | ✅ Full |
| `ja_JP` | 日本語 | Japan | ✅ Full |
| `ko_KR` | 한국어 | Korea | ✅ Full |
| `zh_CN` | 简体中文 | China | ✅ Full |
| `zh_TW` | 繁體中文 | Taiwan | ✅ Full |
| `pt_BR` | Português | Brazil | ✅ Full |
| `es_ES` | Español | Spain | ✅ Full |
| `es_MX` | Español | Mexico | ✅ Full |
| `fr_FR` | Français | France | ✅ Full |
| `de_DE` | Deutsch | Germany | ✅ Full |
| `it_IT` | Italiano | Italy | ✅ Full |
| `pl_PL` | Polski | Poland | ✅ Full |
| `ru_RU` | Русский | Russia | ✅ Full |
| `tr_TR` | Türkçe | Turkey | ✅ Full |
| `th_TH` | ไทย | Thailand | ✅ Full |

### Default Language

- **Default**: `en_US` (English)
- **Auto-detect**: Could use system locale (future enhancement)
- **User override**: Via settings.ini or UI

---

## Configuration

### Language Setting

**settings.ini**:
```ini
[settings]
# Language code
language = ja_JP

# Supported languages for dropdown
supported_languages = ja_JP,en_US,ko_KR,zh_CN,pt_BR,es_ES,fr_FR,de_DE
```

### Language Selection UI

**Settings page** (`http://127.0.0.1:8888/settings`):

```html
<fieldset>
  <legend>Language</legend>
  <select id="language-select">
    <option value="en_US">English</option>
    <option value="ja_JP" selected>日本語</option>
    <option value="ko_KR">한국어</option>
    <option value="zh_CN">简体中文</option>
    <option value="pt_BR">Português</option>
    <option value="es_ES">Español</option>
    <option value="fr_FR">Français</option>
    <option value="de_DE">Deutsch</option>
  </select>
  <button onclick="changeLanguage()">Apply</button>
  <p class="note">UI and game data will update after selection</p>
</fieldset>

<script>
async function changeLanguage() {
  const language = document.getElementById('language-select').value
  
  const response = await fetch('http://127.0.0.1:8888/api/config/language', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ language })
  })
  
  if (response.ok) {
    alert('Language changed. Reloading overlays...')
    location.reload()
  } else {
    alert('Failed to change language')
  }
}
</script>
```

---

## Data Dragon Localization

### Asset Structure

```
Data Dragon CDN:
http://ddragon.leagueoflegends.com/

By language:
/cdn/{version}/data/en_US/champion.json
/cdn/{version}/data/ja_JP/champion.json
/cdn/{version}/data/ko_KR/champion.json
...

By type:
/champion/     - Champion JSON files
/item.json     - Item data
/summoner.json - Summoner spell data
/rune.json     - Rune data
/language.json - Text strings
```

### Example: Champion Localization

**English** (`en_US/champion.json`):
```json
{
  "data": {
    "Ahri": {
      "id": "Ahri",
      "key": "103",
      "name": "Ahri",
      "title": "the Nine-Tailed Fox"
    }
  }
}
```

**Japanese** (`ja_JP/champion.json`):
```json
{
  "data": {
    "Ahri": {
      "id": "Ahri",
      "key": "103",
      "name": "アーリ",
      "title": "九尾の狐"
    }
  }
}
```

### Fetching Localized Data

```python
def get_champion_name(champion_id, language='en_US'):
    """Get champion name in specified language"""
    
    # Try cache first
    cache_path = Path(f'cache/json/{language}/champion.json')
    
    if cache_path.exists():
        with open(cache_path, 'r') as f:
            data = json.load(f)
    else:
        # Fetch from CDN
        url = f'http://ddragon.leagueoflegends.com/cdn/{ddragon_version}/data/{language}/champion.json'
        response = requests.get(url)
        data = response.json()
        
        # Cache
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        with open(cache_path, 'w') as f:
            json.dump(data, f)
    
    # Extract name
    champ_data = data['data'][champion_id]
    return champ_data['name']

# Usage
print(get_champion_name('Ahri', 'en_US'))  # "Ahri"
print(get_champion_name('Ahri', 'ja_JP'))  # "アーリ"
```

---

## UI Text Localization

### Translation Strings

**LoL_Language.js**:

```javascript
const Language = {
  translations: {
    en_US: {
      'player': 'Player',
      'team': 'Team',
      'gold': 'Gold',
      'level': 'Level',
      'health': 'HP',
      'mana': 'Mana',
      'damage': 'AD',
      'ability_power': 'AP',
      'armor': 'Armor',
      'magic_resist': 'MR',
      'attack_speed': 'Attack Speed',
      'movement_speed': 'Movement Speed',
      'cooldown_reduction': 'CDR',
      'rune': 'Rune',
      'item': 'Item',
      'summoner_spell': 'Summoner Spell',
      'dragon': 'Dragon',
      'baron': 'Baron',
      'tower': 'Tower',
      'inhibitor': 'Inhibitor',
      'game_time': 'Game Time'
    },
    ja_JP: {
      'player': 'プレイヤー',
      'team': 'チーム',
      'gold': 'ゴールド',
      'level': 'レベル',
      'health': 'HP',
      'mana': 'マナ',
      'damage': '攻撃力',
      'ability_power': '呪力',
      'armor': 'アーマー',
      'magic_resist': '魔法耐性',
      'attack_speed': '攻撃速度',
      'movement_speed': '移動速度',
      'cooldown_reduction': 'CDR',
      'rune': 'ルーン',
      'item': 'アイテム',
      'summoner_spell': 'サモナースペル',
      'dragon': 'ドラゴン',
      'baron': 'バロン',
      'tower': 'タワー',
      'inhibitor': 'インヒビター',
      'game_time': 'ゲーム時間'
    }
    // ... more languages
  },
  
  get current() {
    return Config.language || 'en_US'
  },
  
  translate(key) {
    return this.translations[this.current]?.[key] || key
  },
  
  t(key) {
    return this.translate(key)  // Shorthand
  }
}
```

### HTML Translation Markup

**LoL_TopBar_Overlay.html**:

```html
<div class="stats">
  <div class="stat-item">
    <label data-i18n="health">Health</label>
    <span id="health-value">500</span>
  </div>
  <div class="stat-item">
    <label data-i18n="level">Level</label>
    <span id="level-value">1</span>
  </div>
  <div class="stat-item">
    <label data-i18n="gold">Gold</label>
    <span id="gold-value">0</span>
  </div>
</div>

<script>
// Update all i18n labels on language change
function updateUIText() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n
    el.textContent = Language.t(key)
  })
}

// Call when language changes
updateUIText()
</script>
```

### Translation API

```python
@app.route('/api/translate')
def translate():
    language = request.args.get('lang', 'en_US')
    keys = request.args.getlist('key')
    
    translations = {}
    for key in keys:
        # Could fetch from database or JSON file
        translations[key] = Language.translate(key, language)
    
    return {'language': language, 'translations': translations}
```

---

## Runtime Language Switching

### Complete Language Change Flow

```javascript
async function changeLanguage(newLanguage) {
  // 1. Notify backend
  const response = await fetch('http://127.0.0.1:8888/api/config/language', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ language: newLanguage })
  })
  
  if (!response.ok) {
    alert('Failed to change language')
    return
  }
  
  // 2. Update Config
  Config.language = newLanguage
  
  // 3. Update UI text
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n
    el.textContent = Language.t(key)
  })
  
  // 4. Invalidate data cache (old language)
  localStorage.removeItem('championData')
  localStorage.removeItem('itemData')
  
  // 5. Reload game data
  gameData = await Api.getGameData()
  
  // 6. Trigger full UI refresh
  render()
  
  // 7. Clear browser cache (optional)
  // location.reload()
}
```

### Backend Language Update

```python
@app.route('/api/config/language', methods=['POST'])
def update_language():
    data = request.get_json()
    new_language = data.get('language')
    
    # Validate language code
    if new_language not in SUPPORTED_LANGUAGES:
        return {'ok': False, 'error': 'Unsupported language'}, 400
    
    # Update config
    config.set('settings', 'language', new_language)
    
    # Invalidate old language cache
    old_language = current_language
    old_cache = Path(f'cache/json/{old_language}')
    if old_cache.exists():
        shutil.rmtree(old_cache)
        print(f"Cleared cache for {old_language}")
    
    return {'ok': True, 'language': new_language}
```

---

## Caching by Language

### Cache Directory Structure

```
cache/json/
├── en_US/
│   ├── champion.json          # All champions data
│   ├── item.json              # All items data
│   ├── summoner.json          # Summoner spells
│   ├── rune.json              # Runes
│   └── champion/              # Individual champion files
│       ├── Ahri.json
│       ├── Akali.json
│       └── ...
├── ja_JP/
│   ├── champion.json
│   ├── item.json
│   ├── champion/
│   └── ...
└── [other languages]/
```

### Cache Invalidation on Language Change

```python
def clear_language_cache(language):
    """Remove cache directory for specific language"""
    import shutil
    
    cache_dir = Path(f'cache/json/{language}')
    if cache_dir.exists():
        shutil.rmtree(cache_dir)
        print(f"Cleared cache: {cache_dir}")
        return True
    return False
```

---

## Character Encoding

### HTML Meta Tag

```html
<head>
  <meta charset="UTF-8">
  <!-- Ensures proper Unicode rendering -->
</head>
```

### Font Support

**common/base.css**:
```css
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700&family=Noto+Sans+JP:wght@400;700&family=Noto+Sans+KR:wght@400;700&family=Noto+Sans+SC:wght@400;700&display=swap');

:root {
  --font-family: 'Noto Sans', 'Noto Sans JP', 'Noto Sans KR', 'Noto Sans SC', sans-serif;
}

body {
  font-family: var(--font-family);
}
```

### Right-to-Left (RTL) Support

Future consideration for Arabic, Hebrew, Urdu:

```css
[lang="ar"],
[lang="he"] {
  direction: rtl;
  text-align: right;
}

[lang="ar"] .player-name,
[lang="he"] .player-name {
  text-align: right;
}
```

---

## Troubleshooting Language Issues

### "Language Not Changing"

**Symptoms**: UI text in old language after changing

**Solutions**:
1. ✅ Clear browser cache (Ctrl+Shift+Delete)
2. ✅ Clear JSON cache: `rm -rf cache/json/`
3. ✅ Restart proxy and all overlays
4. ✅ Check settings.ini for language setting

### "Chinese Characters Show as Boxes"

**Symptoms**: 简体中文 displays as `□□□`

**Solutions**:
1. ✅ Browser language changed: check browser settings
2. ✅ Font not loaded: check network tab (Google Fonts)
3. ✅ Terminal font issue: doesn't affect overlays

### "English Fallback Not Working"

**Symptoms**: Missing translations show as `[key]` instead of English

**Solutions**:
1. ✅ Check translation key exists in Language.js
2. ✅ Verify HTML has `data-i18n="key"` attribute
3. ✅ Check browser console for errors

---

## Related Documentation

- **[data-dragon-integration.md](data-dragon-integration.md)** - Asset management
- **[configuration-management.md](configuration-management.md)** - Configuration
- **[ui-framework-patterns.md](ui-framework-patterns.md)** - Frontend patterns
- **[lol-knowledge-base/knowledge/data-dragon-assets.md](../knowledge-base/knowledge/data-dragon-assets.md)** - Data Dragon reference

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay language and localization
