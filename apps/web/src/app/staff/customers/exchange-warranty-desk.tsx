"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { CheckCircle2, ClipboardCheck, PackagePlus, ShieldAlert } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { defaultBrandConfig } from "@platform/config";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
  cn,
} from "@platform/ui";
import {
  approveExchangeBuybackAction,
  startExchangeInspectionAction,
  submitExchangeOfferAction,
  updateWarrantyClaimStatusAction,
} from "@/features/exchange/actions";
import type {
  ExchangeAdmitVariantOption,
  StaffExchangeRequestDTO,
  StaffWarrantyClaimDTO,
  WarrantyClaimStatus,
} from "@/features/exchange/types";

export interface BranchExchangePermissionMap {
  [branchId: string]: {
    canInspect: boolean;
    canApprove: boolean;
    canHandleClaims: boolean;
  };
}

export function ExchangeWarrantyDesk({
  requests,
  variants,
  claims,
  branchPermissions,
}: {
  requests: StaffExchangeRequestDTO[];
  variants: ExchangeAdmitVariantOption[];
  claims: StaffWarrantyClaimDTO[];
  branchPermissions: BranchExchangePermissionMap;
}) {
  const [section, setSection] = useState<"exchange" | "claims">("exchange");
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ error?: string; success?: string } | null>(null);

  // Offer modal state
  const [offerReq, setOfferReq] = useState<StaffExchangeRequestDTO | null>(null);
  const [offeredRupees, setOfferedRupees] = useState("");
  const [inspectionGrade, setInspectionGrade] = useState<"A+" | "A" | "B" | "C">("A");
  const [batteryVerified, setBatteryVerified] = useState(true);
  const [batteryPct, setBatteryPct] = useState("89");
  const [screenCondition, setScreenCondition] = useState("Clean display, True Tone intact");
  const [bodyCondition, setBodyCondition] = useState("Minimal rail wear");
  const [defectsFound, setDefectsFound] = useState("");
  const [inspectorNotes, setInspectorNotes] = useState("");

  // Admit buyback modal state
  const [admitReq, setAdmitReq] = useState<StaffExchangeRequestDTO | null>(null);
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [imei1, setImei1] = useState("");
  const [imei2, setImei2] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [sellingPriceRupees, setSellingPriceRupees] = useState("");
  const [warrantyMonths, setWarrantyMonths] = useState(
    String(defaultBrandConfig.warrantyDefaults.refurbishedDeviceMonths)
  );

  // Claim resolution modal state
  const [claimTarget, setClaimTarget] = useState<StaffWarrantyClaimDTO | null>(null);
  const [claimStatus, setClaimStatus] = useState<WarrantyClaimStatus>("reviewing");
  const [resolutionNotes, setResolutionNotes] = useState("");

  function openOfferModal(req: StaffExchangeRequestDTO) {
    setFeedback(null);
    setOfferReq(req);
    setOfferedRupees(
      req.expectedPricePaise != null ? String(Math.round(req.expectedPricePaise / 100)) : ""
    );
    setDefectsFound(req.defectsSummary ?? "");
    setInspectorNotes("");
  }

  function openAdmitModal(req: StaffExchangeRequestDTO) {
    setFeedback(null);
    setAdmitReq(req);
    const defaultVar =
      variants.find((v) =>
        v.productName.toLowerCase().includes(req.deviceModel.toLowerCase())
      ) ?? variants[0];
    setVariantId(defaultVar?.id ?? "");
    setSellingPriceRupees(
      defaultVar ? String(Math.round(defaultVar.sellingPricePaise / 100)) : ""
    );
    setImei1("");
    setImei2("");
    setSerialNumber("");
  }

  function handleStartInspection(req: StaffExchangeRequestDTO) {
    setFeedback(null);
    startTransition(async () => {
      const res = await startExchangeInspectionAction(req.id, req.branchId);
      setFeedback(res);
    });
  }

  function handleSendOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!offerReq) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await submitExchangeOfferAction(
        {
          requestId: offerReq.id,
          offeredRupees,
          inspectionGrade,
          batteryVerified,
          batteryPct: batteryVerified ? Number(batteryPct) : undefined,
          screenCondition,
          bodyCondition,
          defectsFound,
          inspectorNotes,
        },
        offerReq.branchId
      );
      setFeedback(res);
      if (!res.error) setOfferReq(null);
    });
  }

  function handleApproveBuyback(e: React.FormEvent) {
    e.preventDefault();
    if (!admitReq) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await approveExchangeBuybackAction(
        {
          requestId: admitReq.id,
          variantId,
          imei1,
          imei2,
          serialNumber,
          sellingPriceRupees,
          warrantyMonths: Number(warrantyMonths),
        },
        admitReq.branchId
      );
      setFeedback(res);
      if (!res.error) setAdmitReq(null);
    });
  }

  function handleClaimUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!claimTarget) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateWarrantyClaimStatusAction({
        claimId: claimTarget.id,
        branchId: claimTarget.branchId,
        status: claimStatus,
        resolutionNotes,
      });
      setFeedback(res);
      if (!res.error) setClaimTarget(null);
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Buyback Inspections &amp; Warranty Claims</CardTitle>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Devices are admitted into live branch inventory only after physical inspection, customer offer acceptance, and IMEI approval.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setSection("exchange")}
            className={cn(
              "rounded-md px-3 py-1.5 font-medium transition-colors",
              section === "exchange"
                ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            Exchange Requests ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => setSection("claims")}
            className={cn(
              "rounded-md px-3 py-1.5 font-medium transition-colors",
              section === "claims"
                ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            Warranty Claims ({claims.length})
          </button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {feedback?.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
        {feedback?.success ? <Alert variant="success">{feedback.success}</Alert> : null}

        {section === "exchange" ? (
          requests.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="h-6 w-6" />}
              title="No exchange requests in scope"
              description="Customer submissions from the Exchange portal appear here for inspection and valuation."
            />
          ) : (
            <div className="space-y-4">
              {requests.map((req) => {
                const perms = branchPermissions[req.branchId] ?? {
                  canInspect: false,
                  canApprove: false,
                  canHandleClaims: false,
                };
                const latestVal = req.valuations[0];

                return (
                  <div
                    key={req.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold">
                            {req.exchangeCode}
                          </span>
                          <Badge variant="outline">{req.branchCode}</Badge>
                          <Badge
                            variant={
                              req.status === "completed" || req.status === "accepted"
                                ? "success"
                                : req.status === "offer_sent"
                                  ? "warning"
                                  : req.status === "rejected" || req.status === "cancelled"
                                    ? "danger"
                                    : "neutral"
                            }
                          >
                            {req.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm font-semibold">
                          {req.deviceBrand} {req.deviceModel} · {req.storageLabel}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Customer: {req.customerName} ({req.customerPhone}) · Age:{" "}
                          {req.deviceAgeMonths}m · Declared:{" "}
                          <span className="capitalize">{req.declaredCondition.replace("_", " ")}</span>
                          {req.expectedPricePaise != null
                            ? ` · Expected: ${formatInrFromPaise(req.expectedPricePaise)}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {perms.canInspect && req.status === "submitted" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => handleStartInspection(req)}
                          >
                            Start Inspection
                          </Button>
                        ) : null}
                        {perms.canInspect &&
                        ["submitted", "under_inspection", "offer_sent"].includes(req.status) ? (
                          <Button
                            size="sm"
                            variant="champagne"
                            disabled={isPending}
                            onClick={() => openOfferModal(req)}
                          >
                            {latestVal ? "Revise Offer" : "Inspect & Send Offer"}
                          </Button>
                        ) : null}
                        {perms.canApprove && req.status === "accepted" ? (
                          <Button
                            size="sm"
                            variant="signal"
                            disabled={isPending || variants.length === 0}
                            onClick={() => openAdmitModal(req)}
                          >
                            <PackagePlus className="h-3.5 w-3.5" />
                            Admit Into Stock
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {req.defectsSummary || req.repairHistory ? (
                      <div className="grid gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
                        {req.defectsSummary ? (
                          <p>
                            <span className="font-medium text-[var(--text-primary)]">
                              Reported Defects:
                            </span>{" "}
                            {req.defectsSummary}
                          </p>
                        ) : null}
                        {req.repairHistory ? (
                          <p>
                            <span className="font-medium text-[var(--text-primary)]">
                              Repair History:
                            </span>{" "}
                            {req.repairHistory}
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    {req.photoUrls.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {req.photoUrls.map((url, idx) => (
                          <a
                            key={url}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="block h-16 w-16 overflow-hidden rounded-lg border border-[var(--border-subtle)]"
                          >
                            <Image
                              src={url}
                              alt={`Device photo ${idx + 1}`}
                              width={64}
                              height={64}
                              unoptimized
                              className="h-full w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    ) : null}

                    {latestVal ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs">
                        <span>
                          Latest Valuation: <strong>Grade {latestVal.inspectionGrade}</strong> ·
                          Screen: {latestVal.screenCondition}
                          {latestVal.batteryVerified && latestVal.batteryPct != null
                            ? ` · Battery ${latestVal.batteryPct}%`
                            : ""}
                        </span>
                        <span className="font-mono font-semibold">
                          Offer {formatInrFromPaise(latestVal.offeredAmountPaise)} ({latestVal.status})
                        </span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )
        ) : claims.length === 0 ? (
          <EmptyState
            icon={<ShieldAlert className="h-6 w-6" />}
            title="No warranty claims logged"
            description="Customer warranty claims submitted from active warranties appear here."
          />
        ) : (
          <div className="space-y-3">
            {claims.map((claim) => {
              const perms = branchPermissions[claim.branchId] ?? {
                canInspect: false,
                canApprove: false,
                canHandleClaims: false,
              };
              return (
                <div
                  key={claim.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold">{claim.claimCode}</span>
                      <Badge variant="outline">{claim.branchCode}</Badge>
                      <Badge
                        variant={
                          claim.status === "resolved" || claim.status === "approved"
                            ? "success"
                            : claim.status === "rejected"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {claim.status}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium">
                      {claim.deviceLabel}{" "}
                      {claim.imeiLast4 ? (
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          (IMEI •••• {claim.imeiLast4})
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {claim.customerName} ({claim.customerPhone}) · Warranty {claim.warrantyNumber}
                    </p>
                    <p className="text-xs text-[var(--text-primary)]">{claim.issueDescription}</p>
                    {claim.resolutionNotes ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        Resolution: {claim.resolutionNotes}
                      </p>
                    ) : null}
                  </div>

                  {perms.canHandleClaims ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setClaimTarget(claim);
                        setClaimStatus(claim.status);
                        setResolutionNotes(claim.resolutionNotes ?? "");
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Update Claim
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {/* Send Valuation Offer Modal */}
      <Modal
        open={Boolean(offerReq)}
        onClose={() => setOfferReq(null)}
        title={`Inspect & Send Buyback Offer${offerReq ? ` · ${offerReq.exchangeCode}` : ""}`}
        description="Log inspection measurements and send an official buyback price to the customer."
      >
        <form onSubmit={handleSendOffer} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Offer Price (INR)" htmlFor="val-rupees" required>
              <Input
                id="val-rupees"
                required
                value={offeredRupees}
                onChange={(e) => setOfferedRupees(e.target.value)}
                placeholder="36000"
              />
            </Field>
            <Field label="Inspection Grade" htmlFor="val-grade" required>
              <Select
                id="val-grade"
                value={inspectionGrade}
                onChange={(e) => setInspectionGrade(e.target.value as "A+" | "A" | "B" | "C")}
              >
                <option value="A+">Grade A+ (Mint)</option>
                <option value="A">Grade A (Excellent)</option>
                <option value="B">Grade B (Good)</option>
                <option value="C">Grade C (Fair / Wear)</option>
              </Select>
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 items-end">
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] pb-2">
              <input
                type="checkbox"
                checked={batteryVerified}
                onChange={(e) => setBatteryVerified(e.target.checked)}
              />
              Battery health verified on bench tester
            </label>
            {batteryVerified ? (
              <Field label="Verified Battery Health (%)" htmlFor="val-bat">
                <Input
                  id="val-bat"
                  type="number"
                  min={1}
                  max={100}
                  value={batteryPct}
                  onChange={(e) => setBatteryPct(e.target.value)}
                />
              </Field>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Screen Condition" htmlFor="val-screen" required>
              <Input
                id="val-screen"
                required
                value={screenCondition}
                onChange={(e) => setScreenCondition(e.target.value)}
              />
            </Field>
            <Field label="Body & Rails Condition" htmlFor="val-body" required>
              <Input
                id="val-body"
                required
                value={bodyCondition}
                onChange={(e) => setBodyCondition(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Defects Found" htmlFor="val-defects">
            <Input
              id="val-defects"
              value={defectsFound}
              onChange={(e) => setDefectsFound(e.target.value)}
            />
          </Field>

          <Field label="Inspector Internal Notes" htmlFor="val-notes">
            <Textarea
              id="val-notes"
              rows={2}
              value={inspectorNotes}
              onChange={(e) => setInspectorNotes(e.target.value)}
            />
          </Field>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOfferReq(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="signal" disabled={isPending}>
              {isPending ? "Sending..." : "Send Valuation Offer"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Approve Buyback & Admit Into Stock Modal */}
      <Modal
        open={Boolean(admitReq)}
        onClose={() => setAdmitReq(null)}
        title={`Admit Buyback Device${admitReq ? ` · ${admitReq.exchangeCode}` : ""}`}
        description="Assign target catalogue SKU, verify hardware IMEI, and admit into live pre-owned inventory."
      >
        <form onSubmit={handleApproveBuyback} className="space-y-4">
          <Field label="Target Catalogue Variant" htmlFor="adm-var" required>
            <Select
              id="adm-var"
              value={variantId}
              onChange={(e) => setVariantId(e.target.value)}
            >
              {variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.productName} — {v.title} ({v.conditionType.replace("_", " ")})
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Primary IMEI (15 digits)" htmlFor="adm-imei1" required>
              <Input
                id="adm-imei1"
                required
                maxLength={15}
                value={imei1}
                onChange={(e) => setImei1(e.target.value)}
                placeholder="359999000011111"
              />
            </Field>
            <Field label="Secondary IMEI (optional)" htmlFor="adm-imei2">
              <Input
                id="adm-imei2"
                maxLength={15}
                value={imei2}
                onChange={(e) => setImei2(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Serial Number" htmlFor="adm-sn">
              <Input
                id="adm-sn"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
              />
            </Field>
            <Field label="Resale Price (INR)" htmlFor="adm-price" required>
              <Input
                id="adm-price"
                required
                value={sellingPriceRupees}
                onChange={(e) => setSellingPriceRupees(e.target.value)}
                placeholder="54999"
              />
            </Field>
            <Field label="Store Warranty (Months)" htmlFor="adm-war">
              <Input
                id="adm-war"
                type="number"
                min={0}
                max={24}
                value={warrantyMonths}
                onChange={(e) => setWarrantyMonths(e.target.value)}
              />
            </Field>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAdmitReq(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="signal" disabled={isPending}>
              {isPending ? "Admitting Unit..." : "Approve & Admit Into Stock"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Warranty Claim Resolution Modal */}
      <Modal
        open={Boolean(claimTarget)}
        onClose={() => setClaimTarget(null)}
        title={`Resolve Warranty Claim${claimTarget ? ` · ${claimTarget.claimCode}` : ""}`}
        description="Update claim review status and notify the customer."
      >
        <form onSubmit={handleClaimUpdate} className="space-y-4">
          <Field label="Claim Status" htmlFor="clm-status" required>
            <Select
              id="clm-status"
              value={claimStatus}
              onChange={(e) => setClaimStatus(e.target.value as WarrantyClaimStatus)}
            >
              <option value="submitted">Submitted</option>
              <option value="reviewing">Under Review</option>
              <option value="approved">Approved for Service</option>
              <option value="resolved">Resolved</option>
              <option value="rejected">Rejected</option>
            </Select>
          </Field>

          <Field label="Resolution Notes" htmlFor="clm-notes">
            <Textarea
              id="clm-notes"
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Bench findings, replacement eligibility, or pickup details"
            />
          </Field>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setClaimTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="signal" disabled={isPending}>
              {isPending ? "Saving..." : "Save Claim Update"}
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}
