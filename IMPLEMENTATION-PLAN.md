# シャード情報の Community Dragon 移行 - 実装計画

**作成日**: 2026-12-01  
**方針**: perks.json を `json/perks/` 以下でバージョン管理  
**進行状況**: 確認事項チェック完了 ✅

---

## 🎯 目標

シャード情報の取得元を、ハードコードから Community Dragon の perks.json に変更し、Data Dragon のバージョンごとにスナップショット管理する。

---

## ✅ 確認事項チェック結果

### 技術的確認

| 項目 | 状態 | 根拠 |
|------|------|------|
| Community Dragon perks.json 利用可能 | ✅ | URL確認、スタッツシャード10個取得確認 |
| Data Dragon アーカイブに perk-images 含有 | ✅ | config/data_dragon_assets.json で管理中 |
| 画像パス相対化可能 | ✅ | iconPath `/lol-game-data/assets/v1/perk-images/StatMods/*.png` → `StatMods/*.png` |
| バージョン同期方式 | ✅ | `.ddragon-version` を key として使用可能 |
| キャッシュ管理 | ✅ | 既存パターン踏襲で実装可能 |
| 後方互換性 | ✅ | Fallback 設計で Live API 変更対応可 |

### インフラ確認

| 項目 | 状態 | 確認内容 |
|------|------|---------|
| `.gitignore` | ✅ | `json` 全体が除外済み → キャッシュ自動除外 |
| `json/` ディレクトリ | ✅ | 既存で Data Dragon キャッシュ使用中 |
| `json/perks/` 新規作成 | 📋 | 実装時に作成 |

### 仕様確認

| 項目 | 仕様 | 備考 |
|------|------|------|
| perks.json URL | `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perks.json` | 常に latest を参照 |
| Stat Shards ID 範囲 | 5000～5999 | 現在の実装と一致 |
| データ形式 | 配列、各要素に id/name/iconPath 等 | Data Dragon と異なるスキーマ |
| 言語対応 | 英語のみ（非言語依存） | 言語フォルダ不使用 |

---

## 📐 設計

### ディレクトリ構造

```
json/
  ja_JP/                           # Data Dragon言語別（既存）
    champion.json
    runesReforged.json
  
  perks/                           # 🆕 Community Dragon専用
    perks-16.22.1.json            # バージョンスナップショット
    perks-16.23.1.json
    perks-latest.json             # 参照用（最新のコピー）
```

### キャッシング戦略

```
1. 初回起動 / データなし
   → Community Dragon から fetch
   → json/perks/perks-{version}.json に保存

2. Data Dragon アップデート検出
   → .ddragon-version 変更
   → 新バージョンで再取得
   → json/perks/perks-{新version}.json に保存

3. 同一バージョン再起動
   → キャッシュから読み込み
   → ネットワークアクセスなし
```

### API 設計

**エンドポイント**: `/perks`

**リクエスト**:
```
GET /perks
```

**レスポンス（成功時）**:
```json
{
  "ok": true,
  "data": [
    {
      "id": 5001,
      "name": "Health",
      "iconPath": "/lol-game-data/assets/v1/perk-images/StatMods/StatModsHealthScalingIcon.png",
      "shortDesc": "+65 Health",
      "tooltip": "...",
      "longDesc": "..."
    },
    // ... 他のシャード
  ]
}
```

**レスポンス（失敗時）**:
```json
{
  "ok": false,
  "error": "エラーメッセージ"
}
```

---

## 🔧 実装フェーズ

### フェーズ1: サーバー側（LoLProxy.py）

#### 1-1. 定数定義

```python
# json/perks/ ディレクトリ管理
COMMUNITY_DRAGON_PERKS_DIR = os.path.join(JSON_DIR, "perks")
COMMUNITY_DRAGON_PERKS_URL = "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perks.json"
```

#### 1-2. ヘルパー関数

