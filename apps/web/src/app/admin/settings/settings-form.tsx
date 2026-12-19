"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Palette, ShieldCheck, Sliders } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Textarea,
} from "@platform/ui";
import { updateOrganizationSettingsAction } from "@/features/settings/actions";
import type { OrganizationSettingsDTO } from "@/features/settings/queries";

export function SettingsForm({
  settings,
  canManage,
}: {
  settings: OrganizationSettingsDTO;
  canManage: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ error?: string; success?: string } | null>(null);

  const [name, setName] = useState(settings.brand.name);
  const [shortMark, setShortMark] = useState(settings.brand.shortMark);
  const [legalName, setLegalName] = useState(settings.brand.legalName);
  const [tagline, setTagline] = useState(settings.brand.tagline);
  const [description, setDescription] = useState(settings.brand.description);
  const [supportEmail, setSupportEmail] = useState(settings.brand.contact.supportEmail);
  const [supportPhone, setSupportPhone] = useState(settings.brand.contact.supportPhone);

  const [repairPrefix, setRepairPrefix] = useState(settings.brand.idPrefixes.repair);
  const [orderPrefix, setOrderPrefix] = useState(settings.brand.idPrefixes.order);
  const [salePrefix, setSalePrefix] = useState(settings.brand.idPrefixes.sale);
  const [exchangePrefix, setExchangePrefix] = useState(settings.brand.idPrefixes.exchange);
  const [transferPrefix, setTransferPrefix] = useState(settings.brand.idPrefixes.transfer);
  const [warrantyPrefix, setWarrantyPrefix] = useState(settings.brand.idPrefixes.warranty);

  const [newDeviceWarrantyMonths, setNewDeviceWarrantyMonths] = useState(
    String(settings.brand.warrantyDefaults.newDeviceMonths)
  );
  const [refurbishedWarrantyMonths, setRefurbishedWarrantyMonths] = useState(
    String(settings.brand.warrantyDefaults.refurbishedDeviceMonths)
  );
  const [repairWarrantyDays, setRepairWarrantyDays] = useState(
    String(settings.brand.warrantyDefaults.repairServiceDays)
  );

  const [pricesTaxInclusive, setPricesTaxInclusive] = useState(settings.gstConfig.pricesTaxInclusive);
  const [defaultRepairGstBps, setDefaultRepairGstBps] = useState(
    String(settings.gstConfig.defaultRepairGstBps)
  );
  const [requireOtpForQuoteApproval, setRequireOtpForQuoteApproval] = useState(
    settings.repairConfig.requireOtpForQuoteApproval
  );

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await updateOrganizationSettingsAction({
        organizationId: settings.organizationId,
        name,
        shortMark,
        legalName,
        tagline,
        description,
        supportEmail,
        supportPhone,
        repairPrefix,
        orderPrefix,
        salePrefix,
        exchangePrefix,
        transferPrefix,
        warrantyPrefix,
        newDeviceWarrantyMonths: Number(newDeviceWarrantyMonths),
        refurbishedWarrantyMonths: Number(refurbishedWarrantyMonths),
        repairWarrantyDays: Number(repairWarrantyDays),
        pricesTaxInclusive,
        defaultRepairGstBps: Number(defaultRepairGstBps),
        requireOtpForQuoteApproval,
      });
      setFeedback(res);
    });
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Brand &amp; Platform Configuration
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live database configuration persisted in <code className="font-mono">organization_settings</code> and reflected across Storefront, Admin, Staff, Technician, and document prefixes.
          </p>
        </div>
        {canManage ? (
          <Button type="submit" variant="signal" disabled={isPending}>
            <CheckCircle2 className="h-4 w-4" />
            {isPending ? "Saving Changes..." : "Save Configuration"}
          </Button>
        ) : (
          <Badge variant="outline">Read-Only (settings.manage required)</Badge>
        )}
      </div>

      {feedback?.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback?.success ? <Alert variant="success">{feedback.success}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[var(--accent-champagne)]" />
                Centralized Brand Identity
              </CardTitle>
              <Badge variant="champagne">Tentative · Editable</Badge>
            </div>
            <CardDescription>
              Rename or rebrand without code edits; changes sync live to SSR metadata, headers, receipts, and footers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
              <Field label="Brand Display Name" htmlFor="st-name" required>
                <Input
                  id="st-name"
                  required
                  disabled={!canManage}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Short Mark" htmlFor="st-mark" required>
                <Input
                  id="st-mark"
                  required
                  maxLength={6}
                  disabled={!canManage}
                  value={shortMark}
                  onChange={(e) => setShortMark(e.target.value.toUpperCase())}
                />
              </Field>
            </div>

            <Field label="Registered Legal Name" htmlFor="st-legal" required>
              <Input
                id="st-legal"
                required
                disabled={!canManage}
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
              />
            </Field>

            <Field label="Storefront Headline / Tagline" htmlFor="st-tag" required>
              <Input
                id="st-tag"
                required
                disabled={!canManage}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
              />
            </Field>

            <Field label="Business Description" htmlFor="st-desc" required>
              <Textarea
                id="st-desc"
                rows={3}
                required
                disabled={!canManage}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Support Email" htmlFor="st-email" required>
                <Input
                  id="st-email"
                  type="email"
                  required
                  disabled={!canManage}
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                />
              </Field>
              <Field label="Support Phone" htmlFor="st-phone" required>
                <Input
                  id="st-phone"
                  required
                  disabled={!canManage}
                  value={supportPhone}
                  onChange={(e) => setSupportPhone(e.target.value)}
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Document Prefixes &amp; Warranty Defaults</CardTitle>
              <CardDescription>
                Prefixes stamped on generated invoices, orders, repairs, transfers, exchanges, and warranties.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <Field label="Order Prefix" htmlFor="px-ord">
                  <Input
                    id="px-ord"
                    disabled={!canManage}
                    value={orderPrefix}
                    onChange={(e) => setOrderPrefix(e.target.value.toUpperCase())}
                  />
                </Field>
                <Field label="POS Invoice Prefix" htmlFor="px-sal">
                  <Input
                    id="px-sal"
                    disabled={!canManage}
                    value={salePrefix}
                    onChange={(e) => setSalePrefix(e.target.value.toUpperCase())}
                  />
                </Field>
                <Field label="Repair Prefix" htmlFor="px-rep">
                  <Input
                    id="px-rep"
                    disabled={!canManage}
                    value={repairPrefix}
                    onChange={(e) => setRepairPrefix(e.target.value.toUpperCase())}
                  />
                </Field>
                <Field label="Exchange Prefix" htmlFor="px-exc">
                  <Input
                    id="px-exc"
                    disabled={!canManage}
                    value={exchangePrefix}
                    onChange={(e) => setExchangePrefix(e.target.value.toUpperCase())}
                  />
                </Field>
                <Field label="Transfer Prefix" htmlFor="px-trf">
                  <Input
                    id="px-trf"
                    disabled={!canManage}
                    value={transferPrefix}
                    onChange={(e) => setTransferPrefix(e.target.value.toUpperCase())}
                  />
                </Field>
                <Field label="Warranty Prefix" htmlFor="px-wrn">
                  <Input
                    id="px-wrn"
                    disabled={!canManage}
                    value={warrantyPrefix}
                    onChange={(e) => setWarrantyPrefix(e.target.value.toUpperCase())}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-3">
                <Field label="New Device (Months)" htmlFor="wr-new">
                  <Input
                    id="wr-new"
                    type="number"
                    min={0}
                    max={36}
                    disabled={!canManage}
                    value={newDeviceWarrantyMonths}
                    onChange={(e) => setNewDeviceWarrantyMonths(e.target.value)}
                  />
                </Field>
                <Field label="Used / Refurb (Months)" htmlFor="wr-ref">
                  <Input
                    id="wr-ref"
                    type="number"
                    min={0}
                    max={36}
                    disabled={!canManage}
                    value={refurbishedWarrantyMonths}
                    onChange={(e) => setRefurbishedWarrantyMonths(e.target.value)}
                  />
                </Field>
                <Field label="Repair Service (Days)" htmlFor="wr-rep">
                  <Input
                    id="wr-rep"
                    type="number"
                    min={0}
                    max={365}
                    disabled={!canManage}
                    value={repairWarrantyDays}
                    onChange={(e) => setRepairWarrantyDays(e.target.value)}
                  />
                </Field>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--accent-champagne)]" />
                GST &amp; Security Compliance Policy
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Default Repair GST (bps)" htmlFor="gst-bps">
                  <Input
                    id="gst-bps"
                    type="number"
                    min={0}
                    max={2800}
                    disabled={!canManage}
                    value={defaultRepairGstBps}
                    onChange={(e) => setDefaultRepairGstBps(e.target.value)}
                  />
                </Field>
                <div className="flex flex-col justify-end gap-2 pb-1">
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      disabled={!canManage}
                      checked={pricesTaxInclusive}
                      onChange={(e) => setPricesTaxInclusive(e.target.checked)}
                    />
                    Retail prices GST-inclusive
                  </label>
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      disabled={!canManage}
                      checked={requireOtpForQuoteApproval}
                      onChange={(e) => setRequireOtpForQuoteApproval(e.target.checked)}
                    />
                    Verify customer phone for quote decisions
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2 text-xs">
                <span className="font-medium">Store customer device PINs / passcodes</span>
                <Badge variant="success">Strictly Prohibited</Badge>
              </div>

              <div className="pt-2">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase text-[var(--text-muted)]">
                  <Palette className="h-3.5 w-3.5" />
                  Design Tokens Palette
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {Object.entries(settings.brand.palette).map(([label, hex]) => (
                    <div
                      key={label}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-2"
                    >
                      <div
                        className="h-5 w-full rounded border border-white/10"
                        style={{ backgroundColor: hex }}
                      />
                      <p className="mt-1 capitalize">{label}</p>
                      <p className="font-mono text-[10px] text-[var(--text-muted)]">{hex}</p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
