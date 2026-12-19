import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import { getProductsForCompare, getStorefrontCatalogue } from "@/features/catalogue/queries";
import {
  Badge,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  buttonVariants,
} from "@platform/ui";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ items?: string }>;
}) {
  const { items } = await searchParams;
  const slugs = items ? items.split(",").map((s) => s.trim()).filter(Boolean) : [];
  const selected = await getProductsForCompare(slugs);
  const { products: allProducts } = await getStorefrontCatalogue();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/store" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Store
          </Link>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Compare Devices</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Side-by-side comparison of starting price, condition availability, storage, warranty, and core specifications.
          </p>
        </div>
      </div>

      {selected.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Specification</TableHead>
              {selected.map((p) => (
                <TableHead key={p.id}>
                  <Link href={`/product/${p.slug}`} className="group flex flex-col gap-2 py-2">
                    {p.images[0] ? (
                      <div className="h-20 w-28 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-ivory)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.images[0].publicUrl}
                          alt={p.images[0].altText}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        />
                      </div>
                    ) : null}
                    <span className="text-[var(--text-primary)] group-hover:underline">
                      {p.name}
                    </span>
                  </Link>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium text-[var(--text-muted)]">Brand</TableCell>
              {selected.map((p) => (
                <TableCell key={p.id}>{p.brand.name}</TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-medium text-[var(--text-muted)]">Starting Price</TableCell>
              {selected.map((p) => (
                <TableCell key={p.id} className="font-mono font-semibold tabular-nums">
                  {formatInrFromPaise(p.lowestPricePaise)}
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-medium text-[var(--text-muted)]">Conditions</TableCell>
              {selected.map((p) => (
                <TableCell key={p.id}>
                  <div className="flex flex-wrap gap-1">
                    {p.availableConditions.map((c) => (
                      <Badge key={c} variant="champagne">
                        {c.replace("_", " ")}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-medium text-[var(--text-muted)]">Storage Options</TableCell>
              {selected.map((p) => (
                <TableCell key={p.id} className="font-mono text-xs">
                  {p.availableStorages.join(" · ") || "—"}
                </TableCell>
              ))}
            </TableRow>
            {["display", "chip", "camera", "battery"].map((specKey) => (
              <TableRow key={specKey}>
                <TableCell className="font-medium capitalize text-[var(--text-muted)]">
                  {specKey}
                </TableCell>
                {selected.map((p) => (
                  <TableCell key={p.id} className="text-xs">
                    {p.specs[specKey] ?? "—"}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          title="Select devices to compare"
          description="Choose up to 4 products from the Store to inspect specs, pricing, and warranties side by side."
          action={
            allProducts.length >= 2 ? (
              <Link
                href={`/compare?items=${encodeURIComponent(
                  allProducts
                    .slice(0, 2)
                    .map((p) => p.slug)
                    .join(",")
                )}`}
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                Compare {allProducts[0]!.name} vs {allProducts[1]!.name}
              </Link>
            ) : (
              <Link href="/store" className={buttonVariants({ variant: "primary", size: "md" })}>
                Browse Store
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
