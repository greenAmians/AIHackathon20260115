import type { CaffeineIntake } from "./caffeine";

const STORAGE_KEY = "caffeine-debugger-intakes";

/**
 * localStorage から摂取ログを復元する。
 *
 * バージョンアップやユーザーの手動編集による構造崩れも想定し、
 * 失敗時には安全側に倒して空配列を返すことで UX を守っている。
 */
export function loadIntakes(): CaffeineIntake[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CaffeineIntake[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((i) => ({
      ...i,
      amountMg: Number(i.amountMg)
    }));
  } catch {
    return [];
  }
}

/**
 * 摂取ログを localStorage に永続化する。
 *
 * 単純な JSON.stringify によるシリアライズを採用しているのは、
 * 他ツール（ブラウザの devtools など）からのデバッグ容易性と、
 * 今後のスキーマ拡張時の後方互換性の両立を意識しているため。
 */
export function saveIntakes(intakes: CaffeineIntake[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(intakes));
  } catch {
    // 保存に失敗しても致命的エラーにはせず、ユーザー操作を継続させる。
  }
}

