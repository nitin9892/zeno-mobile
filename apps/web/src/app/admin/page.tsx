import { defaultBrandConfig } from "@platform/config";
import { StageModuleNotice } from "@/components/stage-module-notice";

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {defaultBrandConfig.name} Executive Overview
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Consolidated multi-branch metrics, low-stock alerts, and live operational KPIs appear here as ledger modules connect in Stages 2–10.
        </p>
      </div>
      <StageModuleNotice
        stageLabel="Stage 10 Consolidated Overview"
        title="Live Business Telemetry Awaits Schema & Ledgers"
        description="Per engineering standards, this dashboard displays zero fabricated revenue, inventory, or repair metrics. Connect Stage 2 branches & auth and subsequent operational ledgers to populate real-time insights."
        primaryCta={{ label: "Review Brand & System Settings", href: "/admin/settings" }}
      />
    </div>
  );
}
