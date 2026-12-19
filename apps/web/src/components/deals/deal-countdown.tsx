"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

function computeRemaining(targetIso: string, nowMs: number) {
  const diffMs = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { totalSeconds, days, hours, minutes, seconds };
}

/**
 * Purely visual countdown indicator for active deal campaigns.
 * Actual price and window eligibility are validated strictly server-side in PostgreSQL.
 */
export function DealCountdown({ endsAt }: { endsAt: string }) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const sync = () => setNowMs(Date.now());
    const t0 = window.setTimeout(sync, 0);
    const interval = window.setInterval(sync, 1000);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(interval);
    };
  }, [endsAt]);

  if (nowMs == null) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-secondary)]">
        <Clock className="h-3.5 w-3.5 text-[var(--accent-signal)]" />
        Ends {new Date(endsAt).toLocaleString("en-IN")}
      </span>
    );
  }

  const r = computeRemaining(endsAt, nowMs);
  if (r.totalSeconds <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#dc2626]">
        <Clock className="h-3.5 w-3.5" />
        Window Closed
      </span>
    );
  }

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
      <Clock className="h-3.5 w-3.5 text-[var(--accent-signal)]" />
      {r.days > 0 ? `${r.days}d ` : ""}
      {pad(r.hours)}h : {pad(r.minutes)}m : {pad(r.seconds)}s left
    </span>
  );
}
