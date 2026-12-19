import { StageModuleNotice } from "@/components/stage-module-notice";

export default function StorePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <StageModuleNotice
        stageLabel="Stage 3 Module"
        title="Product Catalogue & Branch Availability"
        description="Filterable catalogue for new devices, certified pre-owned handsets with actual unit photos, accessories, and multi-branch availability will connect here once Supabase schema & RLS (Stage 2) and Catalogue (Stage 3) are live."
        primaryCta={{ label: "Back to Home", href: "/" }}
      />
    </div>
  );
}
