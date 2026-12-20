"use client";

import { useState, useTransition } from "react";
import {
  CheckCircle2,
  MapPin,
  PlugZap,
  ShieldCheck,
  Truck,
  XCircle,
} from "lucide-react";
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
  cn,
} from "@platform/ui";
import {
  saveCourierPartnerAction,
  testCourierPartnerConnectionAction,
} from "@/features/settings/actions";
import type { OrganizationIntegrationDTO } from "@/features/settings/queries";

interface CourierPreset {
  provider: "shiprocket" | "delhivery" | "bluedart" | "dtdc" | "xpressbees" | "manual_dispatch";
  title: string;
  subtitle: string;
  requiresCredentials: boolean;
  userLabel: string;
  userPlaceholder: string;
  tokenLabel: string;
  tokenPlaceholder: string;
  hasSecondarySecret?: boolean;
  secondarySecretLabel?: string;
  defaultTrackingTemplate: string;
}

const COURIER_PRESETS: CourierPreset[] = [
  {
    provider: "shiprocket",
    title: "Shiprocket",
    subtitle: "Multi-carrier aggregator for Pan-India prepaid & COD dispatch + AWB automation",
    requiresCredentials: true,
    userLabel: "API User Email",
    userPlaceholder: "dispatch@example-retail.in",
    tokenLabel: "API Password",
    tokenPlaceholder: "Enter Shiprocket API user password",
    defaultTrackingTemplate: "https://shiprocket.co/tracking/{awb}",
  },
  {
    provider: "delhivery",
    title: "Delhivery One",
    subtitle: "Direct Express Air & Surface integration with PIN-code serviceability",
    requiresCredentials: true,
    userLabel: "Client / Account Name",
    userPlaceholder: "ZENOMOBILE_EXP",
    tokenLabel: "API Token",
    tokenPlaceholder: "Enter Delhivery Bearer Token",
    defaultTrackingTemplate: "https://www.delhivery.com/track/package/{awb}",
  },
  {
    provider: "bluedart",
    title: "BlueDart Insured Air",
    subtitle: "High-value insured smartphone air transit across metro & Tier-1/2 hubs",
    requiresCredentials: true,
    userLabel: "Login ID",
    userPlaceholder: "BLUEDART_LOGIN_ID",
    tokenLabel: "License Key",
    tokenPlaceholder: "Enter BlueDart license key",
    hasSecondarySecret: true,
    secondarySecretLabel: "API Tracking Key (Optional)",
    defaultTrackingTemplate: "https://www.bluedart.com/tracking?trackFor=0&trackNo={awb}",
  },
  {
    provider: "dtdc",
    title: "DTDC Express",
    subtitle: "Regional & national surface/air network for accessories & spare shipments",
    requiresCredentials: true,
    userLabel: "API Username",
    userPlaceholder: "DTDC_USER",
    tokenLabel: "API Access Token",
    tokenPlaceholder: "Enter DTDC token",
    defaultTrackingTemplate: "https://www.dtdc.in/tracking.asp?strCnno={awb}",
  },
  {
    provider: "xpressbees",
    title: "Xpressbees",
    subtitle: "Pan-India reverse buyback & prepaid parcel fulfillment",
    requiresCredentials: true,
    userLabel: "Account Email",
    userPlaceholder: "logistics@example-retail.in",
    tokenLabel: "API Secret / Token",
    tokenPlaceholder: "Enter Xpressbees key",
    defaultTrackingTemplate: "https://www.xpressbees.com/shipment/tracking?awbNo={awb}",
  },
  {
    provider: "manual_dispatch",
    title: "Branch Runner / Self Dispatch",
    subtitle: "Same-city local courier or customer counter pickup with manual tracking reference",
    requiresCredentials: false,
    userLabel: "Dispatch Desk Contact",
    userPlaceholder: "Mumbai Flagship Desk",
    tokenLabel: "Unused",
    tokenPlaceholder: "",
    defaultTrackingTemplate: "",
  },
];

