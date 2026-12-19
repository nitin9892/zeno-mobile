import { StageModuleNotice } from "@/components/stage-module-notice";

export default function TechnicianJobsPage() {
  return (
    <StageModuleNotice
      stageLabel="Stage 6 Module"
      title="Assigned Repair Jobs"
      description="Your assigned repairs across Device Received, Under Diagnosis, Repair In Progress, and Quality Check statuses will appear here."
      primaryCta={{ label: "Back to Workbench", href: "/technician" }}
    />
  );
}
