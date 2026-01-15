export interface CaffeineIntake {
  id: string;
  /**
   * ISO8601 文字列として保存する摂取時刻。
   * Date オブジェクトではなく文字列にしておくことで、
   * localStorage へのシリアライズ／デシリアライズをシンプルにする。
   */
  timestamp: string;
  /**
   * 摂取したカフェイン量 (mg)。
   * 医学文献の多くが mg 単位で半減期を議論しているため、
   * そのまま mg を単位として扱う。
   */
  amountMg: number;
  /**
   * ユーザーに表示する飲料名（例: Espresso, Monster Energy）。
   */
  label: string;
}

export interface CaffeinePoint {
  /**
   * 系列上の X 軸。現在時刻からの相対時間 (hour) ではなく、
   * 実際の Date オブジェクトを保持しておくことで、
   * 将来の集計や表示フォーマット変更の再利用性を高めている。
   */
  time: Date;
  /**
   * その時刻における体内残留カフェイン量 (mg)。
   */
  levelMg: number;
}

const HALF_LIFE_HOURS = 5;

/**
 * 単一の摂取イベントが、時刻 t にどれだけ残っているかを計算する。
 *
 * 医学的なカフェイン動態は「半減期」で表現されることが多く、
 * 半減期 T (ここでは 5h) の放射性崩壊と同じモデル:
 *   残量 = 初期量 * (1/2)^(経過時間 / T)
 * とみなせる。そのため指数関数的な減衰式を用いる。
 */
export function computeResidualFromSingleIntake(
  intake: CaffeineIntake,
  at: Date
): number {
  const intakeTime = new Date(intake.timestamp);
  const diffMs = at.getTime() - intakeTime.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffHours <= 0) {
    // 未来の時刻の摂取はまだ体内に入っていないので 0 とする。
    return 0;
  }

  const decayFactor = Math.pow(0.5, diffHours / HALF_LIFE_HOURS);
  return intake.amountMg * decayFactor;
}

/**
 * 複数の摂取イベントがある場合の、指定時刻における
 * 体内カフェイン総量を計算する。
 *
 * 総量は「各摂取の残量の線形和」で近似できるため、
 * 個別残量を単純に足し合わせている。
 */
export function computeTotalCaffeineLevel(
  intakes: CaffeineIntake[],
  at: Date
): number {
  return intakes.reduce(
    (sum, intake) => sum + computeResidualFromSingleIntake(intake, at),
    0
  );
}

export interface CaffeineSeriesOptions {
  /**
   * 何時間前からプロットを開始するか。
   * デフォルトは 24 時間前。
   */
  lookbackHours?: number;
  /**
   * 何時間先までプロットするか。
   * 未来の予測線をうっすら表示するために使用できる。
   * デフォルトは 8 時間先。
   */
  lookaheadHours?: number;
  /**
   * サンプリング間隔 (分)。
   * 解像度を上げすぎるとパフォーマンスに影響するが、
   * ここでは 30 分刻み程度が UX と性能のバランスが良い。
   */
  stepMinutes?: number;
}

/**
 * 折れ線グラフ用に、現在時刻を中心とした時系列データを生成する。
 *
 * VSCode 風ダッシュボードでは「時間の流れに沿ったデバッグログ」
 * のような見え方が重要なため、現在を基準とした前後の時間スライスを
 * 均一ステップでサンプリングしている。
 */
export function generateCaffeineSeries(
  intakes: CaffeineIntake[],
  now: Date,
  options: CaffeineSeriesOptions = {}
): CaffeinePoint[] {
  const {
    lookbackHours = 24,
    lookaheadHours = 8,
    stepMinutes = 30
  } = options;

  const totalMinutes = (lookbackHours + lookaheadHours) * 60;
  const steps = Math.floor(totalMinutes / stepMinutes);

  const result: CaffeinePoint[] = [];

  for (let i = -lookbackHours * 60; i <= lookaheadHours * 60; i += stepMinutes) {
    const t = new Date(now.getTime() + i * 60 * 1000);
    const level = computeTotalCaffeineLevel(intakes, t);
    result.push({ time: t, levelMg: level });
  }

  return result;
}

/**
 * 日付 (YYYY-MM-DD) 単位でグルーピングするためのキー生成関数。
 * later: 日次／週次統計の再利用性を高めるため独立させている。
 */
export function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