```python
def get_perks_cache_path(version):
    """perks.json のキャッシュパスを構築"""
    return os.path.join(COMMUNITY_DRAGON_PERKS_DIR, f"perks-{version}.json")

def fetch_community_dragon_perks():
    """Community Dragon から perks.json を fetch"""
    with requests.get(COMMUNITY_DRAGON_PERKS_URL, timeout=(5, 30)) as response:
        response.raise_for_status()
        return response.json()

def save_perks_cache(path, data):
    """perks.json をキャッシュに保存（原子的）"""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    temporary_path = None
    try:
        with tempfile.NamedTemporaryFile(
            "w", encoding="utf-8",
            dir=os.path.dirname(path),
            prefix=".perks-", suffix=".tmp", delete=False
        ) as temp_file:
            temporary_path = temp_file.name
            json.dump(data, temp_file, ensure_ascii=False, indent=2)
        os.replace(temporary_path, path)
    except OSError as error:
        if temporary_path and os.path.exists(temporary_path):
            os.remove(temporary_path)
        raise
```

#### 1-3. ルート実装

```python
@app.route("/perks")
def serve_perks():
    with data_dragon_cache_lock:
        try:
            version = get_installed_data_dragon_version()
        except DataDragonUpdateError as error:
            return jsonify({"ok": False, "error": str(error)}), 500
        
        cache_path = get_perks_cache_path(version)
        
        if not os.path.exists(cache_path):
            try:
                data = fetch_community_dragon_perks()
                save_perks_cache(cache_path, data)
            except (requests.RequestException, OSError, ValueError) as error:
                print(f"perks.json fetch/save failed: {error}")
                return jsonify({
                    "ok": False,
                    "error": f"perks.json の取得に失敗しました: {error}"
                }), 500
        
        try:
            with open(cache_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            return jsonify({"ok": True, "data": data})
        except (OSError, ValueError) as error:
            return jsonify({"ok": False, "error": str(error)}), 500
```

#### 1-4. テスト

- [ ] サーバー起動後、`GET /perks` で 200 OK
- [ ] `json/perks/perks-16.23.1.json` が生成される
- [ ] 2 回目呼び出しでキャッシュから読み込み（ネットワークなし）
- [ ] Data Dragon アップデート後、新バージョンで再取得

---

### フェーズ2: クライアント側（JavaScript）

#### 2-1. メタデータ取得・キャッシング

**ファイル**: `js/LoL_PlayerRunes.js`

```javascript
// グローバル変数
let shardMetadataCache = null;

/**
 * Community Dragon から全シャード情報を取得・キャッシュ
 */
async function loadShardMetadata() {
  if (shardMetadataCache !== null) {
    return shardMetadataCache;
  }
  
  try {
    const response = await fetch('/perks');
    if (!response.ok) {
      console.warn('Failed to load shard metadata:', response.status);
      return null;
    }
    
    const result = await response.json();
    if (!result.ok || !Array.isArray(result.data)) {
      console.warn('Invalid shard metadata format');
      return null;
    }
    
    // ID → シャード情報のマップを構築
    shardMetadataCache = {};
    for (const shard of result.data) {
      shardMetadataCache[shard.id] = shard;
    }
    
    console.log('Shard metadata loaded:', Object.keys(shardMetadataCache).length, 'shards');
    return shardMetadataCache;
  } catch (error) {
    console.error('Error loading shard metadata:', error);
    return null;
  }
}
```

#### 2-2. シャード情報の参照

```javascript
/**
 * シャード ID から情報を取得（Fallback付き）
 */
async function getShardInfo(shardId) {
  // 1. 動的取得した ID マップで検索
  const shardMap = await loadShardMetadata();
  if (shardMap && shardMap[shardId]) {
    return shardMap[shardId];
  }
  
  // 2. Fallback: rawDescription ベースマッピング
  // ... 既存コード参照 ...
  
  // 3. 最終Fallback: ハードコードマップ
  return PLAYER_RUNE_STAT_SHARDS[shardId] ?? null;
}
```

#### 2-3. Live API 処理への統合

