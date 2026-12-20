import { Alert } from "@platform/ui";
import { requireAdminRouteAccess } from "@/lib/auth/dal";
import { getPublicCatalogueImageUrl } from "@/features/catalogue/queries";
import {
  getOrganizationIntegrations,
  getOrganizationSettings,
} from "@/features/settings/queries";
import { PaymentGatewaysManager } from "./payment-gateways-manager";

export const dynamic = "force-dynamic";

export default async function AdminPaymentGatewaySettingsPage() {
  const viewer = await requireAdminRouteAccess("/admin/settings/payments");
  const [settings, integrations] = await Promise.all([
    getOrganizationSettings(),
    getOrganizationIntegrations("payment_gateway"),
  ]);

  if (!settings) {
    return (
      <Alert variant="warning" title="Organization Settings Unavailable">
        Unable to resolve organization configuration context.
      </Alert>
    );
  }

  const canManage =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("settings.manage"));

  const qrUrlsByProvider: Record<string, string> = {};
  for (const row of integrations) {
    const qrPath =
      typeof row.publicConfig.qrCodePath === "string" ? row.publicConfig.qrCodePath.trim() : "";
    if (qrPath) {
      qrUrlsByProvider[row.provider] = getPublicCatalogueImageUrl(qrPath);
    }
  }

  return (
    <PaymentGatewaysManager
      organizationId={settings.organizationId}
      existingIntegrations={integrations}
      qrUrlsByProvider={qrUrlsByProvider}
      canManage={canManage}
    />
  );
}
