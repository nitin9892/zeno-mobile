import { StageModuleNotice } from "@/components/stage-module-notice";

export default function RepairBookingPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <StageModuleNotice
        stageLabel="Stage 6 Module"
        title="Book a Mobile Repair"
        description="Select your device model, issue category, and preferred branch to generate an instant Repair ID—no account or device passcode required."
        primaryCta={{ label: "Track Existing Repair", href: "/track-repair" }}
      />
    </div>
  );
}
