import { requirePortalAccess } from "@/lib/auth/dal";
import { StaffShell } from "@/components/shells/staff-shell";

export const dynamic = "force-dynamic";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requirePortalAccess("staff");
  return <StaffShell viewer={viewer}>{children}</StaffShell>;
}
