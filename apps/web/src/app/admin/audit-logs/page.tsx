import { Alert } from "@platform/ui";
import { requireAdminRouteAccess } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuditLogsInspector, type AuditLogRowDTO } from "./audit-logs-client";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage() {
  const viewer = await requireAdminRouteAccess("/admin/audit-logs");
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
  const { data: logsRaw } = await supabase
    .from("audit_logs")
    .select(
      `
      id, action, table_name, record_id, actor_role, actor_user_id,
      created_at, old_data, new_data,
      branches ( code )
    `
    )
    .order("created_at", { ascending: false })
    .limit(120);

  const logs: AuditLogRowDTO[] = (logsRaw ?? []).map((entry) => {
    const br = Array.isArray(entry.branches) ? entry.branches[0] : entry.branches;
    return {
      id: entry.id,
      action: entry.action,
      tableName: entry.table_name,
      recordId: entry.record_id,
      actorRole: entry.actor_role,
      actorUserId: entry.actor_user_id,
      branchCode: br?.code ?? null,
      createdAt: entry.created_at,
      oldData:
        entry.old_data && typeof entry.old_data === "object" && !Array.isArray(entry.old_data)
          ? (entry.old_data as Record<string, unknown>)
          : null,
      newData:
        entry.new_data && typeof entry.new_data === "object" && !Array.isArray(entry.new_data)
          ? (entry.new_data as Record<string, unknown>)
          : null,
    };
  });

  return <AuditLogsInspector logs={logs} />;
}
