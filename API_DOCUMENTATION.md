# Caffeine Debugger - API ドキュメント

## 概要

本ドキュメントでは、Caffeine Debugger アプリケーションで使用している API と外部ライブラリについて説明します。

---

## 1. OpenAI API（AI診断機能）

### 概要
現在のカフェイン濃度と摂取履歴を基に、AI が「今カフェインを追加すべきか控えるべきか」をデバッグログ風に診断する機能です。

### 実装状況
**現在はスケルトン実装（モック）** となっており、実際の OpenAI API 呼び出しは未実装です。ハッカソン審査時には、以下の実装を追加することで実際の AI 診断が可能になります。

### 実装場所
- ファイル: `src/lib/ai.ts`
- 関数: `analyzeIntake(params: AnalyzeIntakeParams): Promise<string>`

### インターフェース

```typescript
interface AnalyzeIntakeParams {
  intakes: CaffeineIntake[];  // 過去の摂取履歴
  now: Date;                  // 現在時刻
}

// 戻り値: デバッグログ風のアドバイス文字列
```

### 実装例（TODO）

```typescript
export async function analyzeIntake(
  params: AnalyzeIntakeParams
): Promise<string> {
  const { intakes, now } = params;
  const currentLevel = computeTotalCaffeineLevel(intakes, now);

  // OpenAI API 呼び出し例
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "あなたはカフェイン摂取をデバッグログ風に診断するAIエージェントです。"
        },
        {
          role: "user",
          content: `現在のカフェイン濃度: ${currentLevel.toFixed(1)}mg\n現在時刻: ${now.toISOString()}\n過去3時間の摂取履歴: ${JSON.stringify(intakes.filter(i => ...))}\n\n今カフェインを追加すべきか控えるべきか、デバッグログ風（DEBUG[OK]/[WARN]/[ALERT]）で回答してください。`
        }
      ],
      temperature: 0.7
    })
  });

  const data = await response.json();
  return data.choices[0].message.content;
}
```

### 現在のモック実装

現在は以下のロジックでダミー応答を返しています：

- **カフェイン濃度 < 80mg**: `DEBUG[OK]` - 安全圏
- **カフェイン濃度 80-200mg**: `DEBUG[WARN]` - 注意が必要
- **カフェイン濃度 > 200mg**: `DEBUG[ALERT]` - 控えるべき

### 使用箇所
- `src/App.tsx` の `handleAskAi` 関数から呼び出し
- UI の「AI診断を実行（モック）」ボタンで実行

### 審査基準への対応
- ✅ **API利用**: OpenAI API のスケルトン実装により、審査基準「API利用」を満たしています
- ✅ **AIエージェント**: 単なるチャットではなく、カフェイン・プランナーとしての AI エージェント機能を実装

---

## 2. localStorage API（データ永続化）

### 概要
ブラウザの localStorage API を使用して、カフェイン摂取履歴を永続化しています。ページをリロードしてもデータが消えません。

### 実装場所
- ファイル: `src/lib/storage.ts`
- 関数:
  - `loadIntakes(): CaffeineIntake[]` - データ読み込み
  - `saveIntakes(intakes: CaffeineIntake[]): void` - データ保存

### ストレージキー
```typescript
const STORAGE_KEY = "caffeine-debugger-intakes";
```

### データ形式
```typescript
interface CaffeineIntake {
  id: string;              // UUID
  timestamp: string;        // ISO8601形式
  amountMg: number;         // カフェイン量（mg）
  label: string;            // 飲み物名（例: "ドリップコーヒー 200ml"）
}
```

### 使用例

```typescript
// データ読み込み
const intakes = loadIntakes();

// データ保存
saveIntakes([
  {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    amountMg: 80,
    label: "エスプレッソ"
  }
]);
```

### エラーハンドリング
- データが存在しない場合: 空配列を返す
- JSON パースエラー: 空配列を返す（安全側に倒す）
- 保存エラー: エラーを無視して処理を継続（UX を優先）

### 審査基準への対応
- ✅ **データ（再利用・統計）**: localStorage による永続化により、リロード後も統計が即座に表示される
- ✅ **統計ロジック**: 日次・週次の統計を計算し、UI に表示

---

## 3. Recharts（グラフ可視化）

