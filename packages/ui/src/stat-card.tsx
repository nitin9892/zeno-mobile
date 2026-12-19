import * as React from "react";
import { Card } from "./card";
import { cn } from "./utils";

export interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ReactNode;
  highlight?: "default" | "champagne" | "signal";
  className?: string;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  highlight = "default",
  className,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        "p-5",
        highlight === "champagne" && "border-[var(--accent-champagne)]/45",
        highlight === "signal" && "border-[var(--accent-signal)]/40",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium tracking-wider text-[var(--text-muted)] uppercase">
          {label}
        </span>
        {icon ? <span className="text-[var(--accent-champagne)]">{icon}</span> : null}
      </div>
      <div className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
        {value}
      </div>
      {hint ? <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{hint}</p> : null}
    </Card>
  );
}
