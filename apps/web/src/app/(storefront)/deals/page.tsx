import { StageModuleNotice } from "@/components/stage-module-notice";

export default function DealsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <StageModuleNotice
        stageLabel="Stage 9 Module"
        title="Today's Deals"
        description="Live scheduled deals with server-validated stock reservation, branch eligibility, purchase limits, and visual countdowns will be enabled in Stage 9."
        primaryCta={{ label: "Explore Store", href: "/store" }}
      />
    </div>
  );
}