```javascript
function createPlayerRuneShardsSection(statRunes) {
  const section = document.createElement("div");
  section.className = "player-runes-shards";
  
  const shardList = document.createElement("div");
  shardList.className = "player-runes-shard-list";
  
  for (const shard of statRunes) {
    const description = String(shard.rawDescription ?? "").replace(/^perk_tooltip_/, "");
    
    // 1. 動的取得した ID マップで検索（Primary）
    let metadata = shardMetadataCache?.[shard.id];
    
    // 2. Fallback: rawDescription ベース
    if (!metadata && description) {
      metadata = PLAYER_RUNE_STAT_SHARDS_BY_DESCRIPTION[description];
    }
    
    // 3. 最終Fallback: ハードコード ID マップ
    if (!metadata) {
      metadata = PLAYER_RUNE_STAT_SHARDS[Number(shard.id)];
    }
    
    // シャード項目を作成・追加
    const item = document.createElement("div");
    item.className = "player-rune-shard-item";
    
    if (metadata?.icon) {
      const image = createPlayerRuneImage(
        `perk-images/StatMods/${metadata.icon}`,
        metadata.name ?? shard.rawDescription ?? `Shard ${shard.id}`
      );
      item.appendChild(image);
    }
    
    const label = document.createElement("span");
    label.className = "player-rune-shard-label";
    label.textContent = metadata?.name ?? shard.rawDescription ?? `Shard ${shard.id}`;
    item.appendChild(label);
    
    shardList.appendChild(item);
  }
  
  section.appendChild(shardList);
  return section;
}
```

#### 2-4. 初期化処理

プレイヤールーン表示の開始時に `loadShardMetadata()` を呼び出して、メタデータをプリロード

```javascript
// 既存の playerRunesUpdateInProgress など の初期化と一緒に
async function initializePlayerRunes() {
  // シャード情報をプリロード
  await loadShardMetadata();
  
  // ... 既存の初期化処理 ...
}
```

#### 2-5. テスト

- [ ] ページ読み込み後、`loadShardMetadata()` が正常に完了
- [ ] `shardMetadataCache` が ID マップで生成される
- [ ] Live API デモで statRunes が表示される
- [ ] 新規シャード ID が動的に表示される
- [ ] Fallback が正常に動作する

---

### フェーズ3: 統合テスト

#### 3-1. 機能テスト

- [ ] サーバーから `/perks` で 10個シャード取得確認
- [ ] クライアント側で ID マップが構築される
- [ ] シャード ID ごとの情報（名前、アイコン）が正確
- [ ] 画像ファイルが `assets/perk-images/StatMods/` に存在

#### 3-2. バージョン管理テスト

- [ ] Data Dragon アップデート時に `.ddragon-version` 変更
- [ ] サーバーが新バージョン用 perks.json を再取得
- [ ] 新バージョンファイル `json/perks/perks-{新version}.json` が生成
- [ ] 旧バージョンファイルが残る（キャッシュ）

#### 3-3. エラーハンドリングテスト

- [ ] Community Dragon が利用不可な場合、エラーメッセージ返却
- [ ] 不正な JSON 形式、graceful に fallback
- [ ] ネットワークタイムアウト、適切に記録・ログ出力

#### 3-4. 後方互換性テスト

- [ ] ハードコード `PLAYER_RUNE_STAT_SHARDS` が Fallback として機能
- [ ] `PLAYER_RUNE_STAT_SHARDS_BY_DESCRIPTION` による rawDescription マッピングが機能
- [ ] 既存ユーザーの表示に影響なし

---

## 📋 チェックリスト

### 実装準備

- [ ] `.knowledge/community-dragon-management.md` を参考に設計確認
- [ ] `confirmation-checklist.md` の全項目確認
- [ ] `.ddragon-version` の読み込みロジック確認

### サーバー実装

- [ ] 定数定義（パス、URL）
- [ ] ヘルパー関数実装（fetch、save）
- [ ] `/perks` ルート実装
- [ ] エラーハンドリング
- [ ] ロギング
- [ ] ユニットテスト作成・実行

### クライアント実装

- [ ] `loadShardMetadata()` 実装
- [ ] `getShardInfo()` 実装
- [ ] `createPlayerRuneShardsSection()` 修正
- [ ] 初期化処理統合
- [ ] ユニットテスト作成・実行

### テスト・検証

- [ ] 単体テスト全実行
- [ ] 統合テスト全実行
- [ ] 手動テスト（UI 確認）
- [ ] Data Dragon アップデート模擬テスト

### ドキュメント

- [ ] 実装レポート作成
- [ ] `.knowledge/` ドキュメント更新
- [ ] README 更新（必要に応じて）

---

## 🚀 実装開始

**次のステップ**: サーバー側実装（LoLProxy.py）から開始

1. 定数定義
2. ヘルパー関数
3. ルート実装
4. テスト実行

推定工数: **2～3時間**（実装 + テスト）
