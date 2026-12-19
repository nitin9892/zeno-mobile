import { StageModuleNotice } from "@/components/stage-module-notice";

export default async function TechnicianJobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <StageModuleNotice
      stageLabel="Stage 6 Module"
      title={`Repair Job Workspace — ${id}`}
      description="Record diagnostics, request spare parts, add repair notes, upload bench photographs, and submit for quality inspection."
      primaryCta={{ label: "All Assigned Jobs", href: "/technician/jobs" }}
    />
  );
}
