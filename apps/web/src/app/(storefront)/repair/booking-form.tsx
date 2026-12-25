"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Clock, ShieldCheck, Wrench } from "lucide-react";
import type { BrandModelGroup } from "@platform/config";
import { formatInrFromPaise } from "@platform/business-logic";
import { DeviceBrandModelPicker } from "@/components/device-brand-model-picker";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  Textarea,
  buttonVariants,
} from "@platform/ui";
import { submitRepairBookingAction } from "@/features/repairs/actions";

export interface RepairCatalogIssue {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  estimated_turnaround_hours: number;
  starting_price_paise: number;
}

export interface RepairBranchOption {
  id: string;
  code: string;
  name: string;
  city: string;
  address_line1: string | null;
  phone: string | null;
}

export function RepairBookingForm({
  issues,
  branches,
  deviceCatalog,
  defaultName,
  defaultEmail,
  initialBrand,
  initialModel,
  initialIssueSlug,
  initialBranchId,
}: {
  issues: RepairCatalogIssue[];
  branches: RepairBranchOption[];
  deviceCatalog: BrandModelGroup[];
  defaultName?: string | null;
  defaultEmail?: string | null;
  initialBrand?: string;
  initialModel?: string;
  initialIssueSlug?: string;
  initialBranchId?: string;
}) {
  const matchedBranch = branches.find((b) => b.id === initialBranchId);
  const matchedIssue = issues.find(
    (i) => i.slug === initialIssueSlug || i.title.toLowerCase() === initialIssueSlug?.toLowerCase()
  );
  const matchedBrandGroup = deviceCatalog.find(
    (g) => g.brandName.toLowerCase() === initialBrand?.trim().toLowerCase()
  );
  const resolvedBrand = matchedBrandGroup?.brandName ?? deviceCatalog[0]?.brandName ?? "Apple";
  const resolvedModel =
    initialModel?.trim() ||
    matchedBrandGroup?.models[0] ||
    deviceCatalog[0]?.models[0] ||
    "";

  const [branchId, setBranchId] = React.useState(matchedBranch?.id ?? branches[0]?.id ?? "");
  const [issueCategory, setIssueCategory] = React.useState(
    matchedIssue?.title ?? issues[0]?.title ?? "Display & Touch Glass Replacement"
  );
  const [deviceBrand, setDeviceBrand] = React.useState(resolvedBrand);
  const [deviceModel, setDeviceModel] = React.useState(resolvedModel);
  const [deviceColor, setDeviceColor] = React.useState("");
  const [imeiLast4, setImeiLast4] = React.useState("");
  const [reportedIssue, setReportedIssue] = React.useState("");
  const [customerName, setCustomerName] = React.useState(defaultName ?? "");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState(defaultEmail ?? "");
  const [customerNotes, setCustomerNotes] = React.useState("");

  const [error, setError] = React.useState<string | null>(null);
  const [booked, setBooked] = React.useState<{
    repairCode: string;
    branchName: string;
    branchCity: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await submitRepairBookingAction({
        branchId,
        customerName,
        customerPhone,
        customerEmail,
        deviceBrand,
        deviceModel,
        deviceColor: deviceColor || undefined,
        imeiLast4: imeiLast4 || undefined,
        issueCategory,
        reportedIssue,
        customerNotes: customerNotes || undefined,
      });

      if (res.error || !res.repairCode) {
        setError(res.error ?? "Unable to submit booking.");
        return;
      }

      setBooked({
        repairCode: res.repairCode,
        branchName: res.branchName ?? "Selected Service Center",
        branchCity: res.branchCity ?? "",
      });
    });
  }

  if (booked) {
    return (
      <Card className="border-[var(--accent-champagne)]">
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center gap-2 text-[#166534]">
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-xs font-semibold tracking-wider uppercase">
              Repair Booking Confirmed
            </span>
          </div>
          <h2 className="font-mono text-3xl font-semibold text-[var(--text-primary)]">
            {booked.repairCode}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Drop off your device at{" "}
            <strong>
              {booked.branchName} ({booked.branchCity})
            </strong>
            . Use your Repair ID and registered mobile number to follow diagnosis, approve itemized repair quotes, and download service warranty details.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`/track-repair?code=${encodeURIComponent(booked.repairCode)}`}
              className={buttonVariants({ variant: "signal", size: "md" })}
            >
              Track Repair Live →
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setBooked(null);
                setReportedIssue("");
              }}
            >
              Book Another Device
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        {error ? <Alert variant="danger">{error}</Alert> : null}

        <Card>
          <CardHeader>
            <CardTitle>1. Device &amp; Issue Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <DeviceBrandModelPicker
              catalog={deviceCatalog}
              idPrefix="rep"
              brand={deviceBrand}
              model={deviceModel}
              onBrandChange={setDeviceBrand}
              onModelChange={setDeviceModel}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Color (Optional)" htmlFor="rep-color">
                <Input
                  id="rep-color"
                  value={deviceColor}
                  onChange={(e) => setDeviceColor(e.target.value)}
                  placeholder="e.g. Black Titanium"
                />
              </Field>
              <Field label="IMEI Last 4 Digits (Optional)" htmlFor="rep-imei4">
                <Input
                  id="rep-imei4"
                  value={imeiLast4}
                  onChange={(e) => setImeiLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="Last 4 digits only"
                  maxLength={4}
                />
              </Field>
            </div>

            <Field label="Issue Category" htmlFor="rep-cat" required>
              <Select
                id="rep-cat"
                value={issueCategory}
                onChange={(e) => setIssueCategory(e.target.value)}
              >
                {issues.map((i) => (
                  <option key={i.id} value={i.title}>
                    {i.title} — Est. {i.estimated_turnaround_hours}h (From{" "}
                    {formatInrFromPaise(i.starting_price_paise)})
                  </option>
                ))}
                <option value="Other Diagnostics">Other Issue / Full Diagnostics</option>
              </Select>
            </Field>

            <Field
              label="Symptom Details"
              htmlFor="rep-issue"
              hint="Security policy: Do NOT enter device passcodes, PINs, or lock patterns anywhere."
              required
            >
              <Textarea
                id="rep-issue"
                rows={3}
                value={reportedIssue}
                onChange={(e) => setReportedIssue(e.target.value)}
                placeholder="Describe when the issue started (drop, liquid exposure, battery drain, cracked screen)..."
                required
              />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Preferred Service Branch &amp; Contact</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Service Branch" htmlFor="rep-branch" required className="sm:col-span-2">
              <Select
                id="rep-branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city}) — {b.address_line1 ?? b.code}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Your Full Name" htmlFor="rep-cname" required>
              <Input
                id="rep-cname"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
              />
            </Field>
            <Field
              label="Mobile Number (For Tracking)"
              htmlFor="rep-cphone"
              hint="Used to verify Repair ID & quote approval"
              required
            >
              <Input
                id="rep-cphone"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="9820012345"
                required
              />
            </Field>
            <Field label="Email (Optional)" htmlFor="rep-cemail" className="sm:col-span-2">
              <Input
                id="rep-cemail"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
              />
            </Field>
            <Field label="Backup / Handover Notes (Optional)" htmlFor="rep-notes" className="sm:col-span-2">
              <Input
                id="rep-notes"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="e.g. Need urgent turnaround before Friday evening"
              />
            </Field>
          </CardContent>
        </Card>
      </div>

      {/* Right Summary */}
      <div className="space-y-4 lg:col-span-5">
        <Card className="sticky top-24">
          <CardHeader>
            <CardTitle>Transparent Care Guarantee</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-[var(--text-secondary)]">
            <div className="flex items-start gap-3">
              <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-champagne)]" />
              <p>
                <strong>Zero Surprise Work:</strong> Repairs never start until our technician logs findings and you approve the itemized quote.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-champagne)]" />
              <p>
                <strong>90-Day Service Warranty:</strong> Every completed hardware replacement carries an auditable warranty certificate.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-champagne)]" />
              <p>
                <strong>Privacy First:</strong> We never collect or store device passcodes; diagnostics run under supervised bench mode or diagnostic check.
              </p>
            </div>

            <Button
              type="submit"
              variant="signal"
              size="lg"
              className="w-full"
              disabled={isPending || branches.length === 0}
            >
              {isPending ? "Generating Repair ID..." : "Book Repair & Get Repair ID"}
            </Button>

            <div className="text-center">
              <Link href="/track-repair" className="text-xs text-[var(--text-muted)] hover:underline">
                Already have a Repair ID? Track Status →
              </Link>
            </div>
          </CardContent>
        </Card>

        {issues.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Service Guide Rates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {issues.slice(0, 4).map((iss) => (
                <div key={iss.id} className="flex items-center justify-between gap-2">
                  <span className="truncate text-[var(--text-secondary)]">{iss.title}</span>
                  <Badge variant="outline" className="shrink-0 font-mono">
                    From {formatInrFromPaise(iss.starting_price_paise)}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </form>
  );
}
