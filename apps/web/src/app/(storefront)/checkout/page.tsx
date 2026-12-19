import { StageModuleNotice } from "@/components/stage-module-notice";

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <StageModuleNotice
        stageLabel="Stage 5 Module"
        title="Checkout"
        description="Guest and customer checkout with atomic inventory reservation and verified payment processing will activate in Stage 5."
        primaryCta={{ label: "Return to Cart", href: "/cart" }}
      />
    </div>
  );
}
