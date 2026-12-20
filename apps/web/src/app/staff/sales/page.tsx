import { formatInrFromPaise } from "@platform/business-logic";
import { requireStaffRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getPosTerminalData } from "@/features/commerce/queries";
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/ui";
import {
  PosTerminal,
  type PosCustomerOption,
  type PosUnitOption,
  type PosVariantOption,
} from "./pos-terminal";

export const dynamic = "force-dynamic";

export default async function StaffSalesPage() {
  const viewer = await requireStaffRouteAccess("sales");
  const activeBranch = viewer.activeBranch;

  if (!activeBranch) {
    return (
      <Alert variant="warning">
        No active branch assignment found for your account. Ask an Owner or Branch Manager to assign a branch.
      </Alert>
    );
  }

  const canCreateSale = viewerHasBranchPermission(
    viewer,
    activeBranch.branchId,
    "pos.create_sale"
  );
  if (!canCreateSale) {
    return (
      <Alert variant="danger">
        Your role at {activeBranch.branchName} does not have POS billing permission (`pos.create_sale`).
      </Alert>
    );
  }

  const includeImei = viewerHasBranchPermission(
    viewer,
    activeBranch.branchId,
    "inventory.view_imei"
  );

  const data = await getPosTerminalData(activeBranch.branchId, includeImei);

  const variants: PosVariantOption[] = [];
  for (const row of data.balances) {
    const pv = Array.isArray(row.product_variants)
      ? row.product_variants[0]
      : row.product_variants;
    if (!pv || !pv.is_active) continue;
    const prod = Array.isArray(pv.products) ? pv.products[0] : pv.products;
    const avail = Math.max(0, (row.on_hand_qty ?? 0) - (row.reserved_qty ?? 0));
    if (avail <= 0) continue;

    variants.push({
      variantId: pv.id,
      sku: pv.sku,
      productName: prod?.name ?? "Product",
      variantTitle: pv.title,
      conditionType: pv.condition_type,
      isSerialized: Boolean(pv.is_serialized),
      sellingPricePaise: pv.selling_price_paise,
      gstRateBps: pv.gst_rate_bps,
      isMarginScheme: Boolean(pv.is_margin_scheme),
      warrantyMonths: pv.warranty_months,
      availableQty: avail,
    });
  }

  const units: PosUnitOption[] = data.units.map((u) => {
    const rawIdentifiers = (u as unknown as {
      device_unit_identifiers?: { imei_1?: string } | { imei_1?: string }[] | null;
    }).device_unit_identifiers;
    const ident = Array.isArray(rawIdentifiers) ? rawIdentifiers[0] : rawIdentifiers;

    return {
      id: u.id,
      variantId: u.variant_id,
      unitCode: u.unit_code,
      imeiLast4: u.imei_last4,
      imei1: ident?.imei_1 ?? null,
      conditionGrade: u.condition_grade,
      sellingPricePaise: u.selling_price_paise,
      warrantyMonths: u.warranty_months,
    };
  });

  const customers: PosCustomerOption[] = data.customers.map((c) => ({
    id: c.id,
    fullName: c.full_name,
    phone: c.phone,
    email: c.email,
    gstin: c.gstin,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Branch Point of Sale — {activeBranch.branchName} ({activeBranch.branchCode})
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Create walk-in GST invoices, bind serialized device units, record split payments, and issue automatic warranty certificates.
        </p>
      </div>

      <PosTerminal
        branchId={activeBranch.branchId}
        branchName={activeBranch.branchName}
        variants={variants}
        units={units}
        customers={customers}
      />

      <Card>
        <CardHeader>
          <CardTitle>Recent Branch Invoices ({data.recentSales.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentSales.length === 0 ? (
            <p className="py-4 text-center text-sm text-[var(--text-muted)]">
              No completed invoices at this branch yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Items &amp; Warranties</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total (incl. GST)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentSales.map((s) => {
                  const cust = Array.isArray(s.customers) ? s.customers[0] : s.customers;
                  const wrns = (s.sale_items ?? []).flatMap((si) =>
                    (si.warranties ?? []).map((w) => w.warranty_number)
                  );
                  return (
                    <TableRow key={s.id}>
                      <TableCell>
                        <p className="font-mono text-xs font-semibold">{s.invoice_number}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {new Date(s.sold_at).toLocaleString("en-IN")}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs font-medium">{cust?.full_name ?? "Walk-in"}</p>
                        <p className="font-mono text-xs text-[var(--text-muted)]">
                          {cust?.phone ?? ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs">
                          {(s.sale_items ?? [])
                            .map((i) => `${i.title_snapshot} ×${i.quantity}`)
                            .join(", ")}
                        </p>
                        {wrns.length > 0 ? (
                          <p className="font-mono text-[11px] text-emerald-700">
                            {wrns.join(", ")}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <Badge variant={s.status === "completed" ? "success" : "warning"} className="capitalize">
                          {s.status.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                        {formatInrFromPaise(s.total_paise)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
