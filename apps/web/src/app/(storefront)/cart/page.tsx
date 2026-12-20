import { getHydratedCart } from "@/features/commerce/queries";
import { getStorefrontPickupSettings } from "@/features/settings/queries";
import { CartClient } from "./cart-client";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const [cart, pickupSettings] = await Promise.all([
    getHydratedCart(),
    getStorefrontPickupSettings(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Shopping Cart</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Server-verified pricing, GST transparency, and live branch stock checks before checkout.
        </p>
      </div>

      <CartClient cart={cart} pickupSettings={pickupSettings} />
    </div>
  );
}
