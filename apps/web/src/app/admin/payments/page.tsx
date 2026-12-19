import { StageModuleNotice } from "@/components/stage-module-notice";

export default function AdminPaymentsPage() {
  return (
    <StageModuleNotice
      stageLabel="Stage 5 Module"
      title="Payments & Refunds Ledger"
      description="Reconcile gateway settlements, UPI/card/cash tenders, and approved refunds in integer paise."
    />
  );
}