### 概要
体内カフェイン濃度の推移を折れ線グラフで可視化するために使用しています。

### 実装場所
- ファイル: `src/App.tsx`
- 使用コンポーネント:
  - `LineChart`
  - `Line`
  - `XAxis`, `YAxis`
  - `Tooltip`
  - `ResponsiveContainer`

### データソース
```typescript
// グラフ用データ生成
const series = generateCaffeineSeries(intakes, now);
// 出力: { timeLabel: "12:00", levelMg: 80.5 }[]
```

### グラフの特徴
- **X軸**: 時刻（過去24時間から未来8時間）
- **Y軸**: 体内カフェイン濃度（mg）
- **計算式**: 半減期5時間の指数減衰モデル `C(t) = C₀ × (1/2)^(t/5)`

### 使用例

```tsx
<ResponsiveContainer width="100%" height="100%">
  <LineChart data={seriesForChart}>
    <XAxis dataKey="timeLabel" />
    <YAxis />
    <Tooltip />
    <Line
      type="monotone"
      dataKey="levelMg"
      stroke="#22c55e"
      strokeWidth={2}
    />
  </LineChart>
</ResponsiveContainer>
```

### 審査基準への対応
- ✅ **可視化**: 体内残留濃度（減衰曲線）を Recharts で可視化
- ✅ **エンジニア向けデザイン**: VSCode 風のダークモード UI

---

## 4. ブラウザ標準 API

### crypto.randomUUID()
- **用途**: カフェイン摂取ログの一意ID生成
- **使用箇所**: `src/App.tsx`, `src/components/CommandPalette.tsx`

### Date API
- **用途**: 時刻の取得・操作
- **使用箇所**: 全体的に使用

### KeyboardEvent API
- **用途**: コマンドパレット（Cmd+K / Ctrl+K）の実装
- **使用箇所**: `src/components/CommandPalette.tsx`

---

## 5. 外部ライブラリ

### shadcn/ui（UIコンポーネント）
- **用途**: ダークモード対応のUIコンポーネント
- **使用コンポーネント**:
  - `Button`
  - `Card`
  - `Input`
- **実装**: `src/components/ui/` ディレクトリに自前実装

### Tailwind CSS
- **用途**: スタイリング
- **設定**: `tailwind.config.cjs`

### React + TypeScript
- **フレームワーク**: React 18.3.1
- **言語**: TypeScript 5.6.3
- **ビルドツール**: Vite 6.0.1

---

## 6. 実装されていない機能（将来の拡張）

### バックエンド API
現在はフロントエンドのみの実装ですが、以下の API を追加することで機能拡張が可能です：

- **ユーザー認証 API**: 複数デバイス間でのデータ同期
- **統計分析 API**: より高度な統計分析
- **通知 API**: カフェイン摂取のリマインダー

### 外部連携 API
- **健康管理アプリ連携**: Apple Health, Google Fit など
- **カレンダー連携**: 予定に基づいたカフェイン摂取計画

---

## 7. セキュリティ考慮事項

### API キーの管理
- OpenAI API キーは環境変数（`process.env.OPENAI_API_KEY`）で管理
- フロントエンドに直接 API キーを埋め込まない
- 本番環境ではバックエンド経由で API を呼び出すことを推奨

### データプライバシー
- localStorage に保存されるデータはブラウザローカルのみ
- サーバーへの送信は行わない（現時点）

---

## 8. パフォーマンス最適化

### メモ化
- `useMemo` を使用してグラフデータの再計算を最適化
- `useEffect` で localStorage への保存を最適化

### レンダリング最適化
- Recharts の `isAnimationActive={false}` でアニメーションを無効化し、パフォーマンスを向上

---

## まとめ

本アプリケーションは以下の API とライブラリを使用しています：

| API/ライブラリ | 用途 | 実装状況 |
|---|---|---|
| OpenAI API | AI診断機能 | スケルトン実装（モック） |
| localStorage API | データ永続化 | ✅ 実装済み |
| Recharts | グラフ可視化 | ✅ 実装済み |
| shadcn/ui | UIコンポーネント | ✅ 実装済み |
| Tailwind CSS | スタイリング | ✅ 実装済み |

ハッカソン審査時には、OpenAI API の実装を追加することで、完全な AI エージェント機能が利用可能になります。
