import { AlertTriangle, Boxes } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requireAdminRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getInventoryOverview } from "@/features/inventory/queries";
import {
  Alert,
  Badge,
  EmptyState,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/ui";
import { AdjustInventoryModal } from "./adjust-modal";

export default async function AdminInventoryPage() {
  const viewer = await requireAdminRouteAccess("/admin/inventory");
  const { balances, units, movements, branches, variants } = await getInventoryOverview();

  const lowStockCount = balances.filter(
    (b) => b.on_hand_qty - b.reserved_qty <= b.low_stock_threshold
  ).length;
  const totalOnHand = balances.reduce((acc, b) => acc + b.on_hand_qty, 0);
  const canAdjustAny =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("inventory.adjust"));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Inventory &amp; Physical Device Units</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Branch stock balances, serialized IMEI units (permission-gated), and immutable movement ledger.
          </p>
        </div>
        {canAdjustAny ? <AdjustInventoryModal branches={branches} variants={variants} /> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Units On Hand" value={String(totalOnHand)} highlight="champagne" />
        <StatCard label="Serialized Units Logged" value={String(units.length)} />
        <StatCard
          label="Low-Stock Alerts"
          value={String(lowStockCount)}
          highlight={lowStockCount > 0 ? "signal" : "default"}
        />
      </div>

      {lowStockCount > 0 ? (
        <Alert variant="warning" title="Low Stock Threshold Reached">
          {lowStockCount} branch SKU balance(s) are at or below their configured low-stock alert level.
        </Alert>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Branch Variant Balances</h2>
        {balances.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Branch</TableHead>
                <TableHead>SKU / Model</TableHead>
                <TableHead>On Hand</TableHead>
                <TableHead>Reserved</TableHead>
                <TableHead>Available</TableHead>
                <TableHead>Alert Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {balances.map((bal) => {
                const branch = Array.isArray(bal.branches) ? bal.branches[0] : bal.branches;
                const variant = Array.isArray(bal.product_variants)
                  ? bal.product_variants[0]
                  : bal.product_variants;
                const product = variant
                  ? Array.isArray(variant.products)
                    ? variant.products[0]
                    : variant.products
                  : null;
                const available = bal.on_hand_qty - bal.reserved_qty;
                const isLow = available <= bal.low_stock_threshold;

                return (
                  <TableRow key={bal.id}>
                    <TableCell className="font-mono text-xs">{branch?.code ?? "—"}</TableCell>
                    <TableCell>
                      <p className="font-medium">{product?.name ?? "Model"}</p>
                      <p className="font-mono text-xs text-[var(--text-muted)]">
                        {variant?.sku} · {variant?.title}
                      </p>
                    </TableCell>
                    <TableCell className="font-mono tabular-nums">{bal.on_hand_qty}</TableCell>
                    <TableCell className="font-mono tabular-nums">{bal.reserved_qty}</TableCell>
                    <TableCell className="font-mono font-semibold tabular-nums">{available}</TableCell>
                    <TableCell>
                      {isLow ? (
                        <Badge variant="signal">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          Low (&le;{bal.low_stock_threshold})
                        </Badge>
                      ) : (
                        <Badge variant="success">Healthy</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            icon={<Boxes className="h-5 w-5" />}
            title="No inventory balances recorded"
            description="Receive a purchase order or record a stock adjustment to initialize branch inventory."
          />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Physical Device Units</h2>
        {units.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit Code</TableHead>
                <TableHead>Branch / Model</TableHead>
                <TableHead>Grade / Battery</TableHead>
                <TableHead>IMEI (Gated)</TableHead>
                <TableHead>Cost (Gated)</TableHead>
                <TableHead>Selling Price</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {units.map((u) => {
                const branch = Array.isArray(u.branches) ? u.branches[0] : u.branches;
                const variant = Array.isArray(u.product_variants)
                  ? u.product_variants[0]
                  : u.product_variants;
                const product = variant
                  ? Array.isArray(variant.products)
                    ? variant.products[0]
                    : variant.products
                  : null;
                const ident = Array.isArray(u.device_unit_identifiers)
                  ? u.device_unit_identifiers[0]
                  : u.device_unit_identifiers;
                const cost = Array.isArray(u.device_unit_costs)
                  ? u.device_unit_costs[0]
                  : u.device_unit_costs;

                const canSeeImei = viewerHasBranchPermission(viewer, u.branch_id, "inventory.view_imei");
                const canSeeCost = viewerHasBranchPermission(viewer, u.branch_id, "inventory.view_cost");

                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-mono text-xs font-semibold">{u.unit_code}</TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{product?.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {branch?.code} · {variant?.title}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex flex-wrap gap-1">
                        {u.condition_grade ? (
                          <Badge variant="champagne">Grade {u.condition_grade}</Badge>
                        ) : (
                          <Badge variant="neutral">{u.condition_type}</Badge>
                        )}
                        {u.battery_health_verified && u.battery_health_pct !== null ? (
                          <Badge variant="outline">{u.battery_health_pct}% Bat</Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {canSeeImei && ident?.imei_1
                        ? ident.imei_1
                        : u.imei_last4
                        ? `••••${u.imei_last4}`
                        : "Restricted"}
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {canSeeCost && cost?.purchase_price_paise !== undefined
                        ? formatInrFromPaise(cost.purchase_price_paise)
                        : "Restricted"}
                    </TableCell>
                    <TableCell className="font-mono text-sm font-semibold tabular-nums">
                      {formatInrFromPaise(
                        u.selling_price_paise ?? variant?.selling_price_paise ?? 0
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.status === "in_stock" ? "success" : "warning"}>
                        {u.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            title="No physical units logged yet"
            description="Serialized units received via Purchase Orders will appear here."
          />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Recent Inventory Movements (Immutable)</h2>
        {movements.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Delta</TableHead>
                <TableHead>Before &rarr; After</TableHead>
                <TableHead>Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((m) => {
                const branch = Array.isArray(m.branches) ? m.branches[0] : m.branches;
                const variant = Array.isArray(m.product_variants)
                  ? m.product_variants[0]
                  : m.product_variants;
                return (
                  <TableRow key={m.id}>
                    <TableCell className="font-mono text-xs text-[var(--text-muted)]">
                      {new Date(m.created_at).toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{branch?.code}</TableCell>
                    <TableCell className="font-mono text-xs">{variant?.sku}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{m.movement_type}</Badge>
                    </TableCell>
                    <TableCell className="font-mono font-semibold tabular-nums">
                      {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {m.before_qty} &rarr; {m.after_qty}
                    </TableCell>
                    <TableCell className="text-xs text-[var(--text-secondary)]">
                      {m.note ?? m.reference_type}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            title="No movements recorded yet"
            description="Purchase receipts, adjustments, sales, and transfers append immutable rows here."
          />
        )}
      </section>
    </div>
  );
}
