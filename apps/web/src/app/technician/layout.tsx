import { requirePortalAccess } from "@/lib/auth/dal";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { TechnicianShell } from "@/components/shells/technician-shell";

export const dynamic = "force-dynamic";

export default async function TechnicianLayout({ children }: { children: React.ReactNode }) {
  const [viewer, brand] = await Promise.all([
    requirePortalAccess("technician"),
    getActiveBrandConfig(),
  ]);
  return (
    <TechnicianShell viewer={viewer} brand={brand}>
      {children}
    </TechnicianShell>
  );
}
