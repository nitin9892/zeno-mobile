import { StageModuleNotice } from "@/components/stage-module-notice";

export default function ExchangePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <StageModuleNotice
        stageLabel="Stage 8 Module"
        title="Old-Device Exchange & Buyback"
        description="Submit your device model, storage, condition, repair history, and photographs for branch evaluation and buyback valuation."
        primaryCta={{ label: "Explore Store", href: "/store" }}
      />
    </div>
  );
}
