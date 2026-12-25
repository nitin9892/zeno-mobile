import Link from "next/link";
import { ArrowRight, ShieldCheck, Wrench } from "lucide-react";
import { getViewerContext } from "@/lib/auth/dal";
import { getMergedDeviceCatalog } from "@/features/catalogue/device-catalog";
import { getRepairBookingPageData } from "@/features/repairs/queries";
import { RepairBookingForm } from "./booking-form";

export const dynamic = "force-dynamic";

export default async function RepairBookingPage({
  searchParams,
}: {
  searchParams: Promise<{
    brand?: string;
    model?: string;
    issue?: string;
    branch?: string;
  }>;
}) {
  const sp = await searchParams;
  const [{ issues, branches }, deviceCatalog, viewer] = await Promise.all([
    getRepairBookingPageData(),
    getMergedDeviceCatalog(),
    getViewerContext(),
  ]);

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="zeno-dark-cta-banner overflow-hidden rounded-3xl text-[#f4f0e8]">
        <div className="grid items-center lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="zeno-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-[#f3dfb4]">
              <Wrench className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
              Approval-First Care Process · Zero Device Passcode Required
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Book Smartphone <span className="text-[#f97316]">Repair</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#d7d2c8]">
              Schedule service at Borivali or Dahisar, receive an instant Repair ID, and approve itemized repair quotes online before bench work starts.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-[#f4f0e8]">
              <span className="rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-medium">
                1. Instant Repair ID
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-medium">
                2. Lab Diagnosis
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-medium">
                3. Quote Approval
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-medium text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                4. QC &amp; Warranty
              </span>
            </div>
            <Link
              href="/devices"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#fed7aa] hover:text-white hover:underline"
            >
              <span>Browse full Apple &amp; Samsung device picker</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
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
        initialBrand={sp.brand}
        initialModel={sp.model}
        initialIssueSlug={sp.issue}
        initialBranchId={sp.branch}
      />
    </div>
  );
}
