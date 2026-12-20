import Link from "next/link";
import { getViewerContext } from "@/lib/auth/dal";
import { getHydratedCart, lookupPublicOrderReceipt } from "@/features/commerce/queries";
import { getStorefrontPaymentOptions, getStorefrontPickupSettings } from "@/features/settings/queries";
import { Alert, buttonVariants } from "@platform/ui";
import { CheckoutClient, OrderConfirmationReceipt } from "./checkout-client";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; token?: string }>;
}) {
  const sp = await searchParams;
  const orderNumber = sp.order?.trim();
  const trackingToken = sp.token?.trim();

  if (orderNumber && trackingToken) {
    const result = await lookupPublicOrderReceipt(orderNumber, trackingToken);
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Order Confirmation</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Keep this link or your order number handy for branch pickup or dispatch tracking.
          </p>
        </div>

        {result.receipt ? (
          <OrderConfirmationReceipt receipt={result.receipt} />
        ) : (
          <Alert variant="danger" className="space-y-3">
            <p>{result.error ?? "Unable to verify order confirmation."}</p>
            <Link href="/store" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Back to Store
            </Link>
          </Alert>
        )}
      </div>
    );
  }

  const [cart, viewer, paymentOptions, pickupSettings] = await Promise.all([
    getHydratedCart(),
    getViewerContext(),
    getStorefrontPaymentOptions(),
    getStorefrontPickupSettings(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Checkout</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          No account required — complete your branch pickup or Pan-India delivery reservation.
        </p>
      </div>

      {!cart.canCheckout ? (
        <Alert variant="warning" className="flex flex-wrap items-center justify-between gap-4">
          <span>{cart.blockingReason ?? "Your cart is empty."}</span>
          <Link href="/cart" className={buttonVariants({ variant: "signal", size: "sm" })}>
            Review Cart
          </Link>
        </Alert>
      ) : (
        <CheckoutClient
          cart={cart}
          paymentOptions={paymentOptions}
          pickupSettings={pickupSettings}
          defaultName={viewer?.fullName}
          defaultEmail={viewer?.email}
        />
      )}
    </div>
  );
}
