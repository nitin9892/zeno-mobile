import Link from "next/link";
import { Wrench } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import type { RepairStatus } from "@platform/types";
import { requireAdminRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getMergedDeviceCatalog } from "@/features/catalogue/device-catalog";
import { getRepairsManagementData } from "@/features/repairs/queries";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  cn,
} from "@platform/ui";
import {
  RepairOperationsPanel,
  type RepairTicketManagementRow,
} from "@/components/repairs/repair-operations-panel";
import { SparePartModal } from "./spare-part-modal";

export const dynamic = "force-dynamic";

export default async function AdminRepairsPage({
  searchParams,
}: {
  searchParams: Promise<{ branchId?: string }>;
}) {
  const viewer = await requireAdminRouteAccess("/admin/repairs");
  const sp = await searchParams;
  const branchFilterId = sp.branchId || null;

  const [data, deviceCatalog] = await Promise.all([
    getRepairsManagementData(branchFilterId),
    getMergedDeviceCatalog(),
  ]);

  const tickets: RepairTicketManagementRow[] = data.tickets.map((t) => {
    const branch = Array.isArray(t.branches) ? t.branches[0] : t.branches;
    const customer = Array.isArray(t.customers) ? t.customers[0] : t.customers;
    const quotesArr = Array.isArray(t.repair_quotations)
      ? t.repair_quotations
      : t.repair_quotations
        ? [t.repair_quotations]
        : [];
    const quotes = quotesArr
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const approvedQuote = quotes.find((q) => q.id === t.approved_quotation_id);
    const latestQuote = quotes[0];
    const warranty = (t.warranties ?? [])[0];
    const latestDiag = (t.diagnostics ?? [])[0];

    return {
      id: t.id,
      branchId: t.branch_id,
      branchCode: branch?.code ?? "",
      branchName: branch?.name ?? "",
      repairCode: t.repair_code,
      customerName: customer?.full_name ?? "Customer",
      customerPhone: customer?.phone ?? "",
      deviceBrand: t.device_brand,
      deviceModel: t.device_model,
      imeiLast4: t.imei_last4,
      issueCategory: t.issue_category,
      reportedIssue: t.reported_issue,
      status: t.status as RepairStatus,
      assignedTechnicianId: t.assigned_technician_id,
      approvedQuotationTotalPaise: approvedQuote?.total_paise ?? null,
      latestQuoteNumber: latestQuote?.quote_number ?? null,
      latestQuoteStatus: latestQuote?.status ?? null,
      warrantyNumber: warranty?.warranty_number ?? null,
      bookedAt: t.booked_at,
      diagnosticsSummary: latestDiag?.findings ?? null,
      pendingParts: (t.part_usage ?? [])
        .filter((pu) => pu.status === "requested")
        .map((pu) => {
          const spItem = Array.isArray(pu.spare_parts) ? pu.spare_parts[0] : pu.spare_parts;
          return {
            id: pu.id,
            partName: spItem?.name ?? "Part",
            partSku: spItem?.part_sku ?? "",
            quantity: pu.quantity,
          };
        }),
    };
  });

  const permissions = {
    canIntake:
      viewer.isOrgOwner ||
      viewer.branchMemberships.some((b) => b.permissions.includes("repairs.intake")),
    canQuote:
      viewer.isOrgOwner ||
      viewer.branchMemberships.some((b) => b.permissions.includes("repairs.quote")),
    canQc:
      viewer.isOrgOwner ||
      viewer.branchMemberships.some((b) => b.permissions.includes("repairs.qc")),
    canHandover:
      viewer.isOrgOwner ||
      viewer.branchMemberships.some((b) => b.permissions.includes("repairs.handover")),
  };

  const canManageParts =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some(
      (b) =>
        viewerHasBranchPermission(viewer, b.branchId, "inventory.adjust") ||
        viewerHasBranchPermission(viewer, b.branchId, "purchases.manage")
    );

  const openJobs = tickets.filter((t) => !["delivered", "cancelled"].includes(t.status)).length;
  const approvedValuePaise = tickets.reduce(
    (sum, t) => sum + (t.approvedQuotationTotalPaise ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Repair Operations &amp; Spares</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Oversee technician workload, customer quote approvals, QC pass gates, spare parts inventory, and repair service warranties.
          </p>
        </div>
        {canManageParts && data.branches.length > 0 ? (
          <SparePartModal branches={data.branches} defaultBranchId={branchFilterId} />
        ) : null}
      </div>

      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[var(--text-muted)] uppercase">Branch Filter:</span>
          <Link
            href="/admin/repairs"
            className={cn(
              "rounded-lg px-2.5 py-1.5 font-medium",
              !branchFilterId
                ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            )}
          >
            All Accessible
          </Link>
          {data.branches.map((b) => (
            <Link
              key={b.id}
              href={`/admin/repairs?branchId=${b.id}`}
              className={cn(
                "rounded-lg px-2.5 py-1.5 font-medium",
                branchFilterId === b.id
                  ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
              )}
            >
              {b.code}
            </Link>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Active Tickets" value={String(openJobs)} />
        <StatCard label="Approved Quote Pipeline" value={formatInrFromPaise(approvedValuePaise)} />
        <StatCard label="Spare Part SKUs" value={String(data.spareParts.length)} />
      </div>

      <RepairOperationsPanel
        tickets={tickets}
        branches={data.branches}
        technicians={data.technicians}
        spareParts={data.spareParts.map((p) => ({
          id: p.id,
          branchId: p.branch_id,
          partSku: p.part_sku,
          name: p.name,
          onHandQty: p.on_hand_qty,
          unitSellingPaise: p.unit_selling_paise,
        }))}
        issues={data.issues}
        deviceCatalog={deviceCatalog}
        defaultBranchId={branchFilterId}
        permissions={permissions}
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[var(--accent-champagne)]" />
            Branch Spare Parts Stock ({data.spareParts.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Part SKU</TableHead>
                <TableHead>Component &amp; Models</TableHead>
                <TableHead>On Hand</TableHead>
                <TableHead className="text-right">Service Price</TableHead>
                <TableHead className="text-right">Purchase Cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.spareParts.map((part) => {
                const branchCode =
                  data.branches.find((b) => b.id === part.branch_id)?.code ?? "";
                const costObj = Array.isArray(part.spare_part_costs)
                  ? part.spare_part_costs[0]
                  : part.spare_part_costs;
                const lowStock = part.on_hand_qty <= part.low_stock_threshold;

                return (
                  <TableRow key={part.id}>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold">{part.part_sku}</p>
                      <p className="text-xs text-[var(--text-muted)]">{branchCode}</p>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-medium">{part.name}</p>
                      {part.compatible_models ? (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Fits: {part.compatible_models}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge variant={lowStock ? "warning" : "success"} className="font-mono">
                        {part.on_hand_qty} in stock
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {formatInrFromPaise(part.unit_selling_paise)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-[var(--text-muted)]">
                      {costObj?.unit_cost_paise !== undefined
                        ? formatInrFromPaise(costObj.unit_cost_paise)
                        : "Restricted"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
