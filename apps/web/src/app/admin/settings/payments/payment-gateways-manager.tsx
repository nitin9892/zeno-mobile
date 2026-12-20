"use client";

import { useState, useTransition } from "react";
import {
  CheckCircle2,
  CreditCard,
  KeyRound,
  PlugZap,
  ShieldCheck,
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
  savePaymentGatewayAction,
  testPaymentGatewayConnectionAction,
} from "@/features/settings/actions";
import type { OrganizationIntegrationDTO } from "@/features/settings/queries";

interface GatewayPreset {
  provider: "razorpay" | "cashfree" | "payu" | "phonepe" | "stripe" | "cod_offline";
  title: string;
  subtitle: string;
  requiresApiKeys: boolean;
  publicKeyLabel: string;
  publicKeyPlaceholder: string;
  merchantIdLabel?: string;
  secretLabel: string;
  webhookPath?: string;
}

const GATEWAY_PRESETS: GatewayPreset[] = [
  {
    provider: "razorpay",
    title: "Razorpay",
    subtitle: "UPI, Cards, Netbanking & EMI for Pan-India retail checkout + repair payments",
    requiresApiKeys: true,
    publicKeyLabel: "Key ID",
    publicKeyPlaceholder: "rzp_live_... or rzp_test_...",
    merchantIdLabel: "Merchant Account ID (Optional)",
    secretLabel: "Key Secret",
    webhookPath: "/api/webhooks/razorpay",
  },
  {
    provider: "cashfree",
    title: "Cashfree Payments",
    subtitle: "Instant UPI Intent, Cards & Easy Split settlements",
    requiresApiKeys: true,
    publicKeyLabel: "App ID / Client ID",
    publicKeyPlaceholder: "CF_APP_...",
    merchantIdLabel: "Merchant ID (Optional)",
    secretLabel: "Client Secret Key",
  },
  {
    provider: "payu",
    title: "PayU India",
    subtitle: "Cards, EMI & Netbanking gateway with GST invoice reconciliation",
    requiresApiKeys: true,
    publicKeyLabel: "Merchant Key",
    publicKeyPlaceholder: "gtKFFx...",
    merchantIdLabel: "Merchant ID",
    secretLabel: "Merchant Salt",
  },
  {
    provider: "phonepe",
    title: "PhonePe Business",
    subtitle: "Direct UPI PG Switch for zero-friction mobile checkouts",
    requiresApiKeys: true,
    publicKeyLabel: "Salt Index",
    publicKeyPlaceholder: "1",
    merchantIdLabel: "Merchant ID (MID)",
    secretLabel: "Salt Key",
  },
  {
    provider: "stripe",
    title: "Stripe",
    subtitle: "International & corporate card settlement gateway",
    requiresApiKeys: true,
    publicKeyLabel: "Publishable Key",
    publicKeyPlaceholder: "pk_live_... or pk_test_...",
    secretLabel: "Secret Key",
  },
  {
    provider: "cod_offline",
    title: "COD & Pay at Branch",
    subtitle: "Cash on Delivery for eligible PINs and UPI/Card settlement at pickup counters",
    requiresApiKeys: false,
    publicKeyLabel: "Settlement Policy Label",
    publicKeyPlaceholder: "Standard Branch Settlement",
    secretLabel: "Unused",
  },
];

