"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  ClipboardCheck,
  ImagePlus,
  RefreshCw,
  SearchCheck,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { formatInrFromPaise, rupeesToPaise } from "@platform/business-logic";
import { defaultBrandConfig, type BrandModelGroup } from "@platform/config";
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
  cn,
} from "@platform/ui";
import {
  decideGuestExchangeOfferAction,
  lookupTrackedExchangeAction,
} from "@/features/exchange/actions";
import type { ExchangeBranchOption, TrackedExchangeDTO } from "@/features/exchange/types";

const STATUS_LABEL: Record<string, string> = {
  submitted: "Request Submitted",
  under_inspection: "Under Inspection",
  offer_sent: "Offer Sent — Action Needed",
  accepted: "Offer Accepted — Ready for Drop-off",
  rejected: "Offer Declined",
  completed: "Buyback Completed",
  cancelled: "Cancelled",
};

export function ExchangeClient({
  branches,
  deviceCatalog,
  initialCode,
  initialBrand,
  initialModel,
  defaultName,
  defaultEmail,
}: {
  branches: ExchangeBranchOption[];
  deviceCatalog: BrandModelGroup[];
  initialCode: string;
  initialBrand?: string;
  initialModel?: string;
  defaultName?: string | null;
  defaultEmail?: string | null;
}) {
  const [tab, setTab] = useState<"submit" | "track">(initialCode ? "track" : "submit");
  const [isPending, startTransition] = useTransition();
  const [submitting, setSubmitting] = useState(false);

  const matchedBrandGroup = deviceCatalog.find(
    (g) => g.brandName.toLowerCase() === initialBrand?.trim().toLowerCase()
  );
  const resolvedBrand = matchedBrandGroup?.brandName ?? deviceCatalog[0]?.brandName ?? "Apple";
  const resolvedModel =
    initialModel?.trim() ||
    matchedBrandGroup?.models[0] ||
    deviceCatalog[0]?.models[0] ||
    "";

  // Submission state
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "");
  const [customerName, setCustomerName] = useState(defaultName ?? "");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState(defaultEmail ?? "");
  const [deviceBrand, setDeviceBrand] = useState(resolvedBrand);
  const [deviceModel, setDeviceModel] = useState(resolvedModel);
  const [storageLabel, setStorageLabel] = useState("128GB");
  const [deviceAgeMonths, setDeviceAgeMonths] = useState("12");
  const [declaredCondition, setDeclaredCondition] = useState<
    "like_new" | "good" | "fair" | "damaged"
  >("good");
  const [expectedPriceRupees, setExpectedPriceRupees] = useState("");
  const [defectsSummary, setDefectsSummary] = useState("");
  const [repairHistory, setRepairHistory] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    exchange_code: string;
    branch_name: string;
    branch_city: string;
  } | null>(null);

  // Tracking / Offer decision state
  const [trackCode, setTrackCode] = useState(initialCode);
  const [trackPhone, setTrackPhone] = useState("");
  const [trackError, setTrackError] = useState<string | null>(null);
  const [decisionMessage, setDecisionMessage] = useState<string | null>(null);
  const [tracked, setTracked] = useState<TrackedExchangeDTO | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length > 4) {
      setSubmitError("You can attach up to 4 photographs per device.");
      e.target.value = "";
      return;
    }
    for (const f of selected) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
        setSubmitError("Only JPG, PNG, or WebP photos are supported.");
        e.target.value = "";
        return;
      }
      if (f.size > 3 * 1024 * 1024) {
        setSubmitError("Each photo must be 3 MB or smaller.");
        e.target.value = "";
        return;
      }
    }
    setSubmitError(null);
    setPhotos(selected);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    if (!branchId) {
      setSubmitError("Please select a branch for inspection.");
      return;
    }

    let expectedPaise: number | null = null;
    if (expectedPriceRupees.trim()) {
      try {
        expectedPaise = rupeesToPaise(expectedPriceRupees.trim());
      } catch {
        setSubmitError("Expected price must be a valid rupee amount.");
        return;
      }
    }

    const payload = {
      action: "submit_exchange",
      branchId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      deviceBrand: deviceBrand.trim(),
      deviceModel: deviceModel.trim(),
      storageLabel: storageLabel.trim(),
      deviceAgeMonths: Number(deviceAgeMonths),
      declaredCondition,
      defectsSummary: defectsSummary.trim() || null,
      repairHistory: repairHistory.trim() || null,
      expectedPricePaise: expectedPaise,
      exchangePrefix: defaultBrandConfig.idPrefixes.exchange,
    };

    const formData = new FormData();
    formData.append("payload", JSON.stringify(payload));
    for (const file of photos) {
      formData.append("photos", file);
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/exchange", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        error?: string;
        submission?: {
          exchange_code: string;
          branch_name: string;
          branch_city: string;
        };
      };
      if (!res.ok || !data.submission) {
        setSubmitError(data.error ?? "Unable to submit exchange request.");
      } else {
        setCreatedResult(data.submission);
        setTrackCode(data.submission.exchange_code);
        setTrackPhone(customerPhone.trim());
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Network error submitting exchange.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setTrackError(null);
    setDecisionMessage(null);

    startTransition(async () => {
      const res = await lookupTrackedExchangeAction({
        exchangeCode: trackCode,
        phone: trackPhone,
      });
      if (res.error || !res.request) {
        setTracked(null);
        setTrackError(res.error ?? "Exchange request not found.");
      } else {
        setTracked(res.request);
      }
    });
  }

  function handleOfferDecision(valuationId: string, decision: "accepted" | "declined") {
    setTrackError(null);
    setDecisionMessage(null);
    startTransition(async () => {
      const res = await decideGuestExchangeOfferAction({
        exchangeCode: trackCode,
        phone: trackPhone,
        valuationId,
        decision,
      });
      if (res.error) {
        setTrackError(res.error);
        return;
      }
      setDecisionMessage(res.success ?? "Response recorded.");
      const refreshed = await lookupTrackedExchangeAction({
        exchangeCode: trackCode,
        phone: trackPhone,
      });
      if (refreshed.request) {
        setTracked(refreshed.request);
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1">
        <button
          type="button"
          onClick={() => setTab("submit")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
            tab === "submit"
              ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          )}
        >
          <RefreshCw className="h-4 w-4" />
          Submit Device for Buyback
        </button>
        <button
          type="button"
          onClick={() => setTab("track")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
            tab === "track"
              ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          )}
        >
          <SearchCheck className="h-4 w-4" />
          Track &amp; Respond to Offer
        </button>
      </div>

      {tab === "submit" ? (
        createdResult ? (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-[#166534]" />
                <div>
                  <CardTitle>Exchange Request Submitted</CardTitle>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Keep your Exchange ID handy to review branch valuation quotes and approve or decline.
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4">
                <p className="text-xs font-medium text-[var(--text-muted)] uppercase">
                  Exchange Reference ID
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tracking-wider">
                  {createdResult.exchange_code}
                </p>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  Assigned Inspection Branch: {createdResult.branch_name} ({createdResult.branch_city})
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  onClick={() => {
                    setTab("track");
                  }}
                >
                  Track Request &amp; Offers
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setCreatedResult(null);
                    setDeviceModel("");
                    setDefectsSummary("");
                    setRepairHistory("");
                    setExpectedPriceRupees("");
                    setPhotos([]);
                  }}
                >
                  Submit Another Device
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Device &amp; Inspection Intake Form</CardTitle>
            </CardHeader>
            <CardContent>
              {branches.length === 0 ? (
                <Alert variant="warning" title="No Buyback Branches Available">
                  Device exchange intake is temporarily unavailable across branches.
                </Alert>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {submitError ? (
                    <Alert variant="danger" title="Validation Issue">
                      {submitError}
                    </Alert>
                  ) : null}

                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Full Name" htmlFor="ex-name" required>
                      <Input
                        id="ex-name"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Aarav Mehta"
                      />
                    </Field>
                    <Field label="Mobile Number (10 digits)" htmlFor="ex-phone" required>
                      <Input
                        id="ex-phone"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="9811122233"
                      />
                    </Field>
                    <Field label="Email (optional)" htmlFor="ex-email">
                      <Input
                        id="ex-email"
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="name@example.com"
                      />
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Inspection Branch" htmlFor="ex-branch" required>
                      <Select
                        id="ex-branch"
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                      >
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.city})
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Storage Capacity" htmlFor="ex-storage" required>
                      <Input
                        id="ex-storage"
                        required
                        value={storageLabel}
                        onChange={(e) => setStorageLabel(e.target.value)}
                        placeholder="256GB"
                      />
                    </Field>
                  </div>

                  <DeviceBrandModelPicker
                    catalog={deviceCatalog}
                    idPrefix="ex"
                    brand={deviceBrand}
                    model={deviceModel}
                    onBrandChange={setDeviceBrand}
                    onModelChange={setDeviceModel}
                  />

                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Device Age (Months)" htmlFor="ex-age" required>
                      <Input
                        id="ex-age"
                        type="number"
                        min={0}
                        max={120}
                        required
                        value={deviceAgeMonths}
                        onChange={(e) => setDeviceAgeMonths(e.target.value)}
                      />
                    </Field>
                    <Field label="Self-Declared Condition" htmlFor="ex-cond" required>
                      <Select
                        id="ex-cond"
                        value={declaredCondition}
                        onChange={(e) =>
                          setDeclaredCondition(
                            e.target.value as "like_new" | "good" | "fair" | "damaged"
                          )
                        }
                      >
                        <option value="like_new">Like New (Mint display &amp; chassis)</option>
                        <option value="good">Good (Minor daily wear)</option>
                        <option value="fair">Fair (Visible scratches/dents)</option>
                        <option value="damaged">Damaged (Cracked glass or fault)</option>
                      </Select>
                    </Field>
                    <Field label="Expected Valuation in INR (optional)" htmlFor="ex-expected">
                      <Input
                        id="ex-expected"
                        value={expectedPriceRupees}
                        onChange={(e) => setExpectedPriceRupees(e.target.value)}
                        placeholder="45000"
                      />
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Known Defects / Display / Battery Notes" htmlFor="ex-defects">
                      <Textarea
                        id="ex-defects"
                        rows={3}
                        value={defectsSummary}
                        onChange={(e) => setDefectsSummary(e.target.value)}
                        placeholder="e.g. hairline scratch near USB-C port, original OLED display, Face ID works"
                      />
                    </Field>
                    <Field label="Prior Repair History" htmlFor="ex-history">
                      <Textarea
                        id="ex-history"
                        rows={3}
                        value={repairHistory}
                        onChange={(e) => setRepairHistory(e.target.value)}
                        placeholder="e.g. never opened, or battery replaced at authorized center"
                      />
                    </Field>
                  </div>

                  <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-4">
                    <label
                      htmlFor="ex-photos"
                      className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]"
                    >
                      <ImagePlus className="h-4 w-4 text-[var(--accent-champagne)]" />
                      Upload Device Photographs (up to 4 photos · JPG, PNG, WebP · max 3 MB each)
                    </label>
                    <input
                      id="ex-photos"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleFileChange}
                      className="mt-2 block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:rounded-lg file:border file:border-[var(--border-subtle)] file:bg-[var(--surface-elevated)] file:px-3 file:py-1.5 file:text-xs file:font-medium"
                    />
                    {photos.length > 0 ? (
                      <p className="mt-2 text-xs text-[var(--text-muted)]">
                        Selected {photos.length} file(s): {photos.map((p) => p.name).join(", ")}
                      </p>
                    ) : null}
                  </div>

                  <Alert variant="info" title="Inspection-First Admission Policy">
                    Buyback devices enter pre-owned inventory only after physical inspection, IMEI verification, and your explicit acceptance of the valuation quote.
                  </Alert>

                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Submitting Request..." : "Submit Exchange Request"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        )
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Verify Exchange Request</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLookup} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <Field label="Exchange ID" htmlFor="tr-code" required>
                  <Input
                    id="tr-code"
                    required
                    value={trackCode}
                    onChange={(e) => setTrackCode(e.target.value.toUpperCase())}
                    placeholder={`${defaultBrandConfig.idPrefixes.exchange}-261219-ABCDE`}
                  />
                </Field>
                <Field label="Registered Mobile (10 digits)" htmlFor="tr-phone" required>
                  <Input
                    id="tr-phone"
                    required
                    value={trackPhone}
                    onChange={(e) => setTrackPhone(e.target.value)}
                    placeholder="9811122233"
                  />
                </Field>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Checking..." : "Verify & View"}
                </Button>
              </form>
              {trackError ? (
                <Alert variant="danger" className="mt-4" title="Lookup Issue">
                  {trackError}
                </Alert>
              ) : null}
              {decisionMessage ? (
                <Alert variant="success" className="mt-4" title="Offer Updated">
                  {decisionMessage}
                </Alert>
              ) : null}
            </CardContent>
          </Card>

          {tracked ? (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-[var(--text-muted)]">
                      {tracked.exchangeCode}
                    </p>
                    <CardTitle>
                      {tracked.deviceBrand} {tracked.deviceModel} · {tracked.storageLabel}
                    </CardTitle>
                  </div>
                  <Badge
                    variant={
                      tracked.status === "completed" || tracked.status === "accepted"
                        ? "success"
                        : tracked.status === "offer_sent"
                          ? "warning"
                          : "outline"
                    }
                  >
                    {STATUS_LABEL[tracked.status] ?? tracked.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-[var(--text-muted)]">Inspection Branch</p>
                    <p className="font-medium">
                      {tracked.branchName} ({tracked.branchCity})
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Age &amp; Declared Condition</p>
                    <p className="font-medium capitalize">
                      {tracked.deviceAgeMonths} months · {tracked.declaredCondition.replace("_", " ")}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Expected Price</p>
                    <p className="font-mono font-semibold">
                      {tracked.expectedPricePaise != null
                        ? formatInrFromPaise(tracked.expectedPricePaise)
                        : "Not specified"}
                    </p>
                  </div>
                </div>

                {tracked.photoUrls.length > 0 ? (
                  <div>
                    <p className="mb-2 text-xs font-medium text-[var(--text-muted)] uppercase">
                      Submitted Photographs
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {tracked.photoUrls.map((url, idx) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
                        >
                          <Image
                            src={url}
                            alt={`Submitted device view ${idx + 1}`}
                            width={240}
                            height={112}
                            unoptimized
                            className="h-28 w-full object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="space-y-3">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <ClipboardCheck className="h-4 w-4 text-[var(--accent-champagne)]" />
                    Valuation History
                  </p>
                  {tracked.valuations.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      Branch specialists have not posted a valuation offer yet.
                    </p>
                  ) : (
                    tracked.valuations.map((v) => (
                      <div
                        key={v.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">Grade {v.inspectionGrade}</Badge>
                            {v.batteryVerified && v.batteryPct != null ? (
                              <Badge variant="success">
                                <ShieldCheck className="mr-1 h-3 w-3" />
                                Battery Verified: {v.batteryPct}%
                              </Badge>
                            ) : null}
                            <Badge
                              variant={
                                v.status === "accepted"
                                  ? "success"
                                  : v.status === "offered"
                                    ? "warning"
                                    : "outline"
                              }
                            >
                              {v.status}
                            </Badge>
                          </div>
                          <p className="font-mono text-lg font-bold">
                            {formatInrFromPaise(v.offeredAmountPaise)}
                          </p>
                        </div>

                        <div className="mt-3 grid gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
                          <p>
                            <span className="font-medium text-[var(--text-primary)]">Screen:</span>{" "}
                            {v.screenCondition}
                          </p>
                          <p>
                            <span className="font-medium text-[var(--text-primary)]">Body:</span>{" "}
                            {v.bodyCondition}
                          </p>
                          {v.defectsFound ? (
                            <p className="sm:col-span-2">
                              <span className="font-medium text-[var(--text-primary)]">
                                Findings:
                              </span>{" "}
                              {v.defectsFound}
                            </p>
                          ) : null}
                        </div>

                        {v.status === "offered" ? (
                          <div className="mt-4 flex flex-wrap gap-3">
                            <Button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleOfferDecision(v.id, "accepted")}
                            >
                              <CheckCircle2 className="mr-1.5 h-4 w-4" />
                              Accept Valuation Offer
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={isPending}
                              onClick={() => handleOfferDecision(v.id, "declined")}
                            >
                              <XCircle className="mr-1.5 h-4 w-4" />
                              Decline Offer
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
