import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePortalAccess } from "@/lib/auth/dal";
import { getTechnicianSingleJob } from "@/features/repairs/queries";
import { Alert, Badge, Card, CardContent, buttonVariants } from "@platform/ui";
import { TechnicianBenchWorkspace } from "./bench-workspace";

export const dynamic = "force-dynamic";

export default async function TechnicianJobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePortalAccess("technician");
  const { id } = await params;
  const { job, branchParts } = await getTechnicianSingleJob(id);

  if (!job) {
    return (
      <div className="space-y-4">
        <Alert variant="danger">
          Repair ticket not found or not assigned to your technician account.
        </Alert>
        <Link href="/technician/jobs" className={buttonVariants({ variant: "outline", size: "md" })}>
          ← Back to Assigned Jobs
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/technician/jobs" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Assigned Jobs
        </Link>
        <Badge variant="champagne" className="capitalize">
          {job.status.replace(/_/g, " ")}
        </Badge>
      </div>

      <Card>
        <CardContent className="space-y-2 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-2xl font-semibold">{job.repairCode}</h1>
            <Badge variant="outline" className="font-mono">
              {job.branchCode}
            </Badge>
            {job.hasApprovedQuote ? (
              <Badge variant="success">Quote Approved</Badge>
            ) : (
              <Badge variant="warning">Awaiting Quote Approval</Badge>
            )}
          </div>
          <p className="text-base font-medium text-[var(--text-primary)]">
            {job.deviceBrand} {job.deviceModel}
            {job.deviceColor ? ` · ${job.deviceColor}` : ""}
            {job.imeiLast4 ? ` · IMEI ••${job.imeiLast4}` : ""}
          </p>
          <p className="text-sm text-[var(--text-secondary)]">
            <strong>{job.issueCategory}:</strong> {job.reportedIssue}
          </p>
          {job.intakeConditionNotes ? (
            <p className="text-xs text-[var(--text-muted)]">
              Intake condition: {job.intakeConditionNotes}
              {job.accessoriesLeft.length > 0
                ? ` · Accessories left: ${job.accessoriesLeft.join(", ")}`
                : ""}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <TechnicianBenchWorkspace job={job} branchParts={branchParts} />
    </div>
  );
}
