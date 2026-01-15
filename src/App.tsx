import React, { useEffect, useMemo, useState } from "react";
import {
  type CaffeineIntake,
  computeTotalCaffeineLevel,
  generateCaffeineSeries,
  toDateKey
} from "./lib/caffeine";
import { loadIntakes, saveIntakes } from "./lib/storage";
import { analyzeIntake } from "./lib/ai";
import { CommandPalette } from "./components/CommandPalette";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

interface SeriesPoint {
  time: Date;
  levelMg: number;
}

/**
 * 飲み物の種類と100mlあたりのカフェイン含有量（mg）のマッピング。
 * 一般的な値を使用しているが、ブランドや抽出方法により変動する。
 */
const BEVERAGE_CAFFEINE_MG_PER_100ML: Record<string, number> = {
  espresso: 220, // エスプレッソ（濃い）
  drip: 80, // ドリップコーヒー
  instant: 40, // インスタントコーヒー
  americano: 50, // アメリカンコーヒー
  blackTea: 25, // 紅茶
  greenTea: 15, // 緑茶
  energyDrink: 35, // エナジードリンク
  cola: 10, // コーラ
  manual: 0 // 手動入力（計算しない）
};

const BEVERAGE_LABELS: Record<string, string> = {
  espresso: "エスプレッソ",
  drip: "ドリップコーヒー",
  instant: "インスタントコーヒー",
  americano: "アメリカンコーヒー",
  blackTea: "紅茶",
  greenTea: "緑茶",
  energyDrink: "エナジードリンク",
  cola: "コーラ",
  manual: "手動入力（ml計算なし）"
};

/**
 * 現在日時を datetime-local 入力フィールド用の形式（YYYY-MM-DDTHH:mm）に変換する。
 * ローカルタイムゾーンで表示されるようにするため、UTCではなくローカル時刻を使用する。
 */
const getCurrentDateTimeLocal = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

