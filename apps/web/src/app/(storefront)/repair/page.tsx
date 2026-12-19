import { getViewerContext } from "@/lib/auth/dal";
import { getRepairBookingPageData } from "@/features/repairs/queries";
import { RepairBookingForm } from "./booking-form";

export const dynamic = "force-dynamic";

export default async function RepairBookingPage() {
  const [{ issues, branches, brands }, viewer] = await Promise.all([
    getRepairBookingPageData(),
    getViewerContext(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Book Smartphone Repair</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Schedule service at any certified branch, receive an instant Repair ID, and approve itemized repair quotes online.
        </p>
      </div>

      <RepairBookingForm
        issues={issues}
        branches={branches}
        brands={brands}
        defaultName={viewer?.fullName}
        defaultEmail={viewer?.email}
      />
    </div>
  );
}
