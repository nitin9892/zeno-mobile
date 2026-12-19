import { requirePortalAccess } from "@/lib/auth/dal";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import { StaffShell } from "@/components/shells/staff-shell";

export const dynamic = "force-dynamic";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const [viewer, brand] = await Promise.all([
    requirePortalAccess("staff"),
    getActiveBrandConfig(),
  ]);
  return (
    <StaffShell viewer={viewer} brand={brand}>
      {children}
    </StaffShell>
  );
}