export function PaymentGatewaysManager({
  organizationId,
  existingIntegrations,
  canManage,
}: {
  organizationId: string;
  existingIntegrations: OrganizationIntegrationDTO[];
  canManage: boolean;
}) {
  const [selectedProvider, setSelectedProvider] =
    useState<GatewayPreset["provider"]>("razorpay");
  const [feedback, setFeedback] = useState<{ error?: string; success?: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const existingMap = new Map(existingIntegrations.map((i) => [i.provider, i]));
  const preset =
    GATEWAY_PRESETS.find((g) => g.provider === selectedProvider) ?? GATEWAY_PRESETS[0]!;

  function buildFormState(provider: GatewayPreset["provider"]) {
    const p = GATEWAY_PRESETS.find((g) => g.provider === provider) ?? GATEWAY_PRESETS[0]!;
    const row = existingMap.get(provider);
    const pub = row?.publicConfig ?? {};
    return {
      displayName: row?.displayName ?? p.title,
      isEnabled: row?.isEnabled ?? provider === "cod_offline",
      isDefault: row?.isDefault ?? false,
      mode: row?.mode ?? ("sandbox" as const),
      publicKey: String(pub.publicKey ?? ""),
      merchantId: String(pub.merchantId ?? ""),
      acceptUpi: pub.acceptUpi !== false,
      acceptCards: pub.acceptCards !== false,
      acceptNetbanking: pub.acceptNetbanking !== false,
      codMaxOrderRupees: String(pub.codMaxOrderRupees ?? 25000),
      apiSecret: "",
      webhookSecret: "",
    };
  }

  const [form, setForm] = useState(() => buildFormState("razorpay"));

  function selectProvider(provider: GatewayPreset["provider"]) {
    setSelectedProvider(provider);
    setForm(buildFormState(provider));
    setFeedback(null);
  }

  const currentRow = existingMap.get(selectedProvider);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await savePaymentGatewayAction({
        organizationId,
        provider: selectedProvider,
        displayName: form.displayName,
        isEnabled: form.isEnabled,
        isDefault: form.isDefault,
        mode: form.mode,
        publicKey: form.publicKey,
        merchantId: form.merchantId,
        apiSecret: form.apiSecret,
        webhookSecret: form.webhookSecret,
        acceptUpi: form.acceptUpi,
        acceptCards: form.acceptCards,
        acceptNetbanking: form.acceptNetbanking,
        codMaxOrderRupees: Number(form.codMaxOrderRupees || 25000),
      });
      setFeedback(res);
      if (res.success) {
        setForm((prev) => ({ ...prev, apiSecret: "", webhookSecret: "" }));
      }
    });
  }

  function handleTest() {
    setFeedback(null);
    startTransition(async () => {
      const res = await testPaymentGatewayConnectionAction({
        organizationId,
        provider: selectedProvider,
        mode: form.mode,
        publicKey: form.publicKey,
        apiSecret: form.apiSecret || undefined,
      });
      setFeedback(res);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Payment Gateway Setup</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Configure payment processors, merchant credentials, test/live modes, and webhook secrets. Keys are AES-256-GCM encrypted server-side and restricted to Owner role.
          </p>
        </div>
        {!canManage ? (
          <Badge variant="outline">Read-Only (settings.manage required)</Badge>
        ) : (
          <Badge variant="champagne">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Encrypted at Rest
          </Badge>
        )}
      </div>

      {feedback?.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback?.success ? <Alert variant="success">{feedback.success}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Gateway Provider Selector Cards */}
        <div className="space-y-3 lg:col-span-5">
          {GATEWAY_PRESETS.map((item) => {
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
                      <CreditCard className="h-4 w-4 text-[var(--accent-champagne)]" />
                      <span className="font-semibold text-[var(--text-primary)]">{item.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.subtitle}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {saved?.isEnabled ? (
                      <Badge variant="success">Enabled</Badge>
                    ) : (
                      <Badge variant="outline">Disabled</Badge>
                    )}
                    {saved?.isDefault ? <Badge variant="champagne">Default</Badge> : null}
                  </div>
                </div>

                {saved ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                    <span className="font-mono uppercase">{saved.mode}</span>
                    {saved.secretHints.apiSecret ? (
                      <span>· Secret {saved.secretHints.apiSecret}</span>
                    ) : null}
                    {saved.lastVerificationStatus === "valid" ? (
                      <span className="inline-flex items-center gap-1 text-emerald-500">
                        <CheckCircle2 className="h-3 w-3" /> Verified
                      </span>
                    ) : saved.lastVerificationStatus === "failed" ? (
                      <span className="inline-flex items-center gap-1 text-red-400">
                        <XCircle className="h-3 w-3" /> Verify failed
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Selected Gateway Configuration Editor */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[var(--accent-champagne)]" />
                  Configure {preset.title}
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
              {/* Mode Radio Selector */}
              <fieldset className="space-y-2">
                <legend className="text-xs font-medium text-[var(--text-secondary)]">
                  Environment Mode
                </legend>
                <div className="flex flex-wrap gap-3">
                  {(["sandbox", "live"] as const).map((modeOption) => (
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
                        name="pg-mode"
                        disabled={!canManage}
                        checked={form.mode === modeOption}
                        onChange={() => setForm((p) => ({ ...p, mode: modeOption }))}
                        className="h-3.5 w-3.5 accent-[var(--accent-signal)]"
                      />
                      <span className="capitalize">
                        {modeOption === "sandbox" ? "Test / Sandbox Mode" : "Live Production Mode"}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Display Label (Checkout)" htmlFor="pg-display" required>
                  <Input
                    id="pg-display"
                    required
                    disabled={!canManage}
                    value={form.displayName}
                    onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                  />
                </Field>
                <Field label={preset.publicKeyLabel} htmlFor="pg-pub">
                  <Input
                    id="pg-pub"
                    disabled={!canManage}
                    value={form.publicKey}
                    placeholder={preset.publicKeyPlaceholder}
                    onChange={(e) => setForm((p) => ({ ...p, publicKey: e.target.value }))}
                  />
                </Field>
              </div>

              {preset.requiresApiKeys ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {preset.merchantIdLabel ? (
                    <Field label={preset.merchantIdLabel} htmlFor="pg-mid">
                      <Input
                        id="pg-mid"
                        disabled={!canManage}
                        value={form.merchantId}
                        onChange={(e) => setForm((p) => ({ ...p, merchantId: e.target.value }))}
                      />
                    </Field>
                  ) : null}

                  <Field
                    label={preset.secretLabel}
                    htmlFor="pg-secret"
                    hint={
                      currentRow?.secretHints.apiSecret
                        ? `Saved: ${currentRow.secretHints.apiSecret} (leave blank to retain)`
                        : "Stored encrypted — never exposed to browser clients"
                    }
                  >
                    <Input
                      id="pg-secret"
                      type="password"
                      autoComplete="new-password"
                      disabled={!canManage}
                      value={form.apiSecret}
                      placeholder={currentRow?.secretHints.apiSecret ? "•••••••• (unchanged)" : "Enter secret key"}
                      onChange={(e) => setForm((p) => ({ ...p, apiSecret: e.target.value }))}
                    />
                  </Field>

                  <Field
                    label="Webhook Signing Secret"
                    htmlFor="pg-wh"
                    hint={
                      currentRow?.secretHints.webhookSecret
                        ? `Saved: ${currentRow.secretHints.webhookSecret} (leave blank to retain)`
                        : "Used to validate HMAC payment notifications"
                    }
                  >
                    <Input
                      id="pg-wh"
                      type="password"
                      autoComplete="new-password"
                      disabled={!canManage}
                      value={form.webhookSecret}
                      placeholder={
                        currentRow?.secretHints.webhookSecret ? "•••••••• (unchanged)" : "whsec_..."
                      }
                      onChange={(e) => setForm((p) => ({ ...p, webhookSecret: e.target.value }))}
                    />
                  </Field>
                </div>
              ) : (
                <Field
                  label="Maximum Cash on Delivery Amount (INR)"
                  htmlFor="pg-cod-max"
                  hint="High-value flagship phones above this cap require online/UPI payment."
                >
                  <Input
                    id="pg-cod-max"
                    type="number"
                    min={0}
                    max={1000000}
                    disabled={!canManage}
                    value={form.codMaxOrderRupees}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, codMaxOrderRupees: e.target.value }))
                    }
                  />
                </Field>
              )}

              {preset.webhookPath ? (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3 text-xs">
                  <p className="font-semibold text-[var(--text-primary)]">Webhook Endpoint Path</p>
                  <p className="mt-1 font-mono text-[var(--text-secondary)]">
                    {preset.webhookPath}
                  </p>
                </div>
              ) : null}

              <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/60 p-4 text-xs sm:grid-cols-2">
                <label className="flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={form.isEnabled}
                    onChange={(e) => setForm((p) => ({ ...p, isEnabled: e.target.checked }))}
                  />
                  Enable this gateway in checkout
                </label>
                <label className="flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={form.isDefault}
                    onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked }))}
                  />
                  Set as primary default gateway
                </label>
                {preset.requiresApiKeys ? (
                  <>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        disabled={!canManage}
                        checked={form.acceptUpi}
                        onChange={(e) => setForm((p) => ({ ...p, acceptUpi: e.target.checked }))}
                      />
                      Accept UPI &amp; QR
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        disabled={!canManage}
                        checked={form.acceptCards}
                        onChange={(e) => setForm((p) => ({ ...p, acceptCards: e.target.checked }))}
                      />
                      Accept Debit / Credit Cards
                    </label>
                  </>
                ) : null}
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
                  onClick={handleTest}
                >
                  <PlugZap className="h-4 w-4" aria-hidden="true" />
                  Verify Credentials
                </Button>
                <Button type="submit" variant="signal" disabled={!canManage || isPending}>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {isPending ? "Saving..." : "Save Gateway Settings"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
