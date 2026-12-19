import { requirePortalAccess } from "@/lib/auth/dal";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { AdminShell } from "@/components/shells/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [viewer, brand] = await Promise.all([
    requirePortalAccess("admin"),
    getActiveBrandConfig(),
  ]);
  return (
    <AdminShell viewer={viewer} brand={brand}>
      {children}
    </AdminShell>
  );
}
