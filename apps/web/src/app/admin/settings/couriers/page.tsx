import { Alert } from "@platform/ui";
import { requireAdminRouteAccess } from "@/lib/auth/dal";
import {
  getOrganizationIntegrations,
  getOrganizationSettings,
} from "@/features/settings/queries";
import { CourierPartnersManager } from "./courier-partners-manager";

export const dynamic = "force-dynamic";

export default async function AdminCourierSettingsPage() {
  const viewer = await requireAdminRouteAccess("/admin/settings/couriers");
  const [settings, couriers] = await Promise.all([
    getOrganizationSettings(),
    getOrganizationIntegrations("courier_partner"),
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
    <CourierPartnersManager
      organizationId={settings.organizationId}
      existingCouriers={couriers}
      canManage={canManage}
    />
  );
}
