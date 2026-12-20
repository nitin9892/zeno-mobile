"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Gift,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  Truck,
} from "lucide-react";
import { formatInrFromPaise, SHIPPING_FREE_THRESHOLD_PAISE } from "@platform/business-logic";
import type { FulfillmentType } from "@platform/types";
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
import {
  removeCartLineAction,
  setCartFulfillmentAction,
  updateCartQuantityAction,
} from "@/features/commerce/actions";
import type { HydratedCart } from "@/features/commerce/types";
import type { StorefrontPickupSettingsDTO } from "@/features/settings/queries";

export function CartClient({
  cart,
  pickupSettings,
}: {
  cart: HydratedCart;
  pickupSettings?: StorefrontPickupSettingsDTO;
}) {
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const pickupConfig: StorefrontPickupSettingsDTO = pickupSettings ?? {
    storeCollectEnabled: true,
    storeCollectLabel: "Store Collect (Branch Pickup)",
    surpriseGiftEnabled: false,
    surpriseGiftTitle: "Complimentary Store Collect Surprise Gift",
    surpriseGiftDescription: "",
    surpriseGiftMinOrderPaise: 0,
  };

  if (cart.lines.length === 0) {
    return (
      <EmptyState
        icon={<Smartphone className="h-8 w-8" />}
        title="Your shopping cart is empty"
        description="Explore new flagships, verified pre-owned devices with live branch availability, and genuine accessories."
        action={
          <Link href="/store" className={buttonVariants({ variant: "signal", size: "md" })}>
            Browse Smartphones
          </Link>
        }
      />
    );
  }

  const remainingForFreeShipping = Math.max(0, SHIPPING_FREE_THRESHOLD_PAISE - cart.subtotalPaise);

  function handleQty(lineKey: string, nextQty: number) {
    setError(null);
    startTransition(async () => {
      const res = await updateCartQuantityAction(lineKey, nextQty);
      if (res.error) setError(res.error);
    });
  }

  function handleRemove(lineKey: string) {
    setError(null);
    startTransition(async () => {
      const res = await removeCartLineAction(lineKey);
      if (res.error) setError(res.error);
    });
  }

  function handleFulfillmentChange(branchId: string, fulfillmentType: FulfillmentType) {
    setError(null);
    startTransition(async () => {
      const res = await setCartFulfillmentAction({ branchId, fulfillmentType });
      if (res.error) setError(res.error);
    });
  }

  const selectedBranch = cart.branches.find((b) => b.id === cart.selectedBranchId);
  const storeCollectAllowed =
    pickupConfig.storeCollectEnabled && (selectedBranch ? selectedBranch.supportsPickup : false);
  const giftQualifies =
    cart.fulfillmentType === "pickup" &&
    pickupConfig.storeCollectEnabled &&
    pickupConfig.surpriseGiftEnabled &&
    cart.subtotalPaise >= pickupConfig.surpriseGiftMinOrderPaise;
  const remainingForGift = Math.max(
    0,
    pickupConfig.surpriseGiftMinOrderPaise - cart.subtotalPaise
  );

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        {error ? <Alert variant="danger">{error}</Alert> : null}
        {cart.blockingReason ? <Alert variant="warning">{cart.blockingReason}</Alert> : null}

        {/* Fulfillment & Branch Selection */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Fulfillment &amp; Branch Selection</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Delivery or Pickup
              </label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={cart.fulfillmentType === "pickup" ? "primary" : "outline"}
                  disabled={isPending || !storeCollectAllowed}
                  onClick={() => handleFulfillmentChange(cart.selectedBranchId, "pickup")}
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="truncate">
                    {pickupConfig.storeCollectEnabled
                      ? pickupConfig.storeCollectLabel
                      : "Store Collect (Off)"}
                  </span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={cart.fulfillmentType === "delivery" ? "primary" : "outline"}
                  disabled={
                    isPending ||
                    (selectedBranch ? !selectedBranch.supportsPanIndiaShipping : false)
                  }
                  onClick={() => handleFulfillmentChange(cart.selectedBranchId, "delivery")}
                >
                  <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                  Pan-India Ship
                </Button>
              </div>
              {!pickupConfig.storeCollectEnabled ? (
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  Store Collect is currently turned off by store management.
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="cart-branch-select"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Fulfilling Store Branch
              </label>
              <Select
                id="cart-branch-select"
                value={cart.selectedBranchId}
                disabled={isPending}
                onChange={(e) => handleFulfillmentChange(e.target.value, cart.fulfillmentType)}
              >
                {cart.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city})
                  </option>
                ))}
              </Select>
            </div>

            {pickupConfig.storeCollectEnabled && pickupConfig.surpriseGiftEnabled ? (
              <div className="sm:col-span-2">
                <div
                  className={
                    giftQualifies
                      ? "flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-900 dark:text-emerald-200"
                      : "flex items-start gap-2.5 rounded-lg border border-[var(--accent-champagne)]/40 bg-[var(--surface-ivory)] p-3 text-xs text-[var(--text-secondary)]"
                  }
                >
                  <Gift
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-champagne)]"
                    aria-hidden="true"
                  />
                  <div>
                    {giftQualifies ? (
                      <>
                        <p className="font-semibold">
                          {pickupConfig.surpriseGiftTitle} unlocked with Store Collect!
                        </p>
                        {pickupConfig.surpriseGiftDescription ? (
                          <p className="mt-0.5 opacity-90">
                            {pickupConfig.surpriseGiftDescription}
                          </p>
                        ) : null}
                      </>
                    ) : cart.fulfillmentType === "pickup" && remainingForGift > 0 ? (
                      <p>
                        Add <strong>{formatInrFromPaise(remainingForGift)}</strong> more with Store
                        Collect to unlock <strong>{pickupConfig.surpriseGiftTitle}</strong>.
                      </p>
                    ) : (
                      <p>
                        Switch to <strong>{pickupConfig.storeCollectLabel}</strong>{" "}
                        {pickupConfig.surpriseGiftMinOrderPaise > 0
                          ? `on orders ${formatInrFromPaise(pickupConfig.surpriseGiftMinOrderPaise)}+ `
                          : ""}
                        to receive <strong>{pickupConfig.surpriseGiftTitle}</strong>!
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Cart Items */}
        <div className="space-y-3">
          {cart.lines.map((line) => (
            <Card key={line.lineKey}>
              <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-ivory)] p-2">
                    {line.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={line.imageUrl} alt={line.productName} className="h-full w-full object-contain" />
                    ) : (
                      <Smartphone className="h-8 w-8 text-[var(--accent-champagne)]" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-medium text-[var(--text-muted)] uppercase">
                        {line.brandName}
                      </span>
                      {line.unitCode ? (
                        <Badge variant="champagne" className="font-mono">
                          {line.unitCode}
                        </Badge>
                      ) : null}
                      {line.conditionGrade ? (
                        <Badge variant="success">Grade {line.conditionGrade}</Badge>
                      ) : null}
                      {line.dealBadgeText ? (
                        <Badge variant="signal">{line.dealBadgeText}</Badge>
                      ) : null}
                    </div>
                    <Link
                      href={`/product/${line.productSlug}`}
                      className="block text-base font-semibold text-[var(--text-primary)] hover:underline"
                    >
                      {line.productName}
                    </Link>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {line.variantTitle} · <span className="font-mono">{line.sku}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[var(--text-muted)]">
                      {line.warrantyMonths > 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          {line.warrantyMonths}-mo warranty
                        </span>
                      ) : null}
                      <span>Branch stock: {line.availableAtSelectedBranch} ready</span>
                    </div>
                    {line.stockMessage ? (
                      <p className="text-xs font-medium text-red-600">{line.stockMessage}</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="text-right">
                    <p className="font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                      {formatInrFromPaise(line.lineTotalPaise)}
                    </p>
                    <p className="font-mono text-xs text-[var(--text-muted)]">
                      incl. {formatInrFromPaise(line.gstPaise)} GST
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-lg border border-[var(--border-default)] bg-[var(--surface-canvas)]">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={isPending || line.quantity <= 1}
                        onClick={() => handleQty(line.lineKey, line.quantity - 1)}
                        className="p-2 text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[2rem] text-center font-mono text-xs font-semibold">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={
                          isPending ||
                          Boolean(line.deviceUnitId) ||
                          line.quantity >= line.availableAtSelectedBranch
                        }
                        onClick={() => handleQty(line.lineKey, line.quantity + 1)}
                        className="p-2 text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      aria-label="Remove item"
                      disabled={isPending}
                      onClick={() => handleRemove(line.lineKey)}
                      className="rounded-lg border border-[var(--border-default)] p-2 text-[var(--text-muted)] transition-colors hover:border-red-300 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Order Summary */}
      <div className="lg:col-span-4">
        <Card className="sticky top-24">
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Items ({cart.itemCount})</dt>
                <dd className="font-mono tabular-nums">{formatInrFromPaise(cart.subtotalPaise)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Included GST</dt>
                <dd className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  {formatInrFromPaise(cart.taxPaise)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">
                  {cart.fulfillmentType === "pickup" ? "Store Pickup" : "Insured Courier"}
                </dt>
                <dd className="font-mono tabular-nums">
                  {cart.shippingPaise === 0 ? "Free" : formatInrFromPaise(cart.shippingPaise)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[var(--border-subtle)] pt-3 text-base font-semibold">
                <dt>Total Payable</dt>
                <dd className="font-mono tabular-nums">{formatInrFromPaise(cart.totalPaise)}</dd>
              </div>
            </dl>

            {cart.fulfillmentType === "delivery" && remainingForFreeShipping > 0 ? (
              <p className="rounded-lg bg-[var(--surface-ivory)] p-2.5 text-xs text-[var(--text-secondary)]">
                Add {formatInrFromPaise(remainingForFreeShipping)} more to unlock free insured Pan-India shipping.
              </p>
            ) : null}

            <Link
              href={cart.canCheckout ? "/checkout" : "/cart"}
              aria-disabled={!cart.canCheckout}
              className={buttonVariants({
                variant: cart.canCheckout ? "signal" : "outline",
                size: "lg",
                className: "w-full",
              })}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/store"
              className={buttonVariants({ variant: "ghost", size: "md", className: "w-full" })}
            >
              Continue Shopping
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
