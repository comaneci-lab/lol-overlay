# シャード情報の取得元を Community Dragon に移行する設計

## 概要

現在、プレイヤーのシャード情報は `LoL_PlayerRunes.js` でハードコードされた対応表で取得しています。これを Community Dragon の perks.json から動的に取得するように変更します。

## 現在の実装

### シャード情報のソース
- **ファイル**: `js/LoL_PlayerRunes.js` (行4-19)
- **方式**: ハードコード
  - ID → 名前・画像パスの対応表 (`PLAYER_RUNE_STAT_SHARDS`)
  - Live API の `rawDescription` → 対応表 (`PLAYER_RUNE_STAT_SHARDS_BY_DESCRIPTION`)
- **更新**: 手動修正が必要

### 画像アセット
- **配置先**: `assets/perk-images/StatMods/`
- **参照方式**: ハードコード内で固定パス `StatModsXxIcon.png`

## 移行先: Community Dragon perks.json

### URL
```
https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perks.json
```

### データ構造
- **トップレベル**: 配列
- **対象**: ID 5000～5999 のスタッツシャード（Stat Mods）
- **主要フィールド**:
  ```json
  {
    "id": 5001,
    "name": "Health",
    "tooltip": "...",
    "shortDesc": "...",
    "longDesc": "...",
    "iconPath": "/lol-game-data/assets/v1/perk-images/StatMods/StatModsHealthScalingIcon.png",
    "recommendationDescriptor": "..."
  }
  ```

### 画像参照
- **アイコンパス**: `iconPath` フィールド
  - 形式: `/lol-game-data/assets/v1/perk-images/StatMods/StatMods*.png`
  - 相対化: `/v1/perk-images/StatMods/` 部分を使用して `assets/perk-images/StatMods/` から参照

## 検討事項

### 1. ネットワーク取得とキャッシング戦略

**選択肢**:
- **A: サーバー側（LoLProxy.py）で取得してキャッシュ** ✓ 推奨
  - 他の JSON（champion.json、item.json など）と一貫
  - 言語非依存なのでキャッシュが簡潔
  - 更新管理が明確
  - **実装コスト**: 中程度

- **B: クライアント側（JavaScript）で直接取得**
  - CORS の問題の可能性
  - キャッシュが複雑
  - **実装コスト**: 低

**推奨**: **A（サーバー側）**
- 既存パターンに統一できる
- バージョン管理が一貫

### 2. JSON ファイル管理

#### キャッシュパス
Data Dragon 由来の JSON と同じパターンを適用:

```
json/<言語>/perks.json  ← ただしシャードは言語非依存
```

**検討**: 言語フォルダに入れるか、言語フリーなディレクトリか？
- perks.json は `name`・`shortDesc` などが英語固定（言語コード未指定）
- 他の JSON（champion.json など）も言語別に取得
- **推奨**: `json/perks.json` として言語フォルダの外に配置

#### 保存・更新方法
現行の `serve_data_dragon_json()` と同様:
1. キャッシュチェック
2. 未取得なら Community Dragon から fetch
3. 一時ファイルに書き込み
4. 置き換え
5. キャッシュ読み込んで応答

### 3. ルート・エンドポイント

**新規追加**:
```python
@app.route("/perks")
def serve_perks():
    # perks.json をサーバーから返す
```

**JavaScript 側**:
```javascript
const PLAYER_RUNES_METADATA_URL = "/runes";      # 既存（ルーンツリー）
const PLAYER_RUNES_SHARDS_METADATA_URL = "/perks"; # 新規（シャード）
```

**応答形式**（他と統一）:
```json
{
  "ok": true,
  "data": [
    {"id": 5001, "name": "Health", ...},
    {"id": 5002, "name": "Armor", ...},
    ...
  ]
}
```

### 4. JavaScript 側の変更

#### 現状
- `PLAYER_RUNE_STAT_SHARDS` ハードコード
- `PLAYER_RUNE_STAT_SHARDS_BY_DESCRIPTION` ハードコード

