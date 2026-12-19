import { StageModuleNotice } from "@/components/stage-module-notice";

export default function TrackRepairPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <StageModuleNotice
        stageLabel="Stage 6 Module"
        title="Track Repair Status"
        description="Verify with your Repair ID and mobile number to inspect live repair timeline, approve or reject itemized quotations, and view service warranty details."
        primaryCta={{ label: "Book New Repair", href: "/repair" }}
      />
    </div>
  );
}
