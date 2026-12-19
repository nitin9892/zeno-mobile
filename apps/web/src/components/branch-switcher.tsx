"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { MapPin } from "lucide-react";
import { switchActiveBranchAction } from "@/lib/auth/actions";
import type { BranchMembershipContext } from "@/lib/auth/dal";
import { Select } from "@platform/ui";

export function BranchSwitcher({
  branches,
  activeBranchId,
}: {
  branches: BranchMembershipContext[];
  activeBranchId: string | null;
}) {
  const pathname = usePathname();
  const [pending, startTransition] = React.useTransition();

  if (branches.length === 0) return null;

  if (branches.length === 1) {
    const only = branches[0]!;
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]">
        <MapPin className="h-3.5 w-3.5 text-[var(--accent-champagne)]" aria-hidden="true" />
        <span>{only.branchCode}</span>
        <span className="hidden text-[var(--text-muted)] sm:inline">· {only.city}</span>
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-champagne)]" aria-hidden="true" />
      <Select
        aria-label="Active branch"
        value={activeBranchId ?? branches[0]!.branchId}
        disabled={pending}
        onChange={(e) => {
          const branchId = e.target.value;
          startTransition(async () => {
            await switchActiveBranchAction(branchId, pathname);
          });
        }}
        className="h-9 min-h-[36px] max-w-[210px] py-1 text-xs"
      >
        {branches.map((b) => (
          <option key={b.branchId} value={b.branchId}>
            {b.branchCode} — {b.branchName}
          </option>
        ))}
      </Select>
    </div>
  );
}