#### 移行後
1. 初期化時に `/perks` から全シャード情報をフェッチ
2. ID でマップを構築：`shardMap = { 5001: {...}, 5002: {...}, ... }`
3. Live API の `rawDescription` ベースのマッピングは以下のように対応:
   - Live API が提供する情報（`id`、`rawDescription`）から ID を特定
   - ID マップで詳細情報（名前、画像パス）を参照
   - fallback: `rawDescription` で既知パターンを照合

### 5. 後方互換性・Fallback

**Live API の変更リスク**:
- Live API の `statRunes` 形式が変更される可能性
- `rawDescription` フィールドが削除される可能性
- 新しいシャード ID が追加される可能性

**対策**:
1. ID ベースのマップが primary
2. `rawDescription` ベースの特例マップを secondary
3. ID もマップにもない場合: 画像なし、ID 文字列を表示名に

### 6. バージョン管理

perks.json は Data Dragon アーカイブと連動しているか？
- **Community Dragon**: 常に `latest` を参照
- **Data Dragon**: バージョン付き（`16.22.1` など）

**確認が必要**: 両ソースが同期しているか、非同期の可能性があるか

**現在の仮定**: Community Dragon が最新・最も正確と判断
- perks.json に頻繁な更新がある
- Data Dragon のルーン JSON（runesReforged.json）はシャード詳細を含まないと仮定

### 7. 画像アセット

#### 現状
- アセット: `assets/perk-images/StatMods/StatMods*.png`
- 参照: ハードコード

#### 移行後
1. perks.json の `iconPath` から相対パスを抽出
   - 例: `/lol-game-data/assets/v1/perk-images/StatMods/StatModsHealthScalingIcon.png`
   - 相対化: `StatMods/StatModsHealthScalingIcon.png`
2. ローカル画像があれば使用
3. ない場合の処理:
   - **A**: 画像なしで表示
   - **B**: Community Dragon CDN から直接参照
   - **推奨**: **A**（整合性保持）

#### アセット更新の対象
現在、`config/data_dragon_assets.json` で:
```json
{
  "source_root": "shared",
  "source": "perk-images",
  "destination": "perk-images"
}
```
から `assets/perk-images/` にコピーされています。
- **シャード画像は含まれる**: `Styles/StatMods/` 以下に含まれない
- **確認が必要**: Data Dragon アーカイブの `perk-images` にシャード画像が含まれるか

## 実装流れ

### フェーズ 1: バックエンド（LoLProxy.py）
1. `STATIC_JSON_FILES` に追加：
   ```python
   "perks": ("perks.json", "perks.json")  # 言語非依存
   ```
2. `/perks` ルート実装
3. キャッシング処理（言語フォルダ不使用で `json/perks.json` に配置）

### フェーズ 2: フロントエンド（JavaScript）
1. 起動時に `/perks` から全シャード情報をフェッチ
2. ID マップ構築
3. 既存コードの `PLAYER_RUNE_STAT_SHARDS` 参照を ID マップに変更
4. 画像パスを動的に生成

### フェーズ 3: テスト・検証
1. シャード情報の正確性
2. 画像表示の確認
3. キャッシング動作
4. エラーハンドリング

## 確認事項と現在の状態

### ✅ 確認済み

1. **Community Dragon perks.json のシャード情報**
   - **Status**: 利用可能
   - Stat Shards（ID 5000～5999）: 10個
   - 現在のシャード ID: `[5001, 5002, 5003, 5005, 5007, 5008, 5010, 5011, 5012, 5013]`
   - データ形式: 配列、各要素に `id`, `name`, `iconPath`, `shortDesc` など
   - **注意**: 現在のハードコード ID（5001, 5002, 5003, 5005, 5007, 5008, 5010, 5011, 5013）と一致
     - 不足: Community Dragon には新規追加シャードもあり得る
     - 追加: 新規追加があれば ID が追加される

2. **Data Dragon アーカイブの perk-images**
   - **Status**: 保有確認
   - `config/data_dragon_assets.json` で:
     ```json
     {
       "source_root": "shared",
       "source": "perk-images",
       "destination": "perk-images"
     }
     ```
   - コピー元: アーカイブの `img/perk-images/`
   - コピー先: `assets/perk-images/`
   - **含まれるもの**: Data Dragon アーカイブの `perk-images/` 全体
     - `Styles/` ツリー（Domination など）
     - `Styles/<ツリー>/<ルーン>/` 配下
     - `StatMods/` シャード画像

