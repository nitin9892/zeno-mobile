import Link from "next/link";
import { ArrowRight, RefreshCw, ShieldCheck, Smartphone, Wrench, Zap } from "lucide-react";
import { defaultBrandConfig } from "@platform/config";
import { getFeaturedCatalogueProducts } from "@/features/catalogue/queries";
import { ProductCard } from "@/components/catalogue/product-card";
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  buttonVariants,
} from "@platform/ui";

export const dynamic = "force-dynamic";

export default async function StorefrontHomePage() {
  const featuredProducts = await getFeaturedCatalogueProducts(4);

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-ivory)] px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
        <Badge variant="champagne">Multi-Branch Flagship &amp; Service Network</Badge>
        <h1 className="mt-5 max-w-3xl text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl">
          {defaultBrandConfig.tagline}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
          {defaultBrandConfig.description}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/store" className={buttonVariants({ variant: "primary", size: "lg" })}>
            Explore Smartphones
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/deals" className={buttonVariants({ variant: "signal", size: "lg" })}>
            <Zap className="h-4 w-4" aria-hidden="true" />
            Today&apos;s Deals
          </Link>
          <Link href="/repair" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Book a Repair
          </Link>
        </div>
      </section>

      {featuredProducts.length > 0 ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Featured Devices</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Live catalogue highlights across brand-new and certified pre-owned smartphones.
              </p>
            </div>
            <Link href="/store" className={buttonVariants({ variant: "outline", size: "sm" })}>
              View Full Catalogue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/store" className="group block">
          <Card className="h-full transition-colors group-hover:border-[var(--accent-champagne)]">
            <CardHeader>
              <Smartphone className="h-5 w-5 text-[var(--accent-champagne)]" aria-hidden="true" />
              <CardTitle className="mt-3">New &amp; Certified Used</CardTitle>
              <CardDescription>
                Branch-verified stock with transparent condition grades and actual device photography.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/repair" className="group block">
          <Card className="h-full transition-colors group-hover:border-[var(--accent-champagne)]">
            <CardHeader>
              <Wrench className="h-5 w-5 text-[var(--accent-champagne)]" aria-hidden="true" />
              <CardTitle className="mt-3">Precision Repair</CardTitle>
              <CardDescription>
                Book online, approve itemized quotes transparently, and track progress with your Repair ID.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/exchange" className="group block">
          <Card className="h-full transition-colors group-hover:border-[var(--accent-champagne)]">
            <CardHeader>
              <RefreshCw className="h-5 w-5 text-[var(--accent-champagne)]" aria-hidden="true" />
              <CardTitle className="mt-3">Device Exchange</CardTitle>
              <CardDescription>
                Submit your current phone condition for branch inspection and instant buyback or upgrade credit.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/track-repair" className="group block">
          <Card className="h-full transition-colors group-hover:border-[var(--accent-champagne)]">
            <CardHeader>
              <ShieldCheck className="h-5 w-5 text-[var(--accent-champagne)]" aria-hidden="true" />
              <CardTitle className="mt-3">Track Repair &amp; Warranty</CardTitle>
              <CardDescription>
                Check live bench status and service warranty anytime without creating an account.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </section>
    </div>
  );
}
