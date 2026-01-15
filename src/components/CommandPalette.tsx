import React, { useEffect, useState } from "react";
import type { CaffeineIntake } from "@/lib/caffeine";

interface Command {
  id: string;
  label: string;
  amountMg: number;
}

const PRESET_COMMANDS: Command[] = [
  { id: "espresso", label: "Espresso (80mg)", amountMg: 80 },
  { id: "monster", label: "Monster Energy (160mg)", amountMg: 160 },
  { id: "tea", label: "Tea (40mg)", amountMg: 40 }
];

export interface CommandPaletteProps {
  onCreateIntake: (intake: CaffeineIntake) => void;
}

/**
 * Cmd+K で起動する簡易コマンドパレット。
 *
 * shadcn の Command コンポーネントに近い UX を、依存を増やさず
 * 自前実装している。VSCode のコマンドパレット風に、画面中央にモーダルを
 * 表示し矢印キーでプリセットコマンドを選択できるようにしている。
 */
export const CommandPalette: React.FC<CommandPaletteProps> = ({
  onCreateIntake
}) => {
  const [open, setOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
        setSelectedIndex(0);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (!open) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1) % PRESET_COMMANDS.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) =>
          i === 0 ? PRESET_COMMANDS.length - 1 : i - 1
        );
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const cmd = PRESET_COMMANDS[selectedIndex];
        if (cmd) {
          onCreateIntake({
            id: crypto.randomUUID(),
            amountMg: cmd.amountMg,
            label: cmd.label,
            timestamp: new Date().toISOString()
          });
        }
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, selectedIndex, onCreateIntake]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-black/40 pt-24">
      <div className="w-full max-w-md rounded-lg border border-border bg-background shadow-xl">
        <div className="border-b border-border px-3 py-2 text-xs text-muted-foreground">
          コマンドパレット — ↑↓キーで選択 / Enterで実行 / Escで閉じる
        </div>
        <ul className="max-h-64 overflow-auto py-1 text-sm">
          {PRESET_COMMANDS.map((cmd, index) => (
            <li
              key={cmd.id}
              className={`cursor-pointer px-3 py-2 ${
                index === selectedIndex
                  ? "bg-primary/20 text-primary-foreground"
                  : "hover:bg-accent/40"
              }`}
            >
              {cmd.label}
            </li>
          ))}
        </ul>
        <div className="border-t border-border px-3 py-1 text-[11px] text-muted-foreground">
          ⌘K / Ctrl+K でトグル — Espresso / Monster / Tea を即時投入
        </div>
      </div>
    </div>
  );
};

