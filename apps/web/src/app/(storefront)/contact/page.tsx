import { MapPin, Phone, Wrench, ShoppingBag, RefreshCw, Truck } from "lucide-react";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Alert, Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@platform/ui";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const [supabase, brand] = await Promise.all([
    createSupabaseServerClient(),
    getActiveBrandConfig(),
  ]);
  const { data: branches } = await supabase
    .from("storefront_branches_v")
    .select("*")
    .order("name", { ascending: true });

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {brand.name} Branches &amp; Care Centres
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Visit our active Mumbai retail and service lounges below. Call or WhatsApp {brand.contact.supportPhone} anytime.
        </p>
      </div>

      <Alert variant="info" className="text-xs sm:text-sm">
        <strong>Branch Notice:</strong> Our <strong>Goa</strong> showroom is currently under maintenance (reopening soon). Our <strong>Vile Parle</strong> hub operates as our central backoffice for dispatch &amp; inventory.
      </Alert>

      {branches && branches.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2">
          {branches.map((branch) => (
            <Card key={branch.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>{branch.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {branch.city}, {branch.state} — {branch.postal_code}
                    </CardDescription>
                  </div>
                  <Badge variant="champagne" className="font-mono">
                    {branch.code}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-[var(--text-secondary)]">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-champagne)]" aria-hidden="true" />
                  <span>
                    {branch.address_line1}
                    {branch.address_line2 ? `, ${branch.address_line2}` : ""}
                  </span>
                </p>
                {branch.phone ? (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-[var(--accent-champagne)]" aria-hidden="true" />
                    <span className="font-mono">{branch.phone}</span>
                  </p>
                ) : null}

                <div className="flex flex-wrap gap-2 pt-1">
                  {branch.supports_retail ? (
                    <Badge variant="neutral">
                      <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                      Retail Store
                    </Badge>
                  ) : null}
                  {branch.supports_repairs ? (
                    <Badge variant="neutral">
                      <Wrench className="h-3 w-3" aria-hidden="true" />
                      Repair Lab
                    </Badge>
                  ) : null}
                  {branch.supports_buyback ? (
                    <Badge variant="neutral">
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      Device Exchange
                    </Badge>
                  ) : null}
                  {branch.supports_pan_india_shipping ? (
                    <Badge variant="champagne">
                      <Truck className="h-3 w-3" aria-hidden="true" />
                      Pan-India Dispatch
                    </Badge>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No active branches published"
          description="Branch locations will appear here once configured by the store owner."
        />
      )}
    </div>
  );
}
