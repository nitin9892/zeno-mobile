import Link from "next/link";
import { Smartphone } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requireStaffRouteAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { getMergedDeviceCatalog } from "@/features/catalogue/device-catalog";
import { getAdminCatalogueOverview } from "@/features/catalogue/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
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
import { toggleProductActiveAction } from "@/app/admin/products/actions";
import { CatalogueAdminControls } from "@/app/admin/products/product-modals";

export const dynamic = "force-dynamic";

export default async function StaffPhonesPage() {
  const viewer = await requireStaffRouteAccess("phones");
  const activeBranchId = viewer.activeBranch?.branchId ?? null;

  const supabase = await createSupabaseServerClient();
  const [{ brands, categories, products }, deviceCatalog, { data: branchesRaw }] =
    await Promise.all([
      getAdminCatalogueOverview(),
      getMergedDeviceCatalog(),
      supabase
        .from("branches")
        .select("id, code, name, city, is_warehouse")
        .eq("is_active", true)
        .order("is_warehouse", { ascending: true })
        .order("name", { ascending: true }),
    ]);

  const permittedBranches = (branchesRaw ?? [])
    .filter((b) => viewerHasBranchPermission(viewer, b.id, "inventory.adjust"))
    .sort((a, b) => {
      if (a.id === activeBranchId) return -1;
      if (b.id === activeBranchId) return 1;
      return 0;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Phones &amp; Store Catalogue
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Add new or pre-owned phones with real photos, price, specs, and remark for{" "}
            <strong>{viewer.activeBranch?.branchName ?? "assigned branches"}</strong>.
          </p>
        </div>
        <CatalogueAdminControls
          brands={brands}
          categories={categories}
          products={products}
          branches={permittedBranches}
          deviceCatalog={deviceCatalog}
        />
      </div>

      {products.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Phone</TableHead>
              <TableHead>Brand / Condition</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product) => (
              <TableRow key={product.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-ivory)]">
                      {product.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.images[0].publicUrl}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Smartphone className="h-4 w-4 text-[var(--accent-champagne)]" />
                      )}
                    </div>
                    <div>
                      <Link
                        href={`/product/${product.slug}`}
                        className="font-medium hover:underline underline-offset-4"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-[var(--text-muted)] line-clamp-1">
                        {product.shortSummary || product.slug}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  <p className="font-medium">{product.brand.name}</p>
                  <p className="text-[var(--text-muted)]">{product.category.name}</p>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    <Badge
                      variant={product.totalAvailableQty > 0 ? "success" : "outline"}
                      className="font-mono text-[11px]"
                    >
                      {product.totalAvailableQty} ready
                    </Badge>
                    {product.variants.slice(0, 2).map((v) => (
                      <Badge key={v.id} variant="neutral" className="font-mono text-[11px]">
                        {v.title}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="font-mono font-semibold tabular-nums">
                  {product.variants.length > 0
                    ? formatInrFromPaise(product.lowestPricePaise)
                    : "—"}
                </TableCell>
                <TableCell>
                  <Badge variant={product.isActive ? "success" : "danger"}>
                    {product.isActive ? "Live" : "Hidden"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <form
                    action={toggleProductActiveAction.bind(null, product.id, !product.isActive)}
                  >
                    <Button type="submit" variant="outline" size="sm">
                      {product.isActive ? "Hide" : "Publish"}
                    </Button>
                  </form>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          icon={<Smartphone className="h-5 w-5" />}
          title="No phones listed yet"
          description="Tap '+ Add Phone' above to upload real photos, price, specs & remark."
        />
      )}
    </div>
  );
}