export const App: React.FC = () => {
  const [intakes, setIntakes] = useState<CaffeineIntake[]>([]);
  const [now, setNow] = useState<Date>(new Date());
  const [amountInput, setAmountInput] = useState<string>("80");
  const [beverageType, setBeverageType] = useState<string>("manual");
  const [mlInput, setMlInput] = useState<string>("");
  const [timeInput, setTimeInput] = useState<string>(getCurrentDateTimeLocal());
  const [aiAdvice, setAiAdvice] = useState<string>("");
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    setIntakes(loadIntakes());
  }, []);

  useEffect(() => {
    saveIntakes(intakes);
  }, [intakes]);

  useEffect(() => {
    const id = setInterval(() => {
      const newNow = new Date();
      setNow(newNow);
      // 時刻が更新されたら、入力フィールドが空の場合は現在時刻に更新
      if (!timeInput || timeInput === "") {
        setTimeInput(getCurrentDateTimeLocal());
      }
    }, 60 * 1000);
    return () => clearInterval(id);
  }, [timeInput]);

  const series: SeriesPoint[] = useMemo(
    () => generateCaffeineSeries(intakes, now),
    [intakes, now]
  );

  const currentLevel = useMemo(
    () => computeTotalCaffeineLevel(intakes, now),
    [intakes, now]
  );

  const dailyStats = useMemo(() => {
    const perDay: Record<string, number> = {};
    intakes.forEach((i) => {
      const key = toDateKey(new Date(i.timestamp));
      perDay[key] = (perDay[key] ?? 0) + i.amountMg;
    });

    const todayKey = toDateKey(now);
    const today = perDay[todayKey] ?? 0;

    const last7Keys: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      last7Keys.push(toDateKey(d));
    }
    const weeklyTotal = last7Keys.reduce(
      (sum, k) => sum + (perDay[k] ?? 0),
      0
    );
    const weeklyAvg = weeklyTotal / 7;

    return { today, weeklyTotal, weeklyAvg };
  }, [intakes, now]);

  const seriesForChart = series.map((p) => ({
    timeLabel: p.time.getHours().toString().padStart(2, "0") + ":" +
      p.time.getMinutes().toString().padStart(2, "0"),
    levelMg: Number(p.levelMg.toFixed(1))
  }));

  const handleAddIntake = (intake: CaffeineIntake) => {
    setIntakes((prev) => [...prev, intake].sort((a, b) =>
      a.timestamp.localeCompare(b.timestamp)
    ));
  };

  /**
   * ml入力に基づいてカフェイン量を自動計算する。
   * 飲み物の種類が「手動入力」の場合は計算しない。
   */
  const calculateCaffeineFromMl = (ml: number, type: string): number => {
    if (type === "manual" || !BEVERAGE_CAFFEINE_MG_PER_100ML[type]) {
      return 0;
    }
    const mgPer100ml = BEVERAGE_CAFFEINE_MG_PER_100ML[type];
    return Math.round((ml / 100) * mgPer100ml);
  };

  /**
   * ml入力が変更されたときにカフェイン量を自動計算して入力フィールドに反映する。
   */
  useEffect(() => {
    if (beverageType !== "manual" && mlInput) {
      const ml = Number(mlInput);
      if (ml > 0 && Number.isFinite(ml)) {
        const calculated = calculateCaffeineFromMl(ml, beverageType);
        if (calculated > 0) {
          setAmountInput(calculated.toString());
        }
      }
    }
  }, [mlInput, beverageType]);

  const handleManualAdd = () => {
    const amount = Number(amountInput);
    if (!amount || !Number.isFinite(amount) || amount <= 0) return;

    const timestamp = timeInput
      ? new Date(timeInput).toISOString()
      : new Date().toISOString();

    const label = beverageType !== "manual" && mlInput
      ? `${BEVERAGE_LABELS[beverageType]} ${mlInput}ml`
      : "手動入力";

    handleAddIntake({
      id: crypto.randomUUID(),
      amountMg: amount,
      label,
      timestamp
    });

    // 入力フィールドをリセット（時刻は現在時刻にリセット）
    setMlInput("");
    setAmountInput("");
    setBeverageType("manual");
    setTimeInput(getCurrentDateTimeLocal());
  };

  const handleAskAi = async () => {
    setAiLoading(true);
    try {
      const advice = await analyzeIntake({ intakes, now });
      setAiAdvice(advice);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <CommandPalette onCreateIntake={handleAddIntake} />
      <header className="flex items-center justify-between border-b border-border bg-[radial-gradient(circle_at_top,_#1f2937,_#020617)] px-6 py-3">
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded-sm bg-emerald-400" />
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-300">
              Caffeine Debugger
            </div>
            <div className="text-[11px] text-muted-foreground">
              体内カフェイン濃度を可視化するデバッグダッシュボード
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
          <span>⌘K / Ctrl+K — コマンドパレット</span>
          <span>
            {now.toLocaleString(undefined, {
              hour12: false,
              month: "2-digit",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit"
            })}
          </span>
        </div>
      </header>

      <main className="flex flex-1 gap-4 overflow-hidden px-4 py-3">
        <section className="flex w-[320px] flex-shrink-0 flex-col gap-3">
          <Card>
            <CardHeader>
              <CardTitle>カフェイン摂取ログ入力</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">
                    飲み物の種類
                  </span>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    value={beverageType}
                    onChange={(e) => {
                      setBeverageType(e.target.value);
                      if (e.target.value === "manual") {
                        setMlInput("");
                      }
                    }}
                  >
                    {Object.entries(BEVERAGE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                {beverageType !== "manual" && (
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-muted-foreground">
                      量 (ml)
                    </span>
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      placeholder="例: 200"
                      value={mlInput}
                      onChange={(e) => setMlInput(e.target.value)}
                    />
                    {mlInput && Number(mlInput) > 0 && (
                      <span className="text-[10px] text-emerald-400">
                        → 約 {calculateCaffeineFromMl(Number(mlInput), beverageType)} mg のカフェイン
                      </span>
                    )}
                  </label>
                )}
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">
                    カフェイン量 (mg) {beverageType !== "manual" && mlInput && "(自動計算済み)"}
                  </span>
                  <Input
                    type="number"
                    min={0}
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    disabled={beverageType !== "manual" && !!mlInput}
                    className={beverageType !== "manual" && mlInput ? "opacity-60" : ""}
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">
                    摂取時刻（過去の時間も選択可能）
                  </span>
                  <Input
                    type="datetime-local"
                    value={timeInput}
                    onChange={(e) => setTimeInput(e.target.value)}
                    max={getCurrentDateTimeLocal()}
                  />
                  <span className="text-[10px] text-muted-foreground">
                    カレンダーアイコンをクリックして日時を選択できます
                  </span>
                </label>
                <Button className="w-full" onClick={handleManualAdd}>
                  ログを追加
                </Button>
                <div className="rounded-md border border-dashed border-border bg-muted/40 p-2 text-[11px] text-muted-foreground">
                  プリセットを素早く追加するには
                  <span className="mx-1 rounded border border-border bg-background px-1 py-0.5">
                    ⌘K / Ctrl+K
                  </span>
                  を押してコマンドパレットを開きます。
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>統計情報（日次・週次）</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-border/40">
                  <span className="text-muted-foreground">現在の体内濃度</span>
                  <span className="font-mono font-semibold text-emerald-400">
                    {currentLevel.toFixed(1)} mg
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">今日の摂取量</span>
                  <span className="font-mono">{dailyStats.today} mg</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">
                    過去7日間の合計
                  </span>
                  <span className="font-mono">
                    {dailyStats.weeklyTotal.toFixed(0)} mg
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">
                    過去7日間の1日平均
                  </span>
                  <span className="font-mono">
                    {dailyStats.weeklyAvg.toFixed(1)} mg
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="flex-1 min-h-0">
            <CardHeader>
              <CardTitle>摂取履歴</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-full overflow-auto text-xs">
                {intakes.length === 0 ? (
                  <div className="text-muted-foreground text-center py-4">
                    まだログがありません。<br />
                    ⌘K / Ctrl+K でエスプレッソを追加してみましょう。
                  </div>
                ) : (
                  <ul className="space-y-1">
                    {[...intakes]
                      .sort((a, b) =>
                        a.timestamp.localeCompare(b.timestamp)
                      )
                      .map((i) => {
                        const d = new Date(i.timestamp);
                        return (
                          <li
                            key={i.id}
                            className="flex items-center justify-between rounded border border-border/60 bg-background/60 px-2 py-1"
                          >
                            <div>
                              <div className="font-mono text-[11px]">
                                {d.toLocaleString(undefined, {
                                  month: "2-digit",
                                  day: "2-digit",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  hour12: false
                                })}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {i.label}
                              </div>
                            </div>
                            <div className="font-mono text-[11px]">
                              {i.amountMg} mg
                            </div>
                          </li>
                        );
                      })}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="flex min-w-0 flex-1 flex-col gap-3">
          <Card className="flex-1 min-h-0">
            <CardHeader>
              <CardTitle>体内カフェイン濃度の推移グラフ</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-2 text-xs text-muted-foreground">
                過去24時間から未来8時間までの体内カフェイン濃度を表示します。
                カフェインは半減期5時間で指数関数的に減衰します。
              </div>
              <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={seriesForChart}>
                    <XAxis
                      dataKey="timeLabel"
                      tick={{ fontSize: 10, fill: "#9ca3af" }}
                      stroke="#4b5563"
                      label={{ value: "時刻", position: "insideBottom", offset: -5, style: { fill: "#9ca3af", fontSize: 11 } }}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#9ca3af" }}
                      stroke="#4b5563"
                      width={50}
                      label={{ value: "濃度 (mg)", angle: -90, position: "insideLeft", style: { fill: "#9ca3af", fontSize: 11 } }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#020617",
                        borderRadius: 6,
                        border: "1px solid #374151",
                        fontSize: 11,
                        color: "#e5e7eb"
                      }}
                      formatter={(value: number) => [`${value.toFixed(1)} mg`, "体内濃度"]}
                      labelFormatter={(label) => `時刻: ${label}`}
                    />
                    <Line
                      type="monotone"
                      dataKey="levelMg"
                      stroke="#22c55e"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                      name="体内カフェイン濃度"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 rounded-md bg-muted/30 p-2 text-[11px] text-muted-foreground">
                <div className="font-semibold mb-1 text-foreground/80">計算式について</div>
                体内残留濃度は半減期 5時間の指数減衰モデル
                <span className="font-mono mx-1">C(t) = C₀ × (1/2)^(t/5)</span>
                に基づきシミュレーションしています。
                <br />
                <span className="text-[10px] mt-1 block">
                  ※ C₀: 初期摂取量、t: 経過時間（時間）、複数の摂取は線形和で計算
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>AI診断 — 摂取アドバイス</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-3 text-xs text-muted-foreground">
                現在のカフェイン濃度と現在時刻をもとに、
                「今飲むべきか控えるべきか」をデバッグログ風に診断します。
                <br />
                <span className="text-[10px] text-emerald-400/80">
                  ※ 現在はモックモードで動作しています（ローカル診断ロジック）
                </span>
              </div>
              <div className="flex items-center justify-end gap-2 mb-3">
                <Button
                  variant="outline"
                  onClick={handleAskAi}
                  disabled={aiLoading}
                >
                  {aiLoading ? "AI分析中..." : "AI診断を実行"}
                </Button>
              </div>
              <div className="rounded-md border border-border bg-background/80 p-3 font-mono text-[11px] leading-relaxed text-emerald-300 min-h-[60px]">
                {aiAdvice || "// 診断を待機中... 上記のボタンをクリックしてください。"}
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
};

