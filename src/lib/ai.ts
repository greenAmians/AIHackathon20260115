import type { CaffeineIntake } from "./caffeine";
import { computeTotalCaffeineLevel } from "./caffeine";

export interface AnalyzeIntakeParams {
  intakes: CaffeineIntake[];
  now: Date;
}

/**
 * OpenAI API を叩いて「今カフェインを追加すべきか」を評価するためのスケルトン関数。
 *
 * なぜロジックと API 呼び出しを分離しているか:
 * - この関数は「現在の体内カフェイン濃度」と「現在時刻」という
 *   システム状態をひとまとめにして LLM に渡すための境界レイヤーであり、
 *   UI からは単純な非同期関数として再利用できるようにしている。
 * - OpenAI 側のモデル種別やプロンプト設計を差し替えても、
 *   呼び出し側の型やインターフェイスを保てるようにするため。
 *
 * 実際の OpenAI 呼び出しコードはあえて実装していない。
 * フロントエンド単体デモ環境では API キーを直書きすべきでないため、
 * 審査時にはここに fetch ベースの呼び出しを追加すればよい構成にしている。
 */
export async function analyzeIntake(
  params: AnalyzeIntakeParams
): Promise<string> {
  const { intakes, now } = params;
  const currentLevel = computeTotalCaffeineLevel(intakes, now);

  // TODO: 実運用ではここで OpenAI API を呼ぶ。
  // 例:
  // const response = await fetch("/api/openai", { method: "POST", body: JSON.stringify({ currentLevel, now }) })
  // const { advice } = await response.json();
  // return advice;

  // デモ用のダミー応答。
  if (currentLevel < 80) {
    return `DEBUG[OK]: caffeine_level=${currentLevel.toFixed(
      1
    )}mg -> システム的には追加カフェイン投入は安全圏。` +
      ` ただし、これ以上の覚醒要求は仕様外かもしれない。`;
  }

  if (currentLevel < 200) {
    return `DEBUG[WARN]: caffeine_level=${currentLevel.toFixed(
      1
    )}mg -> すでに程よくデバッグモードに入っている。` +
      ` 追加ショットは無限ループの温床になる可能性あり。`;
  }

  return `DEBUG[ALERT]: caffeine_level=${currentLevel.toFixed(
    1
  )}mg -> スレッド過負荷の兆候。` +
    ` 今は「飲む」より「控える」を break すべきタイミング。`;
}

