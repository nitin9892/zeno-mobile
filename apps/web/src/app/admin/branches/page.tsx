import { Building2 } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import {
  Badge,
  Button,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/ui";
import { toggleBranchStatusAction } from "./actions";
import { CreateBranchModal, EditBranchCapabilitiesModal } from "./branch-form";

export default async function AdminBranchesPage() {
  const viewer = await requireAdminRouteAccess("/admin/branches");
  const supabase = await createSupabaseServerClient();

  const { data: branches } = await supabase
    .from("branches")
    .select("*")
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Branches &amp; Operational Hubs</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Multi-branch capabilities, GSTIN details, and retail/service availability enforced by RLS.
          </p>
        </div>
        {viewer.isOrgOwner ? <CreateBranchModal /> : null}
      </div>

      {branches && branches.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>City / PIN</TableHead>
              <TableHead>Capabilities</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {branches.map((branch) => {
              const canManage = viewerHasBranchPermission(viewer, branch.id, "branches.manage");
              return (
                <TableRow key={branch.id}>
                  <TableCell className="font-mono text-xs font-semibold">{branch.code}</TableCell>
                  <TableCell>
                    <p className="font-medium">{branch.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {branch.gstin ? `GSTIN: ${branch.gstin}` : "No GSTIN set"}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs">
                    {branch.city}, {branch.state} · <span className="font-mono">{branch.postal_code}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {branch.is_warehouse ? <Badge variant="warning">Warehouse</Badge> : null}
                      {branch.supports_retail ? <Badge variant="neutral">Retail</Badge> : null}
                      {branch.supports_repairs ? <Badge variant="neutral">Repairs</Badge> : null}
                      {branch.supports_buyback ? <Badge variant="neutral">Buyback</Badge> : null}
                      {branch.supports_pan_india_shipping ? (
                        <Badge variant="champagne">Pan-India</Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={branch.is_active ? "success" : "danger"}>
                      {branch.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {canManage ? (
                      <div className="flex items-center justify-end gap-1">
                        <EditBranchCapabilitiesModal branch={branch} />
                        <form
                          action={toggleBranchStatusAction.bind(null, branch.id, !branch.is_active)}
                        >
                          <Button type="submit" variant="outline" size="sm">
                            {branch.is_active ? "Deactivate" : "Activate"}
                          </Button>
                        </form>
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">Scoped View</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No branches visible"
          description="No branches matched your organization or branch permissions."
        />
      )}
    </div>
  );
}
