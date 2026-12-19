import { TechnicianShell } from "@/components/shells/technician-shell";

export default function TechnicianLayout({ children }: { children: React.ReactNode }) {
  return <TechnicianShell>{children}</TechnicianShell>;
}
