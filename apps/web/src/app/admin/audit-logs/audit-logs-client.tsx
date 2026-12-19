"use client";

import { useMemo, useState } from "react";
import { Eye, Search, ShieldCheck } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/ui";

export interface AuditLogRowDTO {
  id: number;
  action: string;
  tableName: string;
  recordId: string;
  actorRole: string | null;
  actorUserId: string | null;
  branchCode: string | null;
  createdAt: string;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
}

export function AuditLogsInspector({ logs }: { logs: AuditLogRowDTO[] }) {
  const [tableFilter, setTableFilter] = useState("ALL");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [inspected, setInspected] = useState<AuditLogRowDTO | null>(null);

  const uniqueTables = useMemo(() => {
    return Array.from(new Set(logs.map((l) => l.tableName))).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return logs.filter((entry) => {
      if (tableFilter !== "ALL" && entry.tableName !== tableFilter) return false;
      if (actionFilter !== "ALL" && entry.action !== actionFilter) return false;
      if (q) {
        const hay = `${entry.recordId} ${entry.tableName} ${entry.branchCode ?? ""} ${entry.actorRole ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, tableFilter, actionFilter, searchTerm]);

  const changedFields = useMemo(() => {
    if (!inspected) return [];
    const oldObj = inspected.oldData ?? {};
    const newObj = inspected.newData ?? {};
    const keys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)])).sort();
    return keys.map((key) => {
      const before = oldObj[key];
      const after = newObj[key];
      return {
        key,
        before: before === undefined ? "—" : JSON.stringify(before),
        after: after === undefined ? "—" : JSON.stringify(after),
        changed: JSON.stringify(before) !== JSON.stringify(after),
      };
    });
  }, [inspected]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Immutable Audit Logs</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Append-only forensic change history across permissions, inventory movements, financials, deals, exchanges, and organization settings.
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-3 pt-5 sm:grid-cols-[200px_160px_1fr]">
          <Select value={tableFilter} onChange={(e) => setTableFilter(e.target.value)}>
            <option value="ALL">All Entities ({logs.length})</option>
            {uniqueTables.map((tbl) => (
              <option key={tbl} value={tbl}>
                {tbl}
              </option>
            ))}
          </Select>

          <Select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
            <option value="ALL">All Actions</option>
            <option value="INSERT">INSERT</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
          </Select>

          <div className="relative">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[var(--text-muted)]" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by Record ID, branch code, or DB role..."
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit Events ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck className="h-5 w-5" />}
              title="No audit records match your filters"
              description="Try clearing filters or perform audited operations to inspect events."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Record ID</TableHead>
                  <TableHead>Actor Role</TableHead>
                  <TableHead className="text-right">Payload</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-mono text-xs text-[var(--text-secondary)]">
                      {new Date(entry.createdAt).toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          entry.action === "DELETE"
                            ? "danger"
                            : entry.action === "UPDATE"
                              ? "warning"
                              : "champagne"
                        }
                      >
                        {entry.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{entry.tableName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        {entry.branchCode ?? "ORG"}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[var(--text-muted)]">
                      {entry.recordId}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {entry.actorRole ?? "system"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setInspected(entry)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect Diff
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(inspected)}
        onClose={() => setInspected(null)}
        title={`Audit Diff · ${inspected?.tableName ?? ""} (${inspected?.action ?? ""})`}
        description={
          inspected
            ? `Record ${inspected.recordId} at ${new Date(inspected.createdAt).toLocaleString("en-IN")}`
            : undefined
        }
      >
        {inspected ? (
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1 text-xs">
            {changedFields.map((field) => (
              <div
                key={field.key}
                className={
                  field.changed
                    ? "rounded-lg border border-[var(--accent-champagne)]/40 bg-[var(--surface-elevated)] p-2.5"
                    : "rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2.5 opacity-70"
                }
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold">{field.key}</span>
                  {field.changed ? <Badge variant="signal">Changed</Badge> : null}
                </div>
                <div className="mt-1.5 grid gap-2 sm:grid-cols-2 font-mono text-[11px] break-all">
                  <div>
                    <span className="text-[var(--text-muted)]">Before: </span>
                    {field.before}
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">After: </span>
                    {field.after}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
