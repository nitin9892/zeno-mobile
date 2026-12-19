import Link from "next/link";
import { ClipboardCheck, Wrench } from "lucide-react";
import { requirePortalAccess } from "@/lib/auth/dal";
import { getTechnicianJobs } from "@/features/repairs/queries";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  buttonVariants,
} from "@platform/ui";

export const dynamic = "force-dynamic";

export default async function TechnicianJobsListPage() {
  const viewer = await requirePortalAccess("technician");
  const jobs = await getTechnicianJobs(viewer.activeBranch?.branchId ?? null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Assigned Repair Jobs</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Showing only repair tickets explicitly assigned to your technician account at {viewer.activeBranch?.branchName ?? "assigned branches"}.
        </p>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-8 w-8" />}
          title="No repairs assigned right now"
          description="Branch staff or managers will assign incoming diagnostic and approved repair tickets to your queue."
        />
      ) : (
        <div className="grid gap-4">
          {jobs.map((job) => (
            <Card key={job.id}>
              <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                      {job.repairCode}
                    </span>
                    <Badge variant="outline" className="font-mono">
                      {job.branchCode}
                    </Badge>
                    <Badge
                      variant={
                        job.status === "repair_in_progress"
                          ? "signal"
                          : job.status === "ready_for_pickup" || job.status === "delivered"
                            ? "success"
                            : "champagne"
                      }
                      className="capitalize"
                    >
                      {job.status.replace(/_/g, " ")}
                    </Badge>
                    {job.hasApprovedQuote ? (
                      <Badge variant="success">Quote Approved</Badge>
                    ) : (
                      <Badge variant="warning">Pending Quote Decision</Badge>
                    )}
                  </div>

                  <p className="text-base font-medium text-[var(--text-primary)]">
                    {job.deviceBrand} {job.deviceModel}
                    {job.deviceColor ? ` · ${job.deviceColor}` : ""}
                    {job.imeiLast4 ? ` · IMEI ••${job.imeiLast4}` : ""}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    <strong>{job.issueCategory}:</strong> {job.reportedIssue}
                  </p>
                  {job.intakeConditionNotes ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      Intake: {job.intakeConditionNotes}
                    </p>
                  ) : null}
                </div>

                <Link
                  href={`/technician/job/${job.id}`}
                  className={buttonVariants({ variant: "signal", size: "md", className: "shrink-0" })}
                >
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                  Open Workspace
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
