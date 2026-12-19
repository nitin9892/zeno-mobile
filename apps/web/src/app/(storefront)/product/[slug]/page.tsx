import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Smartphone } from "lucide-react";
import { getProductDetailBySlug } from "@/features/catalogue/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Badge, Card, CardContent, CardHeader, CardTitle, buttonVariants } from "@platform/ui";
import { VariantExplorer } from "./variant-explorer";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);

  if (!product) {
    notFound();
  }

  const supabase = await createSupabaseServerClient();
  const { data: branches } = await supabase
    .from("storefront_branches_v")
    .select("id, code, name, city, supports_retail, supports_pickup")
    .eq("supports_retail", true)
    .order("name");

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <Link href="/store" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Store
        </Link>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="flex aspect-square items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-ivory)]/80 p-8">
            {product.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.images[0].publicUrl}
                alt={product.images[0].altText}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-3 text-[var(--text-muted)]">
                <Smartphone className="h-20 w-20 stroke-[1.1] text-[var(--accent-champagne)]" />
                <span className="font-mono text-xs tracking-widest uppercase">
                  {product.brand.name} · {product.modelCode ?? product.slug}
                </span>
              </div>
            )}
          </div>

          {product.images.length > 1 ? (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {product.images.slice(1, 5).map((img) => (
                <div
                  key={img.id}
                  className="aspect-square overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.publicUrl} alt={img.altText} className="h-full w-full object-contain" />
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-[var(--text-muted)] uppercase">
              <span>{product.brand.name}</span>
              <span>·</span>
              <span>{product.category.name}</span>
              {product.modelCode ? (
                <>
                  <span>·</span>
                  <span className="font-mono">{product.modelCode}</span>
                </>
              ) : null}
            </div>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              {product.name}
            </h1>
            {product.description ? (
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {product.description}
              </p>
            ) : null}
          </div>

          <VariantExplorer product={product} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Technical Specifications</CardTitle>
          </CardHeader>
          <CardContent>
            {Object.keys(product.specs).length > 0 ? (
              <dl className="divide-y divide-[var(--border-subtle)] text-sm">
                {Object.entries(product.specs).map(([key, value]) => (
                  <div key={key} className="flex justify-between gap-4 py-2.5">
                    <dt className="font-medium capitalize text-[var(--text-muted)]">{key}</dt>
                    <dd className="text-right text-[var(--text-primary)]">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-[var(--text-secondary)]">
                Specifications have not been populated for this model yet.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Retail &amp; Pickup Branches</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(branches ?? []).map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
              >
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-[var(--accent-champagne)]" aria-hidden="true" />
                  <div>
                    <p className="font-medium">{b.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {b.city} · <span className="font-mono">{b.code}</span>
                    </p>
                  </div>
                </div>
                <Badge variant="outline">
                  {b.supports_pickup ? "Store Pickup Ready" : "Retail Store"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
