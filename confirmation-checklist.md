# 新方針下での確認事項チェックリスト

## 新方針の理解

```
json/
  ja_JP/
    champion.json          # Data Dragon言語別（既存）
    runesReforged.json     # Data Dragon言語別（既存）
  
  perks/  ← 新規 CD フォルダ
    perks-16.22.1.json     # スナップショット：バージョンごと
    perks-16.23.1.json
    perks-latest.json      # 最新スナップショット（参照用）
```

**背景**:
- perks.json は Community Dragon 由来（言語非依存）
- Data Dragon アップデート時に perks.json もスナップショット化
- バージョンごとに管理して、異なるDD バージョン間の一貫性を保証

---

## 確認事項の再評価

### ✅ 確認済み（新方針で問題なし）

#### 1. Community Dragon perks.json のシャード情報
- **確認**: 利用可能、形式は `id`, `name`, `iconPath`, `shortDesc` を含む
- **新方針の適用**: 
  - `/perks` ルートで取得 → キャッシング → `json/perks/perks-{version}.json` に保存
  - 言語フォルダ不使用（CD フォルダが専用ディレクトリ）
  - **問題なし**: ✅

#### 2. Data Dragon アーカイブの perk-images
- **確認**: アーカイブに `perk-images/` が含まれ、`img/perk-images/StatMods/` の構造
- **新方針の適用**: 
  - `assets/perk-images/` にコピーされる（既存処理で継続）
  - perks.json のスナップショットもバージョンと同期
  - **問題なし**: ✅

#### 3. 画像参照（iconPath）
- **Community Dragon**: `/lol-game-data/assets/v1/perk-images/StatMods/StatMods*.png`
- **Data Dragon アーカイブ**: `img/perk-images/StatMods/StatMods*.png`
- **相対化**: `StatMods/StatMods*.png` で統一
- **新方針の適用**: 
  - `assets/perk-images/StatMods/` のローカルファイルをハードコードまたは動的参照
  - iconPath からの相対化も同じ処理
  - **問題なし**: ✅

---

### ⚠️ 要確認の項目（新方針で再評価）

#### 4. Community Dragon と Data Dragon の更新タイミング

**旧方針**:
- perks.json を言語フォルダに キャッシュ → 言語切り替えで複数バージョン共存

**新方針**:
- perks.json を `json/perks/perks-{version}.json` に保存 → バージョンごとに管理

**確認が必要**:
- perks.json のバージョン番号はどこから取得するか？
  - **選択肢A**: `.ddragon-version` に記録されたバージョン（現在: 16.22.1 など）を使用
    - 最も簡潔、Data Dragon アップデート時に自動同期
  - **選択肢B**: perks.json に「バージョン」フィールドがあるか確認
    - Community Dragon 仕様に依存

**推奨**: **選択肢A** を採用
- `.ddragon-version` を読んで perks.json をキャッシュ
- Data Dragon アップデート → `.ddragon-version` 変更 → perks.json 再取得
- 整合性が最高

**改善案**:
```
json/perks/perks-16.22.1.json  # スナップショット
json/perks/perks-16.23.1.json

// または symlink / 最新参照用
json/perks/perks-latest.json  → perks-16.23.1.json
```

**再評価**: ⚠️ **選択肢Aで進行可能、ただし実装時に確認**

---

#### 5. バージョン管理・キャッシュ無効化

**旧方針**:
- `json/<言語>/perks.json` 単一ファイル
- Data Dragon アップデート時にクリア

**新方針**:
- `json/perks/perks-{version}.json` 複数ファイル
- バージョンごとに独立 → 自動的にクリア不要

**実装フロー**:
```python
1. .ddragon-version を読む → "16.23.1"
2. json/perks/perks-16.23.1.json をチェック
3. なければ Community Dragon から fetch
4. 保存して応答
```

**利点**:
- バージョン切り替え時に自動的に正しいバージョンの perks.json を使用
- 古いバージョンのキャッシュも残る（デバッグ用）
- Data Dragon キャッシュクリアとの同期が不要

**再評価**: ✅ **新方針で整合性が上がる**