export function CourierPartnersManager({
  organizationId,
  existingCouriers,
  canManage,
}: {
  organizationId: string;
  existingCouriers: OrganizationIntegrationDTO[];
  canManage: boolean;
}) {
  const [selectedProvider, setSelectedProvider] =
    useState<CourierPreset["provider"]>("shiprocket");
  const [feedback, setFeedback] = useState<{ error?: string; success?: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const existingMap = new Map(existingCouriers.map((c) => [c.provider, c]));
  const preset =
    COURIER_PRESETS.find((c) => c.provider === selectedProvider) ?? COURIER_PRESETS[0]!;

  function buildFormState(provider: CourierPreset["provider"]) {
    const p = COURIER_PRESETS.find((c) => c.provider === provider) ?? COURIER_PRESETS[0]!;
    const row = existingMap.get(provider);
    const pub = row?.publicConfig ?? {};
    return {
      displayName: row?.displayName ?? p.title,
      isEnabled: row?.isEnabled ?? provider === "manual_dispatch",
      isDefault: row?.isDefault ?? false,
      mode: row?.mode ?? ("live" as const),
      apiEmailOrUser: String(pub.apiEmailOrUser ?? ""),
      pickupLocationCode: String(pub.pickupLocationCode ?? "MUM-BKC Hub"),
      channelId: String(pub.channelId ?? ""),
      accountCode: String(pub.accountCode ?? ""),
      trackingUrlTemplate: String(pub.trackingUrlTemplate ?? p.defaultTrackingTemplate),
      codSupported: Boolean(pub.codSupported ?? false),
      insuredAirDefault: pub.insuredAirDefault !== false,
      apiTokenOrPassword: "",
      apiSecretKey: "",
    };
  }

  const [form, setForm] = useState(() => buildFormState("shiprocket"));

  function selectProvider(provider: CourierPreset["provider"]) {
    setSelectedProvider(provider);
    setForm(buildFormState(provider));
    setFeedback(null);
  }

  const currentRow = existingMap.get(selectedProvider);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveCourierPartnerAction({
        organizationId,
        provider: selectedProvider,
        displayName: form.displayName,
        isEnabled: form.isEnabled,
        isDefault: form.isDefault,
        mode: form.mode,
        apiEmailOrUser: form.apiEmailOrUser,
        pickupLocationCode: form.pickupLocationCode,
        channelId: form.channelId,
        accountCode: form.accountCode,
        trackingUrlTemplate: form.trackingUrlTemplate,
        codSupported: form.codSupported,
        insuredAirDefault: form.insuredAirDefault,
        apiTokenOrPassword: form.apiTokenOrPassword,
        apiSecretKey: form.apiSecretKey,
      });
      setFeedback(res);
      if (res.success) {
        setForm((prev) => ({ ...prev, apiTokenOrPassword: "", apiSecretKey: "" }));
      }
    });
  }

  function handleTestConnection() {
    setFeedback(null);
    startTransition(async () => {
      const res = await testCourierPartnerConnectionAction({
        organizationId,
        provider: selectedProvider,
        mode: form.mode,
        apiEmailOrUser: form.apiEmailOrUser,
        apiTokenOrPassword: form.apiTokenOrPassword || undefined,
        apiSecretKey: form.apiSecretKey || undefined,
        accountCode: form.accountCode,
        pickupLocationCode: form.pickupLocationCode,
      });
      setFeedback(res);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Courier Partners &amp; Logistics Credentials
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage Shiprocket, Delhivery, BlueDart, and branch courier credentials. Active partners sync directly to Staff &amp; Admin order dispatch screens.
          </p>
        </div>
        {!canManage ? (
          <Badge variant="outline">Read-Only (settings.manage required)</Badge>
        ) : (
          <Badge variant="champagne">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Owner-Scoped Vault
          </Badge>
        )}
      </div>

      {feedback?.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback?.success ? <Alert variant="success">{feedback.success}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Courier Partner Cards */}
        <div className="space-y-3 lg:col-span-5">
          {COURIER_PRESETS.map((item) => {
            const saved = existingMap.get(item.provider);
            const active = selectedProvider === item.provider;

            return (
              <button
                key={item.provider}
                type="button"
                onClick={() => selectProvider(item.provider)}
                className={cn(
                  "w-full rounded-2xl border p-4 text-left transition-colors cursor-pointer",
                  active
                    ? "border-[var(--accent-signal)] bg-[var(--surface-ivory)] ring-1 ring-[var(--accent-signal)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-card)] hover:border-[var(--accent-champagne)]"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-[var(--accent-champagne)]" />
                      <span className="font-semibold text-[var(--text-primary)]">{item.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.subtitle}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {saved?.isEnabled ? (
                      <Badge variant="success">Active</Badge>
                    ) : (
                      <Badge variant="outline">Off</Badge>
                    )}
                    {saved?.isDefault ? <Badge variant="champagne">Default</Badge> : null}
                  </div>
                </div>

                {saved ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {String(saved.publicConfig.pickupLocationCode || "Default Hub")}
                    </span>
                    {saved.secretHints.apiTokenOrPassword ? (
                      <span>· Key {saved.secretHints.apiTokenOrPassword}</span>
                    ) : null}
                    {saved.lastVerificationStatus === "valid" ? (
                      <span className="inline-flex items-center gap-1 text-emerald-500">
                        <CheckCircle2 className="h-3 w-3" /> Auth Verified
                      </span>
                    ) : saved.lastVerificationStatus === "failed" ? (
                      <span className="inline-flex items-center gap-1 text-red-400">
                        <XCircle className="h-3 w-3" /> Auth Error
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Selected Courier Credentials Form */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-[var(--accent-champagne)]" />
                  {preset.title} Credentials
                </CardTitle>
                <CardDescription className="mt-1">{preset.subtitle}</CardDescription>
              </div>
              {currentRow?.lastVerifiedAt ? (
                <Badge
                  variant={
                    currentRow.lastVerificationStatus === "valid"
                      ? "success"
                      : currentRow.lastVerificationStatus === "failed"
                        ? "danger"
                        : "champagne"
                  }
                >
                  {currentRow.lastVerificationStatus}
                </Badge>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-5">
              {/* Mode Radio Toggle */}
              <fieldset className="space-y-2">
                <legend className="text-xs font-medium text-[var(--text-secondary)]">
                  API Mode
                </legend>
                <div className="flex flex-wrap gap-3">
                  {(["live", "sandbox"] as const).map((modeOption) => (
                    <label
                      key={modeOption}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium",
                        form.mode === modeOption
                          ? "border-[var(--accent-signal)] bg-[var(--surface-ivory)]"
                          : "border-[var(--border-default)] bg-[var(--surface-elevated)]"
                      )}
                    >
                      <input
                        type="radio"
                        name="courier-mode"
                        disabled={!canManage}
                        checked={form.mode === modeOption}
                        onChange={() => setForm((p) => ({ ...p, mode: modeOption }))}
                        className="h-3.5 w-3.5 accent-[var(--accent-signal)]"
                      />
                      <span>
                        {modeOption === "live" ? "Live Dispatch" : "Staging / Sandbox"}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Display Name (Dispatch UI)" htmlFor="cr-display" required>
                  <Input
                    id="cr-display"
                    required
                    disabled={!canManage}
                    value={form.displayName}
                    onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                  />
                </Field>

                <Field
                  label="Pickup Location / Warehouse Name"
                  htmlFor="cr-pickup"
                  hint="Must match your warehouse/pickup alias in courier portal"
                >
                  <Input
                    id="cr-pickup"
                    disabled={!canManage}
                    value={form.pickupLocationCode}
                    placeholder="MUM-BKC Hub"
                    onChange={(e) => setForm((p) => ({ ...p, pickupLocationCode: e.target.value }))}
                  />
                </Field>

                <Field label={preset.userLabel} htmlFor="cr-user">
                  <Input
                    id="cr-user"
                    disabled={!canManage}
                    value={form.apiEmailOrUser}
                    placeholder={preset.userPlaceholder}
                    onChange={(e) => setForm((p) => ({ ...p, apiEmailOrUser: e.target.value }))}
                  />
                </Field>

                {preset.requiresCredentials ? (
                  <Field
                    label={preset.tokenLabel}
                    htmlFor="cr-token"
                    hint={
                      currentRow?.secretHints.apiTokenOrPassword
                        ? `Saved: ${currentRow.secretHints.apiTokenOrPassword} (leave blank to retain)`
                        : "Stored encrypted — never sent back to browser clients"
                    }
                  >
                    <Input
                      id="cr-token"
                      type="password"
                      autoComplete="new-password"
                      disabled={!canManage}
                      value={form.apiTokenOrPassword}
                      placeholder={
                        currentRow?.secretHints.apiTokenOrPassword
                          ? "•••••••• (unchanged)"
                          : preset.tokenPlaceholder
                      }
                      onChange={(e) =>
                        setForm((p) => ({ ...p, apiTokenOrPassword: e.target.value }))
                      }
                    />
                  </Field>
                ) : null}

                <Field label="Channel / Store ID (Optional)" htmlFor="cr-channel">
                  <Input
                    id="cr-channel"
                    disabled={!canManage}
                    value={form.channelId}
                    placeholder="e.g. Custom Channel ID"
                    onChange={(e) => setForm((p) => ({ ...p, channelId: e.target.value }))}
                  />
                </Field>

                <Field label="Customer / Account Code (Optional)" htmlFor="cr-acct">
                  <Input
                    id="cr-acct"
                    disabled={!canManage}
                    value={form.accountCode}
                    placeholder="Courier billing / area code"
                    onChange={(e) => setForm((p) => ({ ...p, accountCode: e.target.value }))}
                  />
                </Field>
              </div>

              {preset.hasSecondarySecret ? (
                <Field
                  label={preset.secondarySecretLabel ?? "Secondary API Key"}
                  htmlFor="cr-sec2"
                  hint={
                    currentRow?.secretHints.apiSecretKey
                      ? `Saved: ${currentRow.secretHints.apiSecretKey} (leave blank to retain)`
                      : undefined
                  }
                >
                  <Input
                    id="cr-sec2"
                    type="password"
                    autoComplete="new-password"
                    disabled={!canManage}
                    value={form.apiSecretKey}
                    placeholder={
                      currentRow?.secretHints.apiSecretKey ? "•••••••• (unchanged)" : "Optional key"
                    }
                    onChange={(e) => setForm((p) => ({ ...p, apiSecretKey: e.target.value }))}
                  />
                </Field>
              ) : null}

              <Field
                label="Tracking URL Template"
                htmlFor="cr-track-url"
                hint="Use {awb} where the shipment AWB number should appear"
              >
                <Input
                  id="cr-track-url"
                  disabled={!canManage}
                  value={form.trackingUrlTemplate}
                  placeholder="https://shiprocket.co/tracking/{awb}"
                  onChange={(e) =>
                    setForm((p) => ({ ...p, trackingUrlTemplate: e.target.value }))
                  }
                />
              </Field>

              <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/60 p-4 text-xs sm:grid-cols-2">
                <label className="flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={form.isEnabled}
                    onChange={(e) => setForm((p) => ({ ...p, isEnabled: e.target.checked }))}
                  />
                  Enable courier for order shipping
                </label>
                <label className="flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={form.isDefault}
                    onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked }))}
                  />
                  Default courier partner
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={form.codSupported}
                    onChange={(e) => setForm((p) => ({ ...p, codSupported: e.target.checked }))}
                  />
                  COD parcels enabled
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={form.insuredAirDefault}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, insuredAirDefault: e.target.checked }))
                    }
                  />
                  Insured high-value transit default
                </label>
              </div>

              {currentRow?.lastVerificationMessage ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  Last check: {currentRow.lastVerificationMessage}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!canManage || isPending}
                  onClick={handleTestConnection}
                >
                  <PlugZap className="h-4 w-4" aria-hidden="true" />
                  Test Connection
                </Button>
                <Button type="submit" variant="signal" disabled={!canManage || isPending}>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {isPending ? "Saving..." : "Save Courier Credentials"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
