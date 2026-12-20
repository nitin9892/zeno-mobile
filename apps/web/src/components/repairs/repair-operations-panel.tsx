"use client";

import * as React from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  FileText,
  PackageCheck,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wrench,
  XCircle,
} from "lucide-react";
import {
  DEVICE_BRAND_MODEL_CATALOG,
  type BrandModelGroup,
} from "@platform/config";
import { computeRepairQuoteTotals, formatInrFromPaise, rupeesToPaise } from "@platform/business-logic";
import { DeviceBrandModelPicker } from "@/components/device-brand-model-picker";
import type { RepairStatus } from "@platform/types";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@platform/ui";
import {
  assignTechnicianAction,
  cancelRepairTicketAction,
  completeRepairHandoverAction,
  createRepairQuotationAction,
  intakeRepairDeviceAction,
  issueRepairPartAction,
  reviewRepairQcAction,
} from "@/features/repairs/actions";

export interface RepairTicketManagementRow {
  id: string;
  branchId: string;
  branchCode: string;
  branchName: string;
  repairCode: string;
  customerName: string;
  customerPhone: string;
  deviceBrand: string;
  deviceModel: string;
  imeiLast4: string | null;
  issueCategory: string;
  reportedIssue: string;
  status: RepairStatus;
  assignedTechnicianId: string | null;
  approvedQuotationTotalPaise: number | null;
  latestQuoteNumber: string | null;
  latestQuoteStatus: string | null;
  warrantyNumber: string | null;
  bookedAt: string;
  diagnosticsSummary: string | null;
  pendingParts: { id: string; partName: string; partSku: string; quantity: number }[];
}

export interface TechOption {
  branchId: string;
  userId: string;
  role: string;
  fullName: string;
}

export interface BranchSparePartOption {
  id: string;
  branchId: string;
  partSku: string;
  name: string;
  onHandQty: number;
  unitSellingPaise: number;
}

const STATUS_BADGE: Record<RepairStatus, "neutral" | "champagne" | "signal" | "success" | "warning" | "danger"> = {
  booking_received: "warning",
  device_received: "champagne",
  under_diagnosis: "champagne",
  quotation_sent: "signal",
  waiting_for_approval: "warning",
  repair_in_progress: "signal",
  quality_check: "signal",
  ready_for_pickup: "success",
  delivered: "success",
  cancelled: "danger",
};

interface QuoteDraftItem {
  id: string;
  itemType: "part" | "labor";
  sparePartId: string;
  description: string;
  quantity: number;
  unitPriceRupees: string;
}

