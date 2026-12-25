import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck, Smartphone, Wrench } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, buttonVariants } from "@platform/ui";
import { getActiveBrandConfig } from "@/lib/settings/brand";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const brand = await getActiveBrandConfig();
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="zeno-dark-cta-banner overflow-hidden rounded-3xl text-[#f4f0e8]">
        <div className="grid items-center lg:grid-cols-12">
          <div className="space-y-4 p-6 sm:p-10 lg:col-span-7">
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              About {brand.name}
            </h1>
            <p className="text-base leading-relaxed text-[#d7d2c8]">
              {brand.legalName} connects multi-branch physical retail stores, certified refurbishment labs, and online Pan-India customers under one auditable platform.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/store" className={buttonVariants({ variant: "signal", size: "md" })}>
                Browse Devices
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/contact" className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-medium text-[#f4f0e8] hover:bg-white/20">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Visit Our Branches
              </Link>
            </div>
          </div>
          <div className="relative h-60 overflow-hidden lg:col-span-5 lg:h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/zeno-hero-showcase.jpg"
              alt="Flagship smartphone showroom collection"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Card>
          <CardHeader>
            <Smartphone className="h-5 w-5 text-[var(--accent-champagne)]" aria-hidden="true" />
            <CardTitle className="mt-2">Serialized Unit Integrity</CardTitle>
            <CardDescription>
              Every pre-owned and refurbished handset is graded on screen, body, and verified battery health—while private IMEIs stay protected.
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <Wrench className="h-5 w-5 text-[var(--accent-signal)]" aria-hidden="true" />
            <CardTitle className="mt-2">Transparent Repair Labs</CardTitle>
            <CardDescription>
              Technicians inspect devices without collecting passcodes, send itemized quotes, and begin repairs only after your explicit approval.
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <ShieldCheck className="h-5 w-5 text-[#166534]" aria-hidden="true" />
            <CardTitle className="mt-2">Warranty &amp; Audit Trail</CardTitle>
            <CardDescription>
              Orders, exchanges, stock transfers, and warranties are tracked in real time across branches with documented custody at every step.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="grid items-center md:grid-cols-12">
          <div className="h-56 overflow-hidden md:col-span-5 md:h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/editorial-lab-banner.jpg"
              alt="Precision branch repair studio"
              className="h-full w-full object-cover"
            />
          </div>
          <CardContent className="space-y-3 p-6 sm:p-8 md:col-span-7">
            <h2 className="text-xl font-semibold">Need Sales, Repairs, or Trade-In Help?</h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Reach our support team at {brand.contact.supportEmail} or {brand.contact.supportPhone}, or schedule a branch visit online anytime.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/repair" className={buttonVariants({ variant: "signal", size: "sm" })}>
                Book Repair
              </Link>
              <Link href="/exchange" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Check Buyback Value
              </Link>
            </div>
          </CardContent>
        </div>
      </Card>
    </div>
  );
}
