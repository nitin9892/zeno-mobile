import { StorefrontShell } from "@/components/shells/storefront-shell";
import { getViewerContext } from "@/lib/auth/dal";
import { readCartCookie } from "@/lib/cart/cookie";
import { getActiveBrandConfig } from "@/lib/settings/brand";

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const brand = await getActiveBrandConfig();
  let cartCount = 0;
  let accountHref = "/login";
  let accountLabel = "Sign In";

  try {
    const [cart, viewer] = await Promise.all([readCartCookie(), getViewerContext()]);
    cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    if (viewer) {
      accountHref = viewer.defaultPortalPath;
      accountLabel =
        viewer.defaultPortalPath === "/account"
          ? viewer.fullName?.split(" ")[0] || "Account"
          : "Open Portal";
    }
  } catch {
    // Graceful static fallback when cookies are unavailable during prerendering
  }

  return (
    <StorefrontShell
      brand={brand}
      cartCount={cartCount}
      accountHref={accountHref}
      accountLabel={accountLabel}
    >
      {children}
    </StorefrontShell>
  );
}
