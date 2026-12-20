import { Alert } from "@platform/ui";
import { requirePortalAccess } from "@/lib/auth/dal";
import {
  getOrganizationIntegrations,
  getOrganizationSettings,
} from "@/features/settings/queries";
import { PaymentGatewaysManager } from "./payment-gateways-manager";

export const dynamic = "force-dynamic";

export default async function AdminPaymentGatewaySettingsPage() {
  const viewer = await requirePortalAccess("admin");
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

  return (
    <PaymentGatewaysManager
      organizationId={settings.organizationId}
      existingIntegrations={integrations}
      canManage={canManage}
    />
  );
}
