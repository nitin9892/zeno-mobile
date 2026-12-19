import { TrackRepairClient } from "./track-client";

export const dynamic = "force-dynamic";

export default async function TrackRepairPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const sp = await searchParams;
  const initialCode = sp.code?.trim().toUpperCase() ?? "";

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Track Your Repair</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Verify using your Repair ID and registered mobile number to check live repair milestones, review technician findings, and approve or decline repair quotations.
        </p>
      </div>

      <TrackRepairClient initialCode={initialCode} />
    </div>
  );
}
