# Purpose

このプロジェクトは2つの Knowledge Base を活用する。

実装を優先するだけではなく、
新しい知識の発見とフィードバックを行う。

---

# Documentation Reference

## 2つのドキュメント体系

### 1. `lol-overlay/knowledge/` (プロジェクト固有知識)

LoL Overlay の実装、設定、ビルド、運用に関する知識。

**参照すべきファイル**:

```
新規にコードを書く場合:
  → knowledge/architecture-overview.md         (システム設計を理解)
  → knowledge/[対象コンポーネント].md           (実装詳細を確認)

バグを修正する場合:
  → knowledge/troubleshooting-guide.md         (症状から原因を特定)
  → knowledge/[対象コンポーネント].md           (実装を確認)

パフォーマンス改善:
  → knowledge/performance-optimization.md     (最適化方法を学ぶ)

ビルド/リリース:
  → knowledge/build-and-release.md            (プロセスを確認)

設定変更:
  → knowledge/configuration-management.md     (設定オプションを確認)
```

**12個のプロジェクト固有ドキュメント**:
1. architecture-overview.md - システム設計、コンポーネント、データフロー
2. design-decisions.md - 建築決定とその根拠
3. flask-proxy-design.md - バックエンド実装、エンドポイント
4. ui-framework-patterns.md - フロントエンド実装、HTML/CSS/JS
5. configuration-management.md - 設定、settings.ini、カスタマイズ
6. data-dragon-integration.md - アセット管理、キャッシング、言語対応
7. update-mechanism.md - 自動更新、版管理、マイグレーション
8. language-and-localization.md - 多言語対応、Data Dragon
9. build-and-release.md - ビルド、PyInstaller、CI/CD
10. cross-platform-considerations.md - Windows/Linux/macOS対応
11. performance-optimization.md - 最適化技術、計測方法
12. troubleshooting-guide.md - トラブルシューティング、診断ステップ

**参照方法**:
```markdown
[ファイル名](./path/to/knowledge/filename.md)
例: [architecture-overview.md](../../knowledge/architecture-overview.md)
```

### 2. `lol-knowledge-base/` (汎用 LoL 知識)

複数プロジェクトで再利用可能な、LoL クライアント統合の汎用知識。

**参照すべき場合**:
- API仕様を確認したい
- LoL クライアント全般の振る舞いを学ぶ
- LoL固有の概念（GameFlow、ChampSelect等）を理解する
- 設計パターンを学ぶ（汎用パターン）
- 再利用可能な知識を探している

**カテゴリ**:
- `knowledge/` - API仕様、LoL固有知識（gameflow.md, item-gold-valuation.md等）
- `playbooks/` - 実装手順、手続き的ガイド（detect-game-flow-stage.md等）
- `patterns/` - 設計パターン、アーキテクチャパターン（event-driven-state-machine.md等）
- `examples/` - 実装例（TypeScript/Python）

**参照方法**:
```markdown
[汎用知識ファイル](https://github.com/comaneci-lab/lol-knowledge-base/blob/main/knowledge/filename.md)
例: [gameflow.md](https://github.com/comaneci-lab/lol-knowledge-base/blob/main/knowledge/gameflow.md)
```

---

# Existing Knowledge First

実装や設計を提案する前に
既存知識（プロジェクト固有 + 汎用）が存在すると仮定して考える。

既存知識と矛盾しないことを優先する。

**参照順序**:
1. `lol-overlay/knowledge/` を最初に確認（プロジェクト固有）
2. 該当ファイルにない場合 → `lol-knowledge-base/` を確認（汎用）
3. 両者にない場合 → Knowledge Candidate として提案

---

# Knowledge Extraction

実装中に以下を発見した場合は
Knowledge Candidate として扱う。

- API仕様（汎用）
- undocumented endpoint（汎用）
- Riot Client挙動（汎用）
- API制約（汎用）
- 状態遷移（汎用）
- レースコンディション（汎用か固有かを判断）
- パフォーマンス改善（固有 → `knowledge/performance-optimization.md`）
- 再接続戦略（汎用/固有）
- エラーハンドリング（固有 → `knowledge/troubleshooting-guide.md`）

---

# Knowledge Candidate

以下を発見した場合は適切な Knowledge Base へ追加候補として提案する。

**LoL Overlay 固有知識**:
- プロキシ実装の最適化パターン
- Flask 設定の ベストプラクティス
- HTML/CSS/JS パフォーマンス改善
- 設定管理の工夫
- 多言語対応の実装詳細
- トラブルシューティング手順

**汎用 LoL 知識**:
- API仕様と制約
- GameFlow 状態遷移
- ChampSelect シーケンス
- Riot Client 挙動
- LoL 固有の概念（ロール、オブジェクト等）
- 設計パターン

---

# Knowledge Documentation Format

新しい Knowledge を提案する場合は以下の形式で整理する。

## Context

発見した状況

## Observation

事実

## Impact

影響範囲

## Recommendation

推奨方法

## Confidence

信頼度（Low/Medium/High）

---

# Project Specific vs Generic Rule

以下を確認してから Knowledge 化する。

**プロジェクト固有（`lol-overlay/knowledge/`）**:
- LoL Overlay のみで有効な実装
- Flask プロキシの設計/実装
- HTML/CSS/JS フレームワークの選択
- 設定/ビルド/デプロイメント

**汎用知識（`lol-knowledge-base/`）**:
- 他プロジェクトでも有効か
- LoL Client全般で有効か
- API自体の知識か
- 設計パターンとして再利用可能か

**判断例**:
- ❌ 「Flask で settings.ini を読み込む方法」→ 固有（Flask 固有実装）
- ✅ 「Data Dragon 資産のキャッシング戦略」→ 汎用候補（複数プロジェクトで使用可能）
- ✅ 「GameFlow 状態遷移」→ 汎用（LoL 固有知識）
- ❌ 「LoL Overlay で GameFlow を監視する方法」→ 固有（実装詳細）

---

# Feedback Loop

実装変更を行う場合は
Knowledge化可能な内容がないか確認する。

コード修正のみで完了しない。

**チェックリスト**:
1. 新しい実装パターンを発見したか？
2. バグ修正で得た知見はないか？
3. パフォーマンス改善の工夫はないか？
4. トラブルシューティング情報として記録すべきか？
5. 汎用知識として `lol-knowledge-base` に移動すべきか？

Knowledge候補が存在する場合は
提案と共にドキュメントを更新する。

---

# Goal

このプロジェクトの成果を
Knowledge Base へ還元すること。

新しい機能だけでなく、
新しい知識の発見も成果として扱う。

**成果指標**:
- ✅ 新機能実装
- ✅ バグ修正
- ✅ パフォーマンス改善
- ✅ **新しい知識発見**
- ✅ **Knowledge Base への還元**
