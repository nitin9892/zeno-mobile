import { defaultBrandConfig } from "@platform/config";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@platform/ui";

export default function AdminSettingsPage() {
  const { palette, idPrefixes, warrantyDefaults } = defaultBrandConfig;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Brand &amp; Platform Configuration</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Centralized brand values loaded from <code className="font-mono">@platform/config</code>. Runtime database overrides via <code className="font-mono">organization_settings</code> activate in Stage 2.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Brand Identity (Centralized)</CardTitle>
              <Badge variant="warning">Tentative Name</Badge>
            </div>
            <CardDescription>Updating one config source propagates across UI, receipts, and metadata.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
              <span className="text-[var(--text-muted)]">Display Name</span>
              <span className="font-semibold">{defaultBrandConfig.name}</span>
            </div>
            <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
              <span className="text-[var(--text-muted)]">Legal Name</span>
              <span>{defaultBrandConfig.legalName}</span>
            </div>
            <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
              <span className="text-[var(--text-muted)]">Currency / Locale</span>
              <span className="font-mono">{defaultBrandConfig.currency} ({defaultBrandConfig.locale})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Document Prefixes</span>
              <span className="font-mono text-xs">
                {Object.entries(idPrefixes).map(([k, v]) => `${k}:${v}`).join(" · ")}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Design System Palette &amp; Defaults</CardTitle>
            <CardDescription>Core color anchors and warranty policy baseline.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(palette).map(([label, hex]) => (
                <div
                  key={label}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-2.5"
                >
                  <div
                    className="h-8 w-full rounded border border-white/10"
                    style={{ backgroundColor: hex }}
                  />
                  <p className="mt-2 text-xs font-medium capitalize">{label}</p>
                  <p className="font-mono text-[11px] text-[var(--text-muted)]">{hex}</p>
                </div>
              ))}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Default warranties: New {warrantyDefaults.newDeviceMonths}m · Refurbished {warrantyDefaults.refurbishedDeviceMonths}m · Repair {warrantyDefaults.repairServiceDays}d
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
