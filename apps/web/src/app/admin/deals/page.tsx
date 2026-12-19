import { requirePortalAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getAdminDealsData } from "@/features/deals/queries";
import { DealsManager } from "./deals-manager";

export const dynamic = "force-dynamic";

export default async function AdminDealsPage() {
  const viewer = await requirePortalAccess("admin");
  const { campaigns, variants, branches } = await getAdminDealsData();

  const canManage =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) =>
      viewerHasBranchPermission(viewer, b.branchId, "deals.manage")
    );

  return (
    <DealsManager
      campaigns={campaigns}
      variants={variants}
      branches={branches}
      canManage={canManage}
    />
  );
}
