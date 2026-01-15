import type { HTMLAttributes, ReactNode } from "react";
import React from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/**
 * VSCode のエディタペイン／パネルを意識したカード UI。
 * 角をやや丸めたフラットな枠とすることで、「コンソール」「グラフ」
 * といった論理的セクションを視覚的に分割している。
 */
export const Card: React.FC<CardProps> = ({ className = "", ...props }) => {
  return (
    <div
      className={`rounded-lg border border-border bg-card/60 shadow-sm ${className}`}
      {...props}
    />
  );
};

export const CardHeader: React.FC<{ children: ReactNode }> = ({ children }) => (
  <div className="flex items-center justify-between border-b border-border px-4 py-2">
    {children}
  </div>
);

export const CardTitle: React.FC<{ children: ReactNode }> = ({ children }) => (
  <h2 className="text-sm font-semibold tracking-tight text-muted-foreground">
    {children}
  </h2>
);

export const CardContent: React.FC<{ children: ReactNode }> = ({
  children
}) => <div className="px-4 py-3 text-sm">{children}</div>;

