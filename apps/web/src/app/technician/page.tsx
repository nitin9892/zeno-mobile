import Link from "next/link";
import { ClipboardList, Wrench } from "lucide-react";
import { requirePortalAccess } from "@/lib/auth/dal";
import { getTechnicianJobs } from "@/features/repairs/queries";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatCard,
  buttonVariants,
} from "@platform/ui";

export const dynamic = "force-dynamic";

export default async function TechnicianDashboardPage() {
  const viewer = await requirePortalAccess("technician");
  const jobs = await getTechnicianJobs(viewer.activeBranch?.branchId ?? null);

  const awaitingDiagnosis = jobs.filter((j) =>
    ["device_received", "under_diagnosis"].includes(j.status)
  ).length;
  const activeBench = jobs.filter((j) => j.status === "repair_in_progress").length;
  const submittedQc = jobs.filter((j) => j.status === "quality_check").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Technician Workbench</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Job-scoped bench queue for {viewer.activeBranch?.branchName ?? "assigned branch"}. Access strictly limited to your assigned devices, diagnostics, parts requests, and inspection photos.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Awaiting Diagnosis" value={String(awaitingDiagnosis)} />
        <StatCard label="Active Bench Repairs" value={String(activeBench)} />
        <StatCard label="In Quality Check" value={String(submittedQc)} />
      </div>

      <Card>
        <CardHeader>
          <ClipboardList className="h-5 w-5 text-[var(--accent-champagne)]" aria-hidden="true" />
          <CardTitle className="mt-2">Assigned Repair Jobs ({jobs.length})</CardTitle>
          <CardDescription>
            Record technical findings, request spare parts, upload private inspection photos, and submit completed work for branch quality inspection.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {jobs.slice(0, 4).map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3"
            >
              <div>
                <p className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {job.repairCode} · {job.deviceBrand} {job.deviceModel}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">{job.issueCategory}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="champagne" className="capitalize">
                  {job.status.replace(/_/g, " ")}
                </Badge>
                <Link
                  href={`/technician/job/${job.id}`}
                  className={buttonVariants({ variant: "signal", size: "sm" })}
                >
                  Open Job
                </Link>
              </div>
            </div>
          ))}

          <div className="pt-2">
            <Link href="/technician/jobs" className={buttonVariants({ variant: "primary", size: "md" })}>
              <Wrench className="h-4 w-4" aria-hidden="true" />
              View All Assigned Jobs ({jobs.length})
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
