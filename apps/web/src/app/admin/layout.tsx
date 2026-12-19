import { requirePortalAccess } from "@/lib/auth/dal";
import { AdminShell } from "@/components/shells/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requirePortalAccess("admin");
  return <AdminShell viewer={viewer}>{children}</AdminShell>;
}