export function RepairOperationsPanel({
  tickets,
  branches,
  technicians,
  spareParts,
  issues,
  deviceCatalog = DEVICE_BRAND_MODEL_CATALOG,
  defaultBranchId,
  permissions,
}: {
  tickets: RepairTicketManagementRow[];
  branches: { id: string; code: string; name: string }[];
  technicians: TechOption[];
  spareParts: BranchSparePartOption[];
  issues: { id: string; title: string }[];
  deviceCatalog?: BrandModelGroup[];
  defaultBranchId?: string | null;
  permissions: {
    canIntake: boolean;
    canQuote: boolean;
    canQc: boolean;
    canHandover: boolean;
  };
}) {
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [feedback, setFeedback] = React.useState<{ error?: string; success?: string }>({});
  const [isPending, startTransition] = React.useTransition();

  // Walk-in / Online Drop-off Intake Modal
  const [intakeOpen, setIntakeOpen] = React.useState(false);
  const [intakeTargetTicket, setIntakeTargetTicket] =
    React.useState<RepairTicketManagementRow | null>(null);
  const [intakeState, intakeFormAction, intakePending] = React.useActionState(
    intakeRepairDeviceAction,
    {}
  );

  // Assign Tech Modal
  const [assignTarget, setAssignTarget] = React.useState<RepairTicketManagementRow | null>(null);
  const [selectedTechId, setSelectedTechId] = React.useState("");

  // Quotation Modal
  const [quoteTarget, setQuoteTarget] = React.useState<RepairTicketManagementRow | null>(null);
  const [quoteItems, setQuoteItems] = React.useState<QuoteDraftItem[]>([
    { id: "q1", itemType: "labor", sparePartId: "", description: "Bench Repair & Calibration", quantity: 1, unitPriceRupees: "1200" },
  ]);
  const [quoteNotes, setQuoteNotes] = React.useState("");

  // QC Modal
  const [qcTarget, setQcTarget] = React.useState<RepairTicketManagementRow | null>(null);
  const [qcPassed, setQcPassed] = React.useState(true);
  const [qcNotes, setQcNotes] = React.useState("");

  // Handover Modal
  const [handoverTarget, setHandoverTarget] =
    React.useState<RepairTicketManagementRow | null>(null);
  const [handoverState, handoverFormAction, handoverPending] = React.useActionState(
    completeRepairHandoverAction,
    {}
  );

  // Cancel Modal
  const [cancelTarget, setCancelTarget] = React.useState<RepairTicketManagementRow | null>(null);
  const [cancelReason, setCancelReason] = React.useState("");

  const filteredTickets = React.useMemo(() => {
    if (statusFilter === "all") return tickets;
    return tickets.filter((t) => t.status === statusFilter);
  }, [tickets, statusFilter]);

  const quotePreview = React.useMemo(() => {
    try {
      const parsed = quoteItems.map((i) => ({
        quantity: i.quantity,
        unitPricePaise: i.unitPriceRupees.trim() ? rupeesToPaise(i.unitPriceRupees) : 0,
      }));
      return computeRepairQuoteTotals(parsed, 1800);
    } catch {
      return null;
    }
  }, [quoteItems]);

  function openQuoteModal(t: RepairTicketManagementRow) {
    setQuoteTarget(t);
    setQuoteItems([
      {
        id: "q1",
        itemType: "labor",
        sparePartId: "",
        description: `${t.issueCategory} — Precision Labor`,
        quantity: 1,
        unitPriceRupees: "1500",
      },
    ]);
    setQuoteNotes("");
  }

  function handleIssuePart(usageId: string) {
    setFeedback({});
    startTransition(async () => {
      const res = await issueRepairPartAction(usageId);
      setFeedback(res);
    });
  }

  function submitAssignTech(e: React.FormEvent) {
    e.preventDefault();
    if (!assignTarget) return;
    setFeedback({});
    const targetId = assignTarget.id;
    startTransition(async () => {
      const res = await assignTechnicianAction(targetId, selectedTechId);
      setFeedback(res);
      if (res.success) setAssignTarget(null);
    });
  }

  function submitQuotation(e: React.FormEvent) {
    e.preventDefault();
    if (!quoteTarget) return;
    setFeedback({});
    const targetId = quoteTarget.id;
    startTransition(async () => {
      const res = await createRepairQuotationAction({
        ticketId: targetId,
        gstRateBps: 1800,
        notes: quoteNotes || undefined,
        items: quoteItems,
      });
      setFeedback(res);
      if (res.success) setQuoteTarget(null);
    });
  }

  function submitQcReview(e: React.FormEvent) {
    e.preventDefault();
    if (!qcTarget) return;
    setFeedback({});
    const targetId = qcTarget.id;
    startTransition(async () => {
      const res = await reviewRepairQcAction(targetId, qcPassed, qcNotes);
      setFeedback(res);
      if (res.success) {
        setQcTarget(null);
        setQcNotes("");
      }
    });
  }

  function submitCancel(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelTarget) return;
    setFeedback({});
    const targetId = cancelTarget.id;
    startTransition(async () => {
      const res = await cancelRepairTicketAction(targetId, cancelReason);
      setFeedback(res);
      if (res.success) {
        setCancelTarget(null);
        setCancelReason("");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            "all",
            "booking_received",
            "device_received",
            "under_diagnosis",
            "waiting_for_approval",
            "repair_in_progress",
            "quality_check",
            "ready_for_pickup",
            "delivered",
          ].map((st) => (
            <Button
              key={st}
              type="button"
              size="sm"
              variant={statusFilter === st ? "primary" : "outline"}
              onClick={() => setStatusFilter(st)}
              className="capitalize"
            >
              {st === "all" ? `All (${tickets.length})` : st.replace(/_/g, " ")}
            </Button>
          ))}
        </div>

        {permissions.canIntake && branches.length > 0 ? (
          <Button
            type="button"
            variant="signal"
            size="md"
            onClick={() => {
              setIntakeTargetTicket(null);
              setIntakeOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Walk-In Repair Intake
          </Button>
        ) : null}
      </div>

      {feedback.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback.success ? <Alert variant="success">{feedback.success}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Repair Service Tickets ({filteredTickets.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredTickets.length === 0 ? (
            <EmptyState
              icon={<Wrench className="h-6 w-6" />}
              title="No repair tickets in this view"
              description="Online repair bookings and walk-in device intakes appear here across the complete 10-step lifecycle."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket &amp; Branch</TableHead>
                  <TableHead>Customer &amp; Device</TableHead>
                  <TableHead>Diagnosis / Parts</TableHead>
                  <TableHead>Status &amp; Quote</TableHead>
                  <TableHead className="text-right">Workflow Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTickets.map((t) => {
                  const techName =
                    technicians.find((tc) => tc.userId === t.assignedTechnicianId)?.fullName ??
                    (t.assignedTechnicianId ? `Tech ${t.assignedTechnicianId.slice(0, 6)}` : "Unassigned");

                  return (
                    <TableRow key={t.id}>
                      <TableCell>
                        <p className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                          {t.repairCode}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {t.branchCode} · {new Date(t.bookedAt).toLocaleDateString("en-IN")}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs font-medium text-[var(--text-primary)]">
                          {t.customerName} ({t.customerPhone})
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {t.deviceBrand} {t.deviceModel}
                          {t.imeiLast4 ? ` · ••${t.imeiLast4}` : ""}
                        </p>
                        <p className="max-w-xs truncate text-[11px] text-[var(--text-muted)]">
                          {t.issueCategory}: {t.reportedIssue}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs text-[var(--text-secondary)]">Bench: {techName}</p>
                        {t.diagnosticsSummary ? (
                          <p className="max-w-xs truncate text-[11px] text-[var(--text-muted)]">
                            Dx: {t.diagnosticsSummary}
                          </p>
                        ) : null}
                        {t.pendingParts.map((pp) => (
                          <div key={pp.id} className="mt-1 flex items-center gap-1.5">
                            <Badge variant="warning" className="text-[10px]">
                              Req: {pp.partSku} ×{pp.quantity}
                            </Badge>
                            {permissions.canIntake ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isPending}
                                onClick={() => handleIssuePart(pp.id)}
                                className="h-6 px-2 text-[10px]"
                              >
                                Issue
                              </Button>
                            ) : null}
                          </div>
                        ))}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_BADGE[t.status]} className="capitalize">
                          {t.status.replace(/_/g, " ")}
                        </Badge>
                        {t.approvedQuotationTotalPaise !== null ? (
                          <p className="mt-1 font-mono text-xs font-semibold text-emerald-500">
                            Approved: {formatInrFromPaise(t.approvedQuotationTotalPaise)}
                          </p>
                        ) : t.latestQuoteNumber ? (
                          <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                            {t.latestQuoteNumber} ({t.latestQuoteStatus})
                          </p>
                        ) : null}
                        {t.warrantyNumber ? (
                          <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-emerald-600">
                            <ShieldCheck className="h-3 w-3" /> {t.warrantyNumber}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {permissions.canIntake && t.status === "booking_received" ? (
                            <Button
                              size="sm"
                              variant="signal"
                              onClick={() => {
                                setIntakeTargetTicket(t);
                                setIntakeOpen(true);
                              }}
                            >
                              Check-in Device
                            </Button>
                          ) : null}

                          {permissions.canIntake &&
                          !["delivered", "cancelled"].includes(t.status) ? (
                            <Button
                              size="sm"
                              variant="outline"
                              title="Assign Technician"
                              onClick={() => {
                                setAssignTarget(t);
                                setSelectedTechId(
                                  t.assignedTechnicianId ??
                                    technicians.find((tc) => tc.branchId === t.branchId)?.userId ??
                                    ""
                                );
                              }}
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                            </Button>
                          ) : null}

                          {permissions.canQuote &&
                          ["device_received", "under_diagnosis", "waiting_for_approval"].includes(
                            t.status
                          ) ? (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => openQuoteModal(t)}
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Quote
                            </Button>
                          ) : null}

                          {permissions.canQc && t.status === "quality_check" ? (
                            <Button
                              size="sm"
                              variant="signal"
                              onClick={() => {
                                setQcTarget(t);
                                setQcPassed(true);
                              }}
                            >
                              <ClipboardCheck className="h-3.5 w-3.5" />
                              Inspect QC
                            </Button>
                          ) : null}

                          {permissions.canHandover && t.status === "ready_for_pickup" ? (
                            <Button
                              size="sm"
                              variant="signal"
                              onClick={() => setHandoverTarget(t)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Handover
                            </Button>
                          ) : null}

                          {permissions.canIntake &&
                          !["delivered", "cancelled", "quality_check"].includes(t.status) ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              title="Cancel Repair"
                              onClick={() => setCancelTarget(t)}
                            >
                              <XCircle className="h-3.5 w-3.5 text-red-500" />
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Intake / Check-in Modal */}
      <Modal
        open={intakeOpen}
        onClose={() => setIntakeOpen(false)}
        title={
          intakeTargetTicket
            ? `Device Drop-off Check-in (${intakeTargetTicket.repairCode})`
            : "Walk-In Repair Device Intake"
        }
        description="Log physical intake condition & accessories without storing device passcodes."
      >
        <form action={intakeFormAction} className="space-y-3">
          {intakeTargetTicket ? (
            <>
              <input type="hidden" name="ticketId" value={intakeTargetTicket.id} />
              <input type="hidden" name="branchId" value={intakeTargetTicket.branchId} />
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Branch" htmlFor="in-branch" required>
                  <Select
                    id="in-branch"
                    name="branchId"
                    defaultValue={defaultBranchId ?? branches[0]?.id ?? ""}
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Issue Category" htmlFor="in-cat" required>
                  <Select id="in-cat" name="issueCategory">
                    {issues.map((i) => (
                      <option key={i.id} value={i.title}>
                        {i.title}
                      </option>
                    ))}
                    <option value="General Diagnostics">General Diagnostics</option>
                  </Select>
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Customer Name" htmlFor="in-cname" required>
                  <Input id="in-cname" name="customerName" required />
                </Field>
                <Field label="Customer Mobile" htmlFor="in-cphone" required>
                  <Input id="in-cphone" name="customerPhone" placeholder="9820012345" required />
                </Field>
              </div>
              <DeviceBrandModelPicker
                catalog={deviceCatalog}
                idPrefix="in"
                compact
                defaultBrand={deviceCatalog[0]?.brandName ?? "Apple"}
                defaultModel={deviceCatalog[0]?.models[0] ?? "iPhone 15"}
                brandInputName="deviceBrand"
                modelInputName="deviceModel"
              />
              <Field label="Reported Issue" htmlFor="in-issue" required>
                <Input id="in-issue" name="reportedIssue" placeholder="Symptom description" required />
              </Field>
            </>
          )}

          {intakeState.error ? <Alert variant="danger">{intakeState.error}</Alert> : null}
          {intakeState.success ? <Alert variant="success">{intakeState.success}</Alert> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="IMEI Last 4 Digits (Optional)" htmlFor="in-imei4">
              <Input
                id="in-imei4"
                name="imeiLast4"
                defaultValue={intakeTargetTicket?.imeiLast4 ?? ""}
                maxLength={4}
                placeholder="Last 4 digits"
              />
            </Field>
            <Field label="Accessories Left (Comma Separated)" htmlFor="in-acc">
              <Input id="in-acc" name="accessoriesLeft" placeholder="SIM Tray, Cover" />
            </Field>
          </div>

          <Field label="Assign Bench Technician (Optional)" htmlFor="in-tech">
            <Select id="in-tech" name="assignedTechnicianId" defaultValue="">
              <option value="">-- Assign later --</option>
              {(intakeTargetTicket
                ? technicians.filter((tc) => tc.branchId === intakeTargetTicket.branchId)
                : technicians
              ).map((tc) => (
                <option key={`${tc.branchId}:${tc.userId}`} value={tc.userId}>
                  {tc.fullName} ({tc.role})
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Intake Physical Condition Notes"
            htmlFor="in-cond"
            hint="Record scratches, cracks, power state (do NOT record passcodes)."
            required
          >
            <Textarea
              id="in-cond"
              name="intakeConditionNotes"
              rows={2}
              placeholder="Screen cracked top-right; frame intact; boots to lock screen."
              required
            />
          </Field>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIntakeOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="signal" disabled={intakePending}>
              {intakePending ? "Checking In..." : "Confirm Check-in"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Technician Modal */}
      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Technician (${assignTarget?.repairCode ?? ""})`}
      >
        {assignTarget ? (
          <form onSubmit={submitAssignTech} className="space-y-4">
            <Field label="Branch Technician" htmlFor="as-tech" required>
              <Select
                id="as-tech"
                value={selectedTechId}
                onChange={(e) => setSelectedTechId(e.target.value)}
                required
              >
                <option value="">-- Choose technician --</option>
                {technicians
                  .filter((tc) => tc.branchId === assignTarget.branchId)
                  .map((tc) => (
                    <option key={tc.userId} value={tc.userId}>
                      {tc.fullName} ({tc.role})
                    </option>
                  ))}
              </Select>
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAssignTarget(null)}>
                Close
              </Button>
              <Button type="submit" variant="signal" disabled={isPending}>
                {isPending ? "Assigning..." : "Save Assignment"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      {/* Create Quotation Modal */}
      <Modal
        open={Boolean(quoteTarget)}
        onClose={() => setQuoteTarget(null)}
        title={`Generate Quotation (${quoteTarget?.repairCode ?? ""})`}
        description="Itemize spare parts + technician labor with 18% GST before customer approval."
      >
        {quoteTarget ? (
          <form onSubmit={submitQuotation} className="space-y-4">
            <div className="space-y-2">
              {quoteItems.map((item) => {
                const branchPartsList = spareParts.filter(
                  (p) => p.branchId === quoteTarget.branchId
                );
                return (
                  <div
                    key={item.id}
                    className="grid gap-2 rounded-lg border border-[var(--border-subtle)] p-2.5 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-3">
                      <Select
                        value={item.itemType}
                        onChange={(e) =>
                          setQuoteItems((prev) =>
                            prev.map((q) =>
                              q.id === item.id
                                ? { ...q, itemType: e.target.value as "part" | "labor", sparePartId: "" }
                                : q
                            )
                          )
                        }
                      >
                        <option value="labor">Labor</option>
                        <option value="part">Spare Part</option>
                      </Select>
                    </div>
                    {item.itemType === "part" && branchPartsList.length > 0 ? (
                      <div className="sm:col-span-9">
                        <Select
                          value={item.sparePartId}
                          onChange={(e) => {
                            const part = branchPartsList.find((p) => p.id === e.target.value);
                            setQuoteItems((prev) =>
                              prev.map((q) =>
                                q.id === item.id
                                  ? {
                                      ...q,
                                      sparePartId: e.target.value,
                                      description: part ? part.name : q.description,
                                      unitPriceRupees: part
                                        ? String(part.unitSellingPaise / 100)
                                        : q.unitPriceRupees,
                                    }
                                  : q
                              )
                            );
                          }}
                        >
                          <option value="">-- Select branch spare part --</option>
                          {branchPartsList.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.partSku}) — ₹{p.unitSellingPaise / 100} ({p.onHandQty} avail)
                            </option>
                          ))}
                        </Select>
                      </div>
                    ) : null}
                    <div className="sm:col-span-6">
                      <Input
                        value={item.description}
                        onChange={(e) =>
                          setQuoteItems((prev) =>
                            prev.map((q) =>
                              q.id === item.id ? { ...q, description: e.target.value } : q
                            )
                          )
                        }
                        placeholder="Line description"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          setQuoteItems((prev) =>
                            prev.map((q) =>
                              q.id === item.id ? { ...q, quantity: Number(e.target.value) } : q
                            )
                          )
                        }
                      />
                    </div>
                    <div className="flex gap-1 sm:col-span-4">
                      <Input
                        value={item.unitPriceRupees}
                        onChange={(e) =>
                          setQuoteItems((prev) =>
                            prev.map((q) =>
                              q.id === item.id ? { ...q, unitPriceRupees: e.target.value } : q
                            )
                          )
                        }
                        placeholder="Rate ₹"
                        required
                      />
                      {quoteItems.length > 1 ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setQuoteItems((prev) => prev.filter((q) => q.id !== item.id))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setQuoteItems((prev) => [
                    ...prev,
                    {
                      id: `q${Date.now()}`,
                      itemType: "part",
                      sparePartId: "",
                      description: "",
                      quantity: 1,
                      unitPriceRupees: "",
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Line
              </Button>
            </div>

            {quotePreview ? (
              <div className="rounded-lg bg-[var(--surface-elevated)] p-3 text-xs">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatInrFromPaise(quotePreview.subtotalPaise)}</span>
                </div>
                <div className="flex justify-between">
                  <span>18% Service GST</span>
                  <span className="font-mono">{formatInrFromPaise(quotePreview.taxPaise)}</span>
                </div>
                <div className="mt-1 flex justify-between border-t border-[var(--border-subtle)] pt-1 font-semibold">
                  <span>Total Estimate</span>
                  <span className="font-mono">{formatInrFromPaise(quotePreview.totalPaise)}</span>
                </div>
              </div>
            ) : null}

            <Field label="Quote Notes (Optional)" htmlFor="q-notes">
              <Input
                id="q-notes"
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
                placeholder="Includes 90-day repair warranty"
              />
            </Field>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setQuoteTarget(null)}>
                Close
              </Button>
              <Button type="submit" variant="signal" disabled={isPending}>
                {isPending ? "Sending..." : "Send Quotation"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      {/* Quality Check Modal */}
      <Modal
        open={Boolean(qcTarget)}
        onClose={() => setQcTarget(null)}
        title={`Quality Inspection (${qcTarget?.repairCode ?? ""})`}
      >
        {qcTarget ? (
          <form onSubmit={submitQcReview} className="space-y-4">
            <Field label="Inspection Decision" htmlFor="qc-pass">
              <Select
                id="qc-pass"
                value={qcPassed ? "pass" : "rework"}
                onChange={(e) => setQcPassed(e.target.value === "pass")}
              >
                <option value="pass">Pass Quality Check → Mark Ready for Pickup</option>
                <option value="rework">Fail Inspection → Return to Technician Bench</option>
              </Select>
            </Field>
            <Field label="Inspection Notes" htmlFor="qc-notes" required>
              <Textarea
                id="qc-notes"
                rows={3}
                value={qcNotes}
                onChange={(e) => setQcNotes(e.target.value)}
                placeholder="Verified touch response, TrueTone, cameras, speakers, & charging..."
                required
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setQcTarget(null)}>
                Close
              </Button>
              <Button type="submit" variant={qcPassed ? "signal" : "danger"} disabled={isPending}>
                {isPending ? "Recording..." : "Submit QC Result"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      {/* Handover & Settlement Modal */}
      <Modal
        open={Boolean(handoverTarget)}
        onClose={() => setHandoverTarget(null)}
        title={`Handover & Payment (${handoverTarget?.repairCode ?? ""})`}
        description="Captures final service settlement, completes ticket delivery, and generates the 90-day service warranty."
      >
        {handoverTarget ? (
          <form action={handoverFormAction} className="space-y-4">
            <input type="hidden" name="ticketId" value={handoverTarget.id} />
            {handoverState.error ? <Alert variant="danger">{handoverState.error}</Alert> : null}
            {handoverState.success ? <Alert variant="success">{handoverState.success}</Alert> : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Payment Method" htmlFor="ho-method" required>
                <Select id="ho-method" name="paymentMethod" defaultValue="upi">
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </Select>
              </Field>
              <Field label="Settled Amount (₹)" htmlFor="ho-amt" required>
                <Input
                  id="ho-amt"
                  name="amountRupees"
                  defaultValue={
                    handoverTarget.approvedQuotationTotalPaise
                      ? String(handoverTarget.approvedQuotationTotalPaise / 100)
                      : "0"
                  }
                  required
                />
              </Field>
            </div>

            <Field label="UTR / Payment Reference (Optional)" htmlFor="ho-ref">
              <Input id="ho-ref" name="providerRef" placeholder="e.g. UTR9182012" />
            </Field>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setHandoverTarget(null)}>
                Close
              </Button>
              <Button type="submit" variant="signal" disabled={handoverPending}>
                <PackageCheck className="h-4 w-4" aria-hidden="true" />
                {handoverPending ? "Completing..." : "Complete Handover & Warranty"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      {/* Cancel Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Ticket (${cancelTarget?.repairCode ?? ""})`}
      >
        {cancelTarget ? (
          <form onSubmit={submitCancel} className="space-y-4">
            <Field label="Reason" htmlFor="can-reason" required>
              <Textarea
                id="can-reason"
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                required
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCancelTarget(null)}>
                Close
              </Button>
              <Button type="submit" variant="danger" disabled={isPending}>
                Confirm Cancellation
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
