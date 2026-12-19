import { StageModuleNotice } from "@/components/stage-module-notice";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <StageModuleNotice
        stageLabel="Stage 2 Module"
        title="Sign In"
        description="Supabase Authentication with multi-branch role routing for customers, staff, technicians, and owners will connect here in Stage 2."
        primaryCta={{ label: "Back to Storefront", href: "/" }}
      />
    </div>
  );
}
