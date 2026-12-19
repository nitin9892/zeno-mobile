import { StorefrontShell } from "@/components/shells/storefront-shell";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return <StorefrontShell>{children}</StorefrontShell>;
}