### ⚠️ 要確認・検討

3. **Community Dragon の iconPath と Data Dragon の画像の一致性**
   - Community Dragon: `/lol-game-data/assets/v1/perk-images/StatMods/StatModsMagicResIcon.png`
   - Data Dragon アーカイブ: `img/perk-images/StatMods/StatModsMagicResIcon.png`
   - **推定**: 相対パス `StatMods/StatModsMagicResIcon.png` で一致
   - **実装時の確認**: Data Dragon アーカイブに展開後、ローカルファイルが存在することを検証

4. **Community Dragon と Data Dragon の更新タイミング**
   - Community Dragon: 常に `latest` を参照
   - Data Dragon: バージョン付き（例: 16.23.1）
   - **推定**: Community Dragon が先行・フリーダムに更新される可能性
   - **方針**: perks.json のスナップショットをローカルキャッシュして同期タイミングを明示

5. **Live API の statRunes 仕様**
   - **現在の実装**: `statRunes` を使用し、`id` と `rawDescription` から特定
   - **リスク**: Live API の仕様変更
   - **対策**: `rawDescription` ベースの特例マップと ID マップを併用

6. **日本語ローカライズ**
   - **現状**: ハードコード内で日本語表示
   - **Community Dragon perks.json**: 英語のみ
   - **方針**: 
     - Community Dragon の `name`（英語）を取得
     - 日本語表示は既存の対応表を利用（新しいシャードは英語表示になる可能性）
     - または、今後の拡張で JSON 対応表を別途作成

### 推奨の実装前確認

1. **Data Dragon アーカイブの perk-images に StatMods が含まれることを実際のアーカイブで確認**
   - 展開後に `assets/perk-images/StatMods/` にファイルが存在することを確認
   - 画像ファイル数と Community Dragon の perks.json のシャード数が対応していることを確認

2. **iconPath の相対化が正確か確認**
   - Community Dragon の iconPath → ローカルパスへの変換ロジック
   - `replace('/lol-game-data/assets/v1/', '')` で動作確認

3. **新しいシャード追加時の対応**
   - ID 追加があった場合、既存ハードコード に不足が生じる
   - 動的取得により自動対応される設計になっているか確認

4. **キャッシュ無効化のタイミング**
   - Data Dragon アップデート時と同じ条件で perks.json も再取得するか
   - 言語フォルダに入れない（言語非依存）ため、キャッシュ管理は単純化

## 実装上の注意点

1. **キャッシュ無効化**
   - Data Dragon アップデート時と同じタイミングでキャッシュをクリア
   - `perks.json` のアップデート検出メカニズムを検討

2. **エラーハンドリング**
   - Community Dragon の通信失敗
   - 不正な iconPath の形式
   - ID の重複・欠損

3. **テストケース**
   - 全シャード ID（5001～5013 など）が取得できることを確認
   - 画像パス変換のテスト
   - キャッシュ命中・未命中のテスト

4. **既存コード互換性**
   - `LoL_PlayerRunes.js` の他の参照箇所を確認
   - `PLAYER_RUNE_STAT_SHARDS_BY_DESCRIPTION` の必要性を検討

## 推奨実装方針

### 優先度の判定

**実装前に必須確認**: Data Dragon アーカイブに `StatMods/` シャード画像が含まれることを確認

```bash
# アーカイブを取得してリスト確認
tar tzf dragontail-16.23.1.tgz | grep -i "StatMods"
```

### キャッシング・JSON管理の一貫性

**既存パターンとの統一**:
- **champion.json**: `json/ja_JP/champion.json`（言語別）
- **runesReforged.json**: `json/ja_JP/runesReforged.json`（言語別）
- **perks.json**: `json/perks.json`（言語非依存）✓

perks.json は `name` が英語固定（言語コード未指定）なので、言語フォルダの外に置く設計が自然。

### 実装の段階的アプローチ

