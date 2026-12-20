import Link from "next/link";
import { Smartphone } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { requireAdminRouteAccess } from "@/lib/auth/dal";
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
import { toggleProductActiveAction } from "./actions";
import { CatalogueAdminControls } from "./product-modals";

export default async function AdminProductsPage() {
  const viewer = await requireAdminRouteAccess("/admin/products");
  const canWrite =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("catalogue.write"));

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

  const branches = branchesRaw ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Product Catalogue &amp; Phones</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Tap Add Phone to publish photos, price, specs, stock, and remark in one step.
          </p>
        </div>
        {canWrite ? (
          <CatalogueAdminControls
            brands={brands}
            categories={categories}
            products={products}
            branches={branches}
            deviceCatalog={deviceCatalog}
          />
        ) : null}
      </div>

      {products.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Brand / Category</TableHead>
              <TableHead>Variants</TableHead>
              <TableHead>From Price</TableHead>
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
                      <p className="font-mono text-xs text-[var(--text-muted)]">
                        {product.slug} {product.modelCode ? `· ${product.modelCode}` : ""}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  <p className="font-medium">{product.brand.name}</p>
                  <p className="text-[var(--text-muted)]">{product.category.name}</p>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge
                      variant={product.totalAvailableQty > 0 ? "success" : "outline"}
                      className="font-mono text-[11px]"
                    >
                      {product.totalAvailableQty} ready
                    </Badge>
                    {product.variants.map((v) => (
                      <Badge key={v.id} variant="neutral" className="font-mono text-[11px]">
                        {v.title}
                      </Badge>
                    ))}
                    {product.variants.length === 0 ? (
                      <span className="text-xs text-[var(--text-muted)]">No variants</span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="font-mono font-semibold tabular-nums">
                  {product.variants.length > 0
                    ? formatInrFromPaise(product.lowestPricePaise)
                    : "—"}
                </TableCell>
                <TableCell>
                  <Badge variant={product.isActive ? "success" : "danger"}>
                    {product.isActive ? "Active" : "Hidden"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {canWrite ? (
                    <form
                      action={toggleProductActiveAction.bind(null, product.id, !product.isActive)}
                    >
                      <Button type="submit" variant="outline" size="sm">
                        {product.isActive ? "Hide" : "Publish"}
                      </Button>
                    </form>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">Read Only</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          icon={<Smartphone className="h-5 w-5" />}
          title="No phones listed yet"
          description="Tap '+ Add Phone' above to upload real phone photos, set price, add specs & remark, and publish directly to your Store."
        />
      )}
    </div>
  );
}
