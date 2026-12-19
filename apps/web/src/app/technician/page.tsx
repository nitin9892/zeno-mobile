import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle, buttonVariants } from "@platform/ui";

export default function TechnicianDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Technician Workbench</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Focused job-scoped bench workspace. Only assigned repair jobs, diagnostics, parts requests, and repair photos are accessible here.
        </p>
      </div>
      <Card>
        <CardHeader>
          <ClipboardList className="h-5 w-5 text-[var(--accent-champagne)]" aria-hidden="true" />
          <CardTitle className="mt-2">Assigned Repair Queue</CardTitle>
          <CardDescription>
            Live assigned repair tickets connect in Stage 6 once Repair Management and RLS job scoping are active.
          </CardDescription>
          <div className="pt-3">
            <Link href="/technician/jobs" className={buttonVariants({ variant: "primary", size: "lg" })}>
              View Assigned Jobs
            </Link>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
