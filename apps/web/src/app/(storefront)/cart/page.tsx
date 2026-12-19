import { StageModuleNotice } from "@/components/stage-module-notice";

export default function CartPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <StageModuleNotice
        stageLabel="Stage 5 Module"
        title="Shopping Cart"
        description="Branch pickup and Pan-India delivery cart management with authoritative server pricing will activate in Stage 5."
        primaryCta={{ label: "Continue Browsing", href: "/store" }}
      />
    </div>
  );
}
