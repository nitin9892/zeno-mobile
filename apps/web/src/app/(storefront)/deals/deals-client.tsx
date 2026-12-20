"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, MapPin, ShieldCheck, ShoppingBag, Smartphone, Zap } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Select,
  buttonVariants,
} from "@platform/ui";
import { DealCountdown } from "@/components/deals/deal-countdown";
import { addToCartAction } from "@/features/commerce/actions";
import { trackDealEventAction } from "@/features/deals/actions";
import type { PublicDealDTO, PublicDealItemDTO } from "@/features/deals/types";

export function DealsClient({ deals }: { deals: PublicDealDTO[] }) {
  const [selectedBranchByDeal, setSelectedBranchByDeal] = useState<Record<string, string>>(() =>
    Object.fromEntries(deals.map((d) => [d.id, d.eligibleBranches[0]?.id ?? ""]))
  );
  const [feedback, setFeedback] = useState<{ error?: string; success?: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const impressionsSent = useRef<Set<string>>(new Set());

  useEffect(() => {
    for (const deal of deals) {
      if (impressionsSent.current.has(deal.id)) continue;
      impressionsSent.current.add(deal.id);
      void trackDealEventAction({
        dealId: deal.id,
        eventType: "impression",
        branchId: deal.eligibleBranches[0]?.id,
      });
    }
  }, [deals]);

  const sortedDeals = useMemo(() => {
    return deals.slice().sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }, [deals]);

  function handleClaimDeal(deal: PublicDealDTO, item: PublicDealItemDTO) {
    const branchId = selectedBranchByDeal[deal.id] || deal.eligibleBranches[0]?.id || "";
    setFeedback(null);

    startTransition(async () => {
      void trackDealEventAction({
        dealId: deal.id,
        eventType: "click",
        branchId: branchId || undefined,
      });

      const res = await addToCartAction({
        variantId: item.variantId,
        dealId: deal.id,
        branchId: branchId || undefined,
        quantity: 1,
      });

      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({
          success: `${item.productName} (${item.variantTitle}) added with ${deal.badgeText} pricing.`,
        });
      }
    });
  }

  if (sortedDeals.length === 0) {
    return (
      <EmptyState
        icon={<Zap className="h-6 w-6" />}
        title="No active Daily Deals right now"
        description="Upcoming promotional drops and flash buyback offers appear here as soon as their branch schedule window opens."
        action={
          <Link href="/store" className={buttonVariants({ variant: "primary" })}>
            Browse Full Catalogue
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      {feedback?.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback?.success ? (
        <Alert variant="success" title="Deal Reserved in Cart">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{feedback.success}</span>
            <Link href="/cart" className={buttonVariants({ variant: "primary", size: "sm" })}>
              <ShoppingBag className="h-3.5 w-3.5" />
              Review Cart &amp; Checkout
            </Link>
          </div>
        </Alert>
      ) : null}

      {sortedDeals.map((deal) => {
        const activeBranchId = selectedBranchByDeal[deal.id] ?? deal.eligibleBranches[0]?.id ?? "";
        const activeBranch =
          deal.eligibleBranches.find((b) => b.id === activeBranchId) ?? deal.eligibleBranches[0];

        return (
          <Card
            key={deal.id}
            className={
              deal.isFeatured
                ? "overflow-hidden border-[var(--accent-champagne)]/60 shadow-sm"
                : "overflow-hidden"
            }
          >
            {deal.bannerUrl ? (
              <div className="relative h-44 w-full overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--surface-charcoal)] sm:h-56">
                <Image
                  src={deal.bannerUrl}
                  alt={deal.title}
                  width={1200}
                  height={320}
                  unoptimized
                  className="h-full w-full object-cover opacity-90"
                />
              </div>
            ) : null}

            <CardHeader className="border-b border-[var(--border-subtle)] bg-[var(--surface-ivory)]/60">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={deal.isFeatured ? "signal" : "champagne"}>
                      <Zap className="h-3 w-3" />
                      {deal.badgeText}
                    </Badge>
                    <Badge variant="outline">Max {deal.maxPerCustomer} per customer</Badge>
                  </div>
                  <CardTitle className="text-xl">{deal.title}</CardTitle>
                  {deal.subtitle ? (
                    <p className="text-sm text-[var(--text-secondary)]">{deal.subtitle}</p>
                  ) : null}
                </div>

                <div className="space-y-2 text-right">
                  <DealCountdown endsAt={deal.endsAt} />
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Valid until {new Date(deal.endsAt).toLocaleString("en-IN")} (server-verified)
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent-champagne)]" />
                  <span className="font-medium text-[var(--text-secondary)]">Eligible Branches:</span>
                  {deal.eligibleBranches.map((b) => (
                    <Badge key={b.id} variant="neutral">
                      {b.code} · {b.city}
                    </Badge>
                  ))}
                </div>

                {deal.eligibleBranches.length > 1 ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--text-secondary)]">Fulfill at:</span>
                    <Select
                      value={activeBranchId}
                      onChange={(e) =>
                        setSelectedBranchByDeal((prev) => ({
                          ...prev,
                          [deal.id]: e.target.value,
                        }))
                      }
                      className="h-8 w-auto min-w-[180px] text-xs"
                    >
                      {deal.eligibleBranches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.city})
                        </option>
                      ))}
                    </Select>
                  </div>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="pt-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {deal.items.map((item) => {
                  const branchAvailable = activeBranch
                    ? (item.branchStockByBranchId[activeBranch.id] ?? 0)
                    : 0;
                  const canClaim = item.remainingQty > 0 && branchAvailable > 0;

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4"
                    >
                      <div>
                        <div className="flex items-start gap-3">
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-ivory)] p-1.5">
                            {item.imageUrl ? (
                              <Image
                                src={item.imageUrl}
                                alt={item.productName}
                                width={80}
                                height={80}
                                unoptimized
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <Smartphone className="h-7 w-7 text-[var(--accent-champagne)]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-medium uppercase text-[var(--text-muted)]">
                                {item.brandName}
                              </span>
                              <Badge variant="signal">{item.discountPercent}% OFF</Badge>
                            </div>
                            <Link
                              href={`/product/${item.productSlug}`}
                              onClick={() =>
                                void trackDealEventAction({
                                  dealId: deal.id,
                                  eventType: "click",
                                  branchId: activeBranch?.id,
                                })
                              }
                              className="block truncate text-sm font-semibold text-[var(--text-primary)] hover:underline"
                            >
                              {item.productName}
                            </Link>
                            <p className="truncate text-xs text-[var(--text-secondary)]">
                              {item.variantTitle}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex items-baseline gap-2.5">
                          <span className="font-mono text-xl font-bold text-[var(--text-primary)]">
                            {formatInrFromPaise(item.dealPricePaise)}
                          </span>
                          <span className="font-mono text-xs text-[var(--text-muted)] line-through">
                            {formatInrFromPaise(item.originalPricePaise)}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <Badge variant={item.remainingQty <= 3 ? "warning" : "success"}>
                            {item.remainingQty} of {item.allocatedQty} deal units left
                          </Badge>
                          <span className="text-[var(--text-muted)]">
                            {branchAvailable > 0
                              ? `${branchAvailable} ready at ${activeBranch?.code ?? "branch"}`
                              : `Out of stock at ${activeBranch?.code ?? "branch"}`}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex gap-2 border-t border-[var(--border-subtle)] pt-3">
                        <Button
                          type="button"
                          variant="signal"
                          size="sm"
                          className="flex-1"
                          disabled={isPending || !canClaim}
                          onClick={() => handleClaimDeal(deal, item)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {item.remainingQty === 0
                            ? "Deal Sold Out"
                            : branchAvailable === 0
                              ? "No Branch Stock"
                              : "Claim Deal"}
                        </Button>
                        <Link
                          href={`/product/${item.productSlug}`}
                          className={buttonVariants({ variant: "outline", size: "sm" })}
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Deal stock allocation, schedule windows, and per-customer limits are atomically validated on checkout.
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
