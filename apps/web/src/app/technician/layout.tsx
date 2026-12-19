import { requirePortalAccess } from "@/lib/auth/dal";
import { TechnicianShell } from "@/components/shells/technician-shell";

export const dynamic = "force-dynamic";

export default async function TechnicianLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requirePortalAccess("technician");
  return <TechnicianShell viewer={viewer}>{children}</TechnicianShell>;
}
