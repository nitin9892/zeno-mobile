import { requireStaffRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getMergedDeviceCatalog } from "@/features/catalogue/device-catalog";
import { getRepairsManagementData } from "@/features/repairs/queries";
import type { RepairStatus } from "@platform/types";
import {
  RepairOperationsPanel,
  type RepairTicketManagementRow,
} from "@/components/repairs/repair-operations-panel";

export const dynamic = "force-dynamic";

export default async function StaffQuotationsAndRepairsPage() {
  const viewer = await requireStaffRouteAccess("quotations");
  const activeBranchId = viewer.activeBranch?.branchId ?? null;

  const [data, deviceCatalog] = await Promise.all([
    getRepairsManagementData(activeBranchId),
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
          const sp = Array.isArray(pu.spare_parts) ? pu.spare_parts[0] : pu.spare_parts;
          return {
            id: pu.id,
            partName: sp?.name ?? "Part",
            partSku: sp?.part_sku ?? "",
            quantity: pu.quantity,
          };
        }),
    };
  });

  const permissions = activeBranchId
    ? {
        canIntake: viewerHasBranchPermission(viewer, activeBranchId, "repairs.intake"),
        canQuote: viewerHasBranchPermission(viewer, activeBranchId, "repairs.quote"),
        canQc: viewerHasBranchPermission(viewer, activeBranchId, "repairs.qc"),
        canHandover: viewerHasBranchPermission(viewer, activeBranchId, "repairs.handover"),
      }
    : { canIntake: false, canQuote: false, canQc: false, canHandover: false };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Repair Desk &amp; Customer Quotations
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Walk-in &amp; booking device check-in, technician assignments, GST repair quotes, spare part issues, QC, and warranted handovers for{" "}
          <strong>{viewer.activeBranch?.branchName ?? "assigned branch"}</strong>.
        </p>
      </div>

      <RepairOperationsPanel
        tickets={tickets}
        branches={viewer.branchMemberships.map((b) => ({
          id: b.branchId,
          code: b.branchCode,
          name: b.branchName,
        }))}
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
        defaultBranchId={activeBranchId}
        permissions={permissions}
      />
    </div>
  );
}
