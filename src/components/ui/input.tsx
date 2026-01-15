import type { InputHTMLAttributes } from "react";
import React from "react";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

/**
 * VSCode の検索バー風のフラットなテキストフィールド。
 * 余白をやや狭くし、モニタ上の情報密度を高めることで
 * 「ダッシュボード」らしい詰まった情報表示を意識している。
 */
export const Input: React.FC<InputProps> = ({ className = "", ...props }) => {
  return (
    <input
      className={`flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className}`}
      {...props}
    />
  );
};

