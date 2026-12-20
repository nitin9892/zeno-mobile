import { Alert } from "@platform/ui";
import { requireAdminRouteAccess } from "@/lib/auth/dal";
import { getOrganizationSettings } from "@/features/settings/queries";
import { SettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const viewer = await requireAdminRouteAccess("/admin/settings");
  const settings = await getOrganizationSettings();

  if (!settings) {
    return (
      <Alert variant="warning" title="Organization Settings Unavailable">
        Unable to load configuration row from organization_settings.
      </Alert>
    );
  }

  const canManage =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("settings.manage"));

  return <SettingsForm settings={settings} canManage={canManage} />;
}
