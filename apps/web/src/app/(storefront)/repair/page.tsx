import { ShieldCheck, Wrench } from "lucide-react";
import { getViewerContext } from "@/lib/auth/dal";
import { getMergedDeviceCatalog } from "@/features/catalogue/device-catalog";
import { getRepairBookingPageData } from "@/features/repairs/queries";
import { RepairBookingForm } from "./booking-form";

export const dynamic = "force-dynamic";

export default async function RepairBookingPage() {
  const [{ issues, branches }, deviceCatalog, viewer] = await Promise.all([
    getRepairBookingPageData(),
    getMergedDeviceCatalog(),
    getViewerContext(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-ivory)]">
        <div className="grid items-center lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-card)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
              <Wrench className="h-3.5 w-3.5 text-[var(--accent-signal)]" aria-hidden="true" />
              Approval-First Care Process · Zero Device Passcode Required
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">Book Smartphone Repair</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Schedule service at any certified branch, receive an instant Repair ID, and approve itemized repair quotes online before bench work starts.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
              <span className="rounded-lg bg-[var(--surface-card)] px-2.5 py-1 font-medium">
                1. Instant Repair ID
              </span>
              <span className="rounded-lg bg-[var(--surface-card)] px-2.5 py-1 font-medium">
                2. Lab Diagnosis
              </span>
              <span className="rounded-lg bg-[var(--surface-card)] px-2.5 py-1 font-medium">
                3. Quote Approval
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface-card)] px-2.5 py-1 font-medium">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                4. QC &amp; Warranty
              </span>
            </div>
          </div>
          <div className="relative h-52 overflow-hidden lg:col-span-5 lg:h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/repair-lab.jpg"
              alt="Precision smartphone repair workstation"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <RepairBookingForm
        issues={issues}
        branches={branches}
        deviceCatalog={deviceCatalog}
        defaultName={viewer?.fullName}
        defaultEmail={viewer?.email}
      />
    </div>
  );
}
