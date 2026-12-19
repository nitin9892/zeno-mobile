import { ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requirePortalAccess } from "@/lib/auth/dal";
import {
  Alert,
  Badge,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/ui";

export default async function AdminAuditLogsPage() {
  const viewer = await requirePortalAccess("admin");
  const canViewAudit =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) => b.permissions.includes("audit.view"));

  if (!canViewAudit) {
    return (
      <Alert variant="warning" title="Permission Required">
        Your role does not include <code className="font-mono">audit.view</code> permission.
      </Alert>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: logs } = await supabase
    .from("audit_logs")
    .select("id, action, table_name, record_id, actor_role, created_at, new_data")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Immutable Audit Logs</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Append-only database audit trail protecting governance, permissions, stock, and financial records.
        </p>
      </div>

      {logs && logs.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Table</TableHead>
              <TableHead>Record ID</TableHead>
              <TableHead>DB Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="font-mono text-xs text-[var(--text-secondary)]">
                  {new Date(entry.created_at).toLocaleString("en-IN")}
                </TableCell>
                <TableCell>
                  <Badge variant={entry.action === "DELETE" ? "danger" : "champagne"}>
                    {entry.action}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">{entry.table_name}</TableCell>
                <TableCell className="font-mono text-xs text-[var(--text-muted)]">
                  {entry.record_id}
                </TableCell>
                <TableCell className="font-mono text-xs">{entry.actor_role ?? "system"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="No audit records available"
          description="Database mutations on audited entities will appear here chronologically."
        />
      )}
    </div>
  );
}