#### **段階1: サーバー側基盤（低リスク）**
1. `STATIC_JSON_FILES` に perks を追加
2. `/perks` ルート実装
3. 既存の `serve_data_dragon_json()` または同等ロジックで対応
4. キャッシング: `json/perks.json`（言語フォルダ不使用）
5. **テスト**: サーバーから正常に perks.json が返されることを確認

#### **段階2: クライアント側への取り込み（段階1 後）**
1. 初期化時に `/perks` から全シャードを取得
2. ID マップを構築：`shardMap = { 5001: {...}, 5002: {...}, ... }`
3. 既存ハードコード `PLAYER_RUNE_STAT_SHARDS` を ID マップで置き換え
4. `rawDescription` ベースのマッピングはフォールバック
5. **テスト**: UI 上でシャード情報が正確に表示されることを確認

#### **段階3: 画像パスの動的化（段階2 後、低優先度）**
- 現在のハードコード画像パスを perks.json の `iconPath` で動的化
- またはハードコードのまま維持（Data Dragon アーカイブの展開に依存）

### 段階2の実装詳細

#### シャード情報の取得・キャッシング

```javascript
let shardMetadataCache = null;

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
    
    return shardMetadataCache;
  } catch (error) {
    console.error('Error loading shard metadata:', error);
    return null;
  }
}
```

#### シャード情報の参照

```javascript
async function getShardInfo(shardId, fallback = null) {
  const shardMap = await loadShardMetadata();
  
  if (shardMap && shardMap[shardId]) {
    return shardMap[shardId];
  }
  
  // フォールバック: 既存ハードコード or null
  return fallback ?? PLAYER_RUNE_STAT_SHARDS[shardId] ?? null;
}
```

#### Live API の statRunes 処理

```javascript
function createPlayerRuneShardsSection(statRunes) {
  // ... 既存コード ...
  for (const shard of statRunes) {
    // 1. 動的取得した ID マップで検索
    let metadata = shardMetadataCache?.[shard.id];
    
    // 2. フォールバック: rawDescription ベース
    if (!metadata && shard.rawDescription) {
      const description = String(shard.rawDescription).replace(/^perk_tooltip_/, "");
      metadata = PLAYER_RUNE_STAT_SHARDS_BY_DESCRIPTION[description];
    }
    
    // 3. 最後のフォールバック: ハードコード ID マップ
    if (!metadata) {
      metadata = PLAYER_RUNE_STAT_SHARDS[Number(shard.id)];
    }
    
    // 表示 ...
  }
}
```

### リスク管理

| リスク | 対策 |
|--------|------|
| Community Dragon が利用不可 | エラーハンドリング、ハードコード fallback |
| 新しいシャード ID が追加 | 自動対応（ID マップのみで動作） |
| `iconPath` が変更 | ハードコード画像パスを併用、段階3で対応 |
| Data Dragon アーカイブに StatMods がない | 段階3で Community Dragon CDN 参照、またはスキップ |
| Live API の仕様変更 | `rawDescription` フォールバック、ハードコード マップ利用 |

### テストケース例

```javascript
// 単体テスト（キャッシング動作）
test('loadShardMetadata should cache results', async () => {
  const first = await loadShardMetadata();
  const second = await loadShardMetadata();
  expect(first).toBe(second); // 同一インスタンス
});

// 統合テスト（Live API 処理）
test('should display shards with dynamic metadata', async () => {
  // mock: /perks → perks.json
  // mock: Live API → statRunes with IDs
  // 検証: UI にシャード情報が正確に表示される
});

// フォールバック テスト
test('should use hardcoded fallback for missing shard', async () => {
  // mock: /perks → 一部のシャードのみ
  // 検証: 不足分はハードコード からフォールバック
});
```

### 後方互換性・段階的ロールアウト

1. **段階1・2 実装後**: 既存ハードコード を活かしながら、動的取得で拡張
2. **段階3 移行前**: 全シャード ID が一覧で検出できることを確認
3. **新規シャード追加**: Community Dragon 更新 → perks.json キャッシュ更新 → UI 自動反映

この方針により、既存ユーザーの機能は保証しながら、新規シャード対応が自動化される。