---

#### 6. Live API の statRunes 仕様変更

**現在の実装**: `statRunes` 配列、各要素に `id` と `rawDescription`

**新方針の適用**:
- `/perks` から ID → 情報のマップ を取得
- Live API の ID を使って参照
- `rawDescription` はフォールバック

**リスク**: Live API が `rawDescription` を削除する場合
- **対策**: ID マップで十分対応可能（rawDescription は secondary）
- **再評価**: ✅ **新方針により Live API リスク軽減**

---

#### 7. 新規シャード追加への対応

**新方針の適用**:
- Community Dragon で新規シャード ID 追加
- perks.json に自動で含まれる
- 次回 Data Dragon アップデート時に perks-{新バージョン}.json として取得
- 古いバージョンの perks.json は残る

**対応**: 自動 ✅

---

## 実装チェックリスト（新方針ベース）

### サーバー側（LoLProxy.py）実装

- [ ] **パス定義追加**
  ```python
  COMMUNITY_DRAGON_PERKS_DIR = os.path.join(JSON_DIR, "perks")
  COMMUNITY_DRAGON_PERKS_URL = "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perks.json"
  ```

- [ ] **キャッシングロジック**
  ```python
  def get_perks_cache_path(version):
      # json/perks/perks-16.23.1.json
      return os.path.join(COMMUNITY_DRAGON_PERKS_DIR, f"perks-{version}.json")
  
  def serve_perks():
      # 1. .ddragon-version から現在のバージョンを取得
      # 2. キャッシュパスを構築
      # 3. キャッシュ存在確認
      # 4. なければ fetch
      # 5. ラッパーで応答
  ```

- [ ] **ルート追加**
  ```python
  @app.route("/perks")
  def serve_perks():
      # 上記ロジック
  ```

- [ ] **テスト**
  - `json/perks/` ディレクトリ作成確認
  - `/perks` から応答取得確認
  - キャッシュファイル生成確認
  - Data Dragon アップデート後、新バージョンで再取得確認

### クライアント側（JavaScript）実装

- [ ] **メタデータ取得**
  ```javascript
  async function loadShardMetadata() {
      const response = await fetch('/perks');
      const result = await response.json();
      // result.ok && result.data （配列）
  }
  ```

- [ ] **ID マップ構築**
  ```javascript
  const shardMap = {};
  for (const shard of result.data) {
      shardMap[shard.id] = shard;
  }
  ```

- [ ] **表示処理**
  - Live API の statRunes に対して ID でマップを参照
  - Fallback: rawDescription、ハードコード
  - UI に正しく表示

- [ ] **テスト**
  - シャード情報の正確性
  - 画像表示確認
  - Fallback の動作確認

---

## 最終確認：問題の有無

| 項目 | 新方針での状態 | 実装可能性 |
|------|---------------|---------:|
| Community Dragon perks.json 利用 | ✅ 確認済み | 高 |
| バージョン管理（CD フォルダ） | ✅ 推奨設計採用 | 高 |
| Data Dragon 画像資産との同期 | ✅ 整合性向上 | 高 |
| キャッシング戦略 | ✅ 大幅簡潔化 | 高 |
| Live API 後方互換性 | ✅ リスク軽減 | 高 |
| 新規シャード対応 | ✅ 自動対応 | 高 |

## 結論

**新方針下での確認事項に問題なし ✅**

- perks.json を `json/perks/perks-{version}.json` として管理する設計は技術的に妥当
- バージョンとの同期により整合性が向上
- 実装難度は既存パターンを踏襲するため低い
- **実装開始可能**

---

## 次のステップ

1. **サーバー側実装**（LoLProxy.py）
   - `COMMUNITY_DRAGON_PERKS_DIR` パス定義
   - `/perks` ルート実装
   - テスト実行

2. **クライアント側実装**（JavaScript）
   - `/perks` からフェッチ
   - ID マップ構築・参照
   - テスト実行

3. **統合テスト**
   - Data Dragon アップデート時の perks.json 再取得確認
   - UI 表示確認
   - 複数バージョン共存時の動作確認
