import { StageModuleNotice } from "@/components/stage-module-notice";

export default function AdminAuditLogsPage() {
  return (
    <StageModuleNotice
      stageLabel="Stage 2 & 10 Module"
      title="Immutable Audit Logs"
      description="Inspect tamper-proof records of stock movements, price updates, role changes, repair status changes, and financial transactions."
    />
  );
}
