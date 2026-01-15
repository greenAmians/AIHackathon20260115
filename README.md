# Caffeine Debugger

エンジニア向けのカフェイン摂取管理ダッシュボード。体内カフェイン濃度を可視化し、AI診断で最適な摂取タイミングを提案します。

## 特徴

- 📊 **体内カフェイン濃度の可視化**: 半減期5時間の指数減衰モデルに基づくリアルタイムグラフ
- 🤖 **AI診断機能**: OpenAI API を使用したパーソナライズされた摂取アドバイス
- 💾 **データ永続化**: localStorage による摂取履歴の保存
- ⌨️ **コマンドパレット**: Cmd+K / Ctrl+K で素早くログ追加
- 🎨 **VSCode風UI**: ダークモード対応のエンジニア向けデザイン

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. OpenAI API キーの設定（オプション）

AI診断機能を使用する場合は、OpenAI API キーを設定してください。

1. `.env.example` を `.env` にコピー
2. `.env` ファイルを開き、`VITE_OPENAI_API_KEY` に実際の API キーを設定

```bash
cp .env.example .env
# .env ファイルを編集して API キーを設定
```

**API キーの取得方法:**
1. https://platform.openai.com/api-keys にアクセス
2. アカウントを作成またはログイン
3. "Create new secret key" をクリック
4. 生成されたキーをコピー

**注意:** API キーが設定されていない場合、モック応答が返されます。

### 3. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで http://localhost:5173 にアクセスしてください。

## 使い方

### カフェイン摂取ログの追加

1. **ml入力方式（推奨）**:
   - 「飲み物の種類」を選択（例: ドリップコーヒー）
   - 「量 (ml)」に ml 数を入力
   - カフェイン量が自動計算されます

2. **手動入力方式**:
   - 「飲み物の種類」で「手動入力（ml計算なし）」を選択
   - 「カフェイン量 (mg)」に直接入力

3. **コマンドパレット**:
   - `Cmd+K` (Mac) または `Ctrl+K` (Windows) を押す
   - エスプレッソ、モンスターエナジー、紅茶を素早く追加

### AI診断機能

1. 「AI診断を実行」ボタンをクリック
2. 現在のカフェイン濃度と摂取履歴を基に、AI が診断結果を表示
3. デバッグログ風の形式で「今飲むべきか控えるべきか」をアドバイス

## 技術スタック

- **フレームワーク**: React 18.3.1 + TypeScript 5.6.3
- **ビルドツール**: Vite 6.0.1
- **UI**: shadcn/ui (ダークモード) + Tailwind CSS
- **グラフ**: Recharts 2.12.7
- **AI**: OpenAI API (gpt-4o-mini)
- **ストレージ**: localStorage API

## プロジェクト構造

```
src/
├── App.tsx                 # メインコンポーネント
├── components/
│   ├── CommandPalette.tsx  # コマンドパレット
│   └── ui/                 # UIコンポーネント
├── lib/
│   ├── ai.ts              # OpenAI API 実装
│   ├── caffeine.ts         # カフェイン計算ロジック
│   └── storage.ts          # localStorage 実装
└── main.tsx               # エントリーポイント
```

## ビルド

```bash
npm run build
```

ビルド成果物は `dist` ディレクトリに出力されます。

## ライセンス

MIT

## 注意事項

- OpenAI API を使用する場合、API キーの管理に注意してください
- `.env` ファイルは Git にコミットされません（`.gitignore` に含まれています）
- 本番環境では環境変数として API キーを設定してください
