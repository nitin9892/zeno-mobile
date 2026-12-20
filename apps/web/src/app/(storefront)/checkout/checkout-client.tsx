"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Landmark, Lock, MapPin, ShieldCheck, Truck } from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
import type { FulfillmentType } from "@platform/types";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  Textarea,
  buttonVariants,
} from "@platform/ui";
import { placeOnlineOrderAction } from "@/features/commerce/actions";
import type { HydratedCart } from "@/features/commerce/types";
import type { StorefrontPaymentOptionDTO } from "@/features/settings/queries";

export function CheckoutClient({
  cart,
  paymentOptions = [],
  defaultName,
  defaultEmail,
}: {
  cart: HydratedCart;
  paymentOptions?: StorefrontPaymentOptionDTO[];
  defaultName?: string | null;
  defaultEmail?: string | null;
}) {
  const router = useRouter();
  const [branchId, setBranchId] = React.useState(cart.selectedBranchId);
  const [fulfillmentType, setFulfillmentType] = React.useState<FulfillmentType>(
    cart.fulfillmentType
  );
  const [paymentMethod, setPaymentMethod] = React.useState<
    "pay_at_branch" | "cash_on_delivery" | "bank_transfer" | "upi" | "card"
  >(cart.fulfillmentType === "pickup" ? "pay_at_branch" : "cash_on_delivery");
  const [paymentRef, setPaymentRef] = React.useState("");

  const [customerName, setCustomerName] = React.useState(defaultName ?? "");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState(defaultEmail ?? "");
  const [recipientName, setRecipientName] = React.useState(defaultName ?? "");
  const [shippingPhone, setShippingPhone] = React.useState("");
  const [line1, setLine1] = React.useState("");
  const [line2, setLine2] = React.useState("");
  const [city, setCity] = React.useState("");
  const [stateName, setStateName] = React.useState("");
  const [postalCode, setPostalCode] = React.useState("");
  const [notes, setNotes] = React.useState("");

  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const activeBranch = cart.branches.find((b) => b.id === branchId) ?? cart.branches[0];
  const manualPayOption = paymentOptions.find((o) => o.provider === "manual_upi_bank");

  function handleFulfillmentSwitch(next: FulfillmentType) {
    setFulfillmentType(next);
    if (next === "pickup" && paymentMethod === "cash_on_delivery") {
      setPaymentMethod("pay_at_branch");
    }
    if (next === "delivery" && paymentMethod === "pay_at_branch") {
      setPaymentMethod("cash_on_delivery");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const payload = {
        branchId,
        fulfillmentType,
        paymentMethod,
        paymentRef:
          paymentMethod === "bank_transfer" || paymentMethod === "upi"
            ? paymentRef.trim() || undefined
            : undefined,
        customerName,
        customerPhone,
        customerEmail,
        notes,
        shippingAddress:
          fulfillmentType === "delivery"
            ? {
                recipientName: recipientName || customerName,
                phone: shippingPhone || customerPhone,
                line1,
                line2: line2 || undefined,
                city,
                state: stateName,
                postalCode,
              }
            : undefined,
      };

      const res = await placeOnlineOrderAction(payload);
      if (res.error || !res.orderNumber || !res.trackingToken) {
        setError(res.error ?? "Unable to confirm order.");
        return;
      }

      router.push(
        `/checkout?order=${encodeURIComponent(res.orderNumber)}&token=${encodeURIComponent(
          res.trackingToken
        )}`
      );
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        {error ? <Alert variant="danger">{error}</Alert> : null}

        <Card>
          <CardHeader>
            <CardTitle>1. Customer Contact Details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Full Name" htmlFor="co-name" required className="sm:col-span-2">
              <Input
                id="co-name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                required
              />
            </Field>
            <Field
              label="Mobile Number (10-digit India)"
              htmlFor="co-phone"
              hint="Used for order updates & invoice warranty binding"
              required
            >
              <Input
                id="co-phone"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="9820012345"
                required
              />
            </Field>
            <Field label="Email (Optional)" htmlFor="co-email">
              <Input
                id="co-email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="aarav@example.in"
              />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Fulfillment Branch &amp; Delivery Mode</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Dispatch / Pickup Branch" htmlFor="co-branch">
                <Select
                  id="co-branch"
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                >
                  {cart.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.city})
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Fulfillment Option">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={fulfillmentType === "pickup" ? "primary" : "outline"}
                    disabled={activeBranch ? !activeBranch.supportsPickup : false}
                    onClick={() => handleFulfillmentSwitch("pickup")}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Pickup
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={fulfillmentType === "delivery" ? "primary" : "outline"}
                    disabled={activeBranch ? !activeBranch.supportsPanIndiaShipping : false}
                    onClick={() => handleFulfillmentSwitch("delivery")}
                  >
                    <Truck className="h-3.5 w-3.5" />
                    Delivery
                  </Button>
                </div>
              </Field>
            </div>

            {fulfillmentType === "delivery" ? (
              <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
                <Field label="Recipient Name" htmlFor="ship-name" required>
                  <Input
                    id="ship-name"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder={customerName || "Full name"}
                    required
                  />
                </Field>
                <Field label="Delivery Phone" htmlFor="ship-phone" required>
                  <Input
                    id="ship-phone"
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value)}
                    placeholder={customerPhone || "9820012345"}
                    required
                  />
                </Field>
                <Field label="Address Line 1" htmlFor="ship-l1" required className="sm:col-span-2">
                  <Input
                    id="ship-l1"
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="House/Flat No, Building, Street"
                    required
                  />
                </Field>
                <Field label="Address Line 2 (Optional)" htmlFor="ship-l2" className="sm:col-span-2">
                  <Input
                    id="ship-l2"
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    placeholder="Landmark or Sector"
                  />
                </Field>
                <Field label="City" htmlFor="ship-city" required>
                  <Input
                    id="ship-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </Field>
                <Field label="State" htmlFor="ship-state" required>
                  <Input
                    id="ship-state"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    required
                  />
                </Field>
                <Field label="6-Digit PIN Code" htmlFor="ship-pin" required>
                  <Input
                    id="ship-pin"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="400051"
                    maxLength={6}
                    required
                  />
                </Field>
              </div>
            ) : (
              <Alert variant="info" className="text-xs">
                Stock will be atomically reserved at{" "}
                <strong>
                  {activeBranch?.name} ({activeBranch?.city})
                </strong>{" "}
                for store pickup &amp; IMEI inspection.
              </Alert>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>3. Payment Method &amp; Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Preferred Payment Option" htmlFor="co-pay-method">
              <Select
                id="co-pay-method"
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(
                    e.target.value as
                      | "pay_at_branch"
                      | "cash_on_delivery"
                      | "bank_transfer"
                      | "upi"
                      | "card"
                  )
                }
              >
                {fulfillmentType === "pickup" ? (
                  <option value="pay_at_branch">Pay at Branch Counter (UPI / Card / Cash)</option>
                ) : (
                  <option value="cash_on_delivery">Cash / UPI on Delivery</option>
                )}
                <option value="bank_transfer">
                  Manual Payment (UPI / Bank Transfer — Submit UTR No.)
                </option>
                <option value="upi">UPI Collect / Store UPI Transfer</option>
                <option value="card">Card Swipe / Payment Link at Verification</option>
              </Select>
            </Field>

            {paymentMethod === "bank_transfer" || paymentMethod === "upi" ? (
              <div className="space-y-4 rounded-xl border border-[var(--accent-champagne)]/50 bg-[var(--surface-ivory)]/60 p-4">
                <div className="flex items-start gap-2.5 text-xs">
                  <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-champagne)]" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {manualPayOption?.displayName ?? "Direct Store UPI / Bank Transfer"}
                    </p>
                    {manualPayOption?.publicDetails.upiId ? (
                      <p>
                        UPI ID:{" "}
                        <strong className="font-mono text-[var(--text-primary)]">
                          {manualPayOption.publicDetails.upiId}
                        </strong>
                        {manualPayOption.publicDetails.payeeName
                          ? ` (${manualPayOption.publicDetails.payeeName})`
                          : ""}
                      </p>
                    ) : null}
                    {manualPayOption?.publicDetails.accountNumberPublic ? (
                      <p className="text-[var(--text-secondary)]">
                        Bank: {manualPayOption.publicDetails.bankName || "Account"} ·{" "}
                        <span className="font-mono">
                          {manualPayOption.publicDetails.accountNumberPublic}
                        </span>
                        {manualPayOption.publicDetails.ifscCode
                          ? ` · IFSC ${manualPayOption.publicDetails.ifscCode}`
                          : ""}
                      </p>
                    ) : null}
                    <p className="text-[var(--text-secondary)]">
                      {manualPayOption?.publicDetails.instructions ??
                        "Transfer the exact total via UPI / NEFT / IMPS and enter your 12-digit UTR or Transaction Number below for admin verification."}
                    </p>
                  </div>
                </div>

                <Field
                  label="UTR / Transaction Reference Number"
                  htmlFor="co-utr"
                  required={paymentMethod === "bank_transfer"}
                  hint="Saved directly for fast bank reconciliation by our accounts team."
                >
                  <Input
                    id="co-utr"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value.toUpperCase())}
                    placeholder="e.g. 435512349876 or IMPS-981122"
                    maxLength={50}
                    required={paymentMethod === "bank_transfer"}
                  />
                </Field>
              </div>
            ) : null}
            <Field label="Order Notes (Optional)" htmlFor="co-notes">
              <Textarea
                id="co-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any GST billing notes or preferred pickup time"
              />
            </Field>
          </CardContent>
        </Card>
      </div>

      {/* Order Summary Sidebar */}
      <div className="lg:col-span-5">
        <Card className="sticky top-24">
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2.5 divide-y divide-[var(--border-subtle)] text-sm">
              {cart.lines.map((line) => (
                <div key={line.lineKey} className="flex justify-between gap-3 pt-2.5 first:pt-0">
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">{line.productName}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {line.variantTitle} × {line.quantity}
                      {line.unitCode ? ` · ${line.unitCode}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono tabular-nums">
                    {formatInrFromPaise(line.lineTotalPaise)}
                  </span>
                </div>
              ))}
            </div>

            <dl className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Subtotal</dt>
                <dd className="font-mono tabular-nums">{formatInrFromPaise(cart.subtotalPaise)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Included GST</dt>
                <dd className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  {formatInrFromPaise(cart.taxPaise)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Shipping</dt>
                <dd className="font-mono tabular-nums">
                  {cart.shippingPaise === 0 ? "Free" : formatInrFromPaise(cart.shippingPaise)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2.5 text-base font-semibold">
                <dt>Total (Server Authoritative)</dt>
                <dd className="font-mono tabular-nums">{formatInrFromPaise(cart.totalPaise)}</dd>
              </div>
            </dl>

            <div className="flex items-center gap-2 rounded-lg bg-[var(--surface-ivory)] p-3 text-xs text-[var(--text-secondary)]">
              <Lock className="h-4 w-4 shrink-0 text-[var(--accent-champagne)]" aria-hidden="true" />
              <span>
                Final totals &amp; GST breakdown are computed atomically on the server with immediate branch stock reservation.
              </span>
            </div>

            <Button
              type="submit"
              variant="signal"
              size="lg"
              className="w-full"
              disabled={isPending || !cart.canCheckout}
            >
              {isPending ? "Reserving Stock & Placing Order..." : "Confirm & Reserve Order"}
            </Button>

            <div className="text-center">
              <Link href="/cart" className="text-xs text-[var(--text-muted)] hover:underline">
                ← Edit Shopping Cart
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}

export function OrderConfirmationReceipt({
  receipt,
}: {
  receipt: NonNullable<Awaited<ReturnType<typeof import("@/features/commerce/queries").lookupPublicOrderReceipt>>["receipt"]>;
}) {
  return (
    <Card className="border-[var(--accent-champagne)]/50">
      <CardHeader className="border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-semibold tracking-wider uppercase">
                Order Confirmed &amp; Stock Reserved
              </span>
            </div>
            <CardTitle className="font-mono text-2xl">{receipt.orderNumber}</CardTitle>
            <p className="text-xs text-[var(--text-secondary)]">
              Placed on {new Date(receipt.placedAt).toLocaleString("en-IN")} · Branch:{" "}
              <strong>
                {receipt.branchName} ({receipt.branchCity})
              </strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="champagne" className="capitalize">
              {receipt.fulfillmentType}
            </Badge>
            <Badge variant="success" className="capitalize">
              {receipt.status.replace(/_/g, " ")}
            </Badge>
            <Badge variant="outline" className="capitalize">
              Payment: {receipt.paymentStatus.replace(/_/g, " ")}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-5">
        <div className="divide-y divide-[var(--border-subtle)] text-sm">
          {receipt.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="font-medium text-[var(--text-primary)]">{item.titleSnapshot}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  SKU: <span className="font-mono">{item.skuSnapshot}</span> · Qty {item.quantity}
                  {item.warrantyMonths > 0 ? (
                    <span className="ml-2 inline-flex items-center gap-1 text-emerald-700">
                      <ShieldCheck className="h-3 w-3" /> {item.warrantyMonths}-mo warranty
                    </span>
                  ) : null}
                </p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <p>{formatInrFromPaise(item.lineTotalPaise)}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  GST {formatInrFromPaise(item.gstPaise)}
                </p>
              </div>
            </div>
          ))}
        </div>

        <dl className="space-y-2 border-t border-[var(--border-subtle)] pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-[var(--text-secondary)]">Subtotal</dt>
            <dd className="font-mono tabular-nums">{formatInrFromPaise(receipt.subtotalPaise)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--text-secondary)]">Included GST</dt>
            <dd className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
              {formatInrFromPaise(receipt.taxPaise)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--text-secondary)]">Shipping</dt>
            <dd className="font-mono tabular-nums">
              {receipt.shippingPaise === 0 ? "Free" : formatInrFromPaise(receipt.shippingPaise)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 text-base font-semibold">
            <dt>Order Total</dt>
            <dd className="font-mono tabular-nums">{formatInrFromPaise(receipt.totalPaise)}</dd>
          </div>
        </dl>

        {receipt.paymentRef ? (
          <Alert variant="info" className="text-xs">
            Submitted UTR / Transaction Reference:{" "}
            <strong className="font-mono">{receipt.paymentRef}</strong> ·{" "}
            {receipt.paymentStatus === "captured"
              ? "Verified & Captured"
              : "Awaiting Admin/Accounts Verification"}
          </Alert>
        ) : null}

        {receipt.trackingAwb ? (
          <Alert variant="info" className="text-xs">
            Shipped via <strong>{receipt.courierName || "Courier"}</strong> · Tracking AWB:{" "}
            <span className="font-mono font-semibold">{receipt.trackingAwb}</span>
          </Alert>
        ) : null}

        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/store" className={buttonVariants({ variant: "signal", size: "md" })}>
            Continue Shopping
          </Link>
          <Link href="/account" className={buttonVariants({ variant: "outline", size: "md" })}>
            View Customer Account
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
