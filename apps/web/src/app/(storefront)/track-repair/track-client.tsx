"use client";

import * as React from "react";
import { CheckCircle2, Search, ShieldCheck, Wrench, XCircle } from "lucide-react";
import { ALL_REPAIR_STATUSES, formatInrFromPaise } from "@platform/business-logic";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  cn,
} from "@platform/ui";
import {
  decideRepairQuotationAction,
  trackRepairLookupAction,
} from "@/features/repairs/actions";
import type { TrackedRepairTicketDTO } from "@/features/repairs/types";

export function TrackRepairClient({ initialCode = "" }: { initialCode?: string }) {
  const [repairCode, setRepairCode] = React.useState(initialCode);
  const [phone, setPhone] = React.useState("");
  const [ticket, setTicket] = React.useState<TrackedRepairTicketDTO | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [decisionNote, setDecisionNote] = React.useState("");
  const [decisionFeedback, setDecisionFeedback] = React.useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = React.useTransition();

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDecisionFeedback({});
    startTransition(async () => {
      const res = await trackRepairLookupAction({ repairCode, phone });
      if (res.error || !res.ticket) {
        setTicket(null);
        setError(res.error ?? "Repair ticket not found.");
        return;
      }
      setTicket(res.ticket);
    });
  }

  function handleDecision(quotationId: string, decision: "approved" | "rejected") {
    if (!ticket) return;
    setDecisionFeedback({});
    startTransition(async () => {
      const res = await decideRepairQuotationAction({
        repairCode: ticket.repairCode,
        phone,
        quotationId,
        decision,
        note: decisionNote || undefined,
      });
      setDecisionFeedback(res);
      if (res.success) {
        const refreshed = await trackRepairLookupAction({ repairCode: ticket.repairCode, phone });
        if (refreshed.ticket) setTicket(refreshed.ticket);
      }
    });
  }

  const orderedMilestoneSteps: readonly string[] = ALL_REPAIR_STATUSES.filter((s) => s !== "cancelled");
  const currentIdx = ticket ? orderedMilestoneSteps.indexOf(ticket.status) : -1;

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Verify Repair Ticket</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLookup} className="grid gap-4 sm:grid-cols-12">
            <Field label="Repair ID" htmlFor="tr-code" required className="sm:col-span-5">
              <Input
                id="tr-code"
                value={repairCode}
                onChange={(e) => setRepairCode(e.target.value.toUpperCase())}
                placeholder="e.g. REP-261219-A1B2C"
                required
              />
            </Field>
            <Field
              label="Registered 10-Digit Mobile"
              htmlFor="tr-phone"
              required
              className="sm:col-span-5"
            >
              <Input
                id="tr-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9820012345"
                required
              />
            </Field>
            <div className="flex items-end sm:col-span-2">
              <Button type="submit" variant="signal" className="w-full" disabled={isPending}>
                <Search className="h-4 w-4" aria-hidden="true" />
                {isPending ? "Checking..." : "Track"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error ? <Alert variant="danger">{error}</Alert> : null}
      {decisionFeedback.error ? <Alert variant="danger">{decisionFeedback.error}</Alert> : null}
      {decisionFeedback.success ? (
        <Alert variant="success">{decisionFeedback.success}</Alert>
      ) : null}

      {ticket ? (
        <div className="space-y-6">
          <Card className="border-[var(--accent-champagne)]/50">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    {ticket.branch.name} ({ticket.branch.city})
                  </p>
                  <CardTitle className="mt-1 font-mono text-2xl">{ticket.repairCode}</CardTitle>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {ticket.deviceBrand} {ticket.deviceModel}
                    {ticket.imeiLast4 ? ` · IMEI ••${ticket.imeiLast4}` : ""} ·{" "}
                    {ticket.issueCategory}
                  </p>
                </div>
                <Badge
                  variant={
                    ticket.status === "delivered"
                      ? "success"
                      : ticket.status === "cancelled"
                        ? "danger"
                        : "champagne"
                  }
                  className="capitalize"
                >
                  {ticket.status.replace(/_/g, " ")}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              {ticket.status === "cancelled" ? (
                <Alert variant="danger">This repair ticket has been cancelled.</Alert>
              ) : (
                <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {orderedMilestoneSteps.map((step, idx) => {
                    const completed = idx <= currentIdx;
                    return (
                      <div
                        key={step}
                        className={cn(
                          "rounded-lg border px-3 py-2 text-xs",
                          completed
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                            : "border-[var(--border-subtle)] text-[var(--text-muted)]"
                        )}
                      >
                        <p className="font-mono text-[10px] opacity-70">STEP {idx + 1}</p>
                        <p className="font-medium capitalize">{step.replace(/_/g, " ")}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {ticket.warranty ? (
                <Alert variant="success" className="space-y-1">
                  <div className="flex items-center gap-2 font-semibold">
                    <ShieldCheck className="h-4 w-4" />
                    <span>
                      Service Warranty Active —{" "}
                      <span className="font-mono">{ticket.warranty.warrantyNumber}</span>
                    </span>
                  </div>
                  <p className="text-xs">
                    {ticket.warranty.termsSummary} Valid through{" "}
                    {new Date(ticket.warranty.endsAt).toLocaleDateString("en-IN")}.
                  </p>
                </Alert>
              ) : null}
            </CardContent>
          </Card>

          {/* Diagnostics & Quotations */}
          {ticket.diagnostics.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Wrench className="h-4 w-4 text-[var(--accent-champagne)]" />
                  Technician Diagnosis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {ticket.diagnostics.map((d, idx) => (
                  <div key={idx} className="rounded-lg border border-[var(--border-subtle)] p-3">
                    <p className="font-medium text-[var(--text-primary)]">{d.findings}</p>
                    {d.recommendedAction ? (
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Recommended: {d.recommendedAction}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-[var(--text-muted)]">
                      <span>Est. Bench Time: {d.estimatedHours}h</span>
                      <span>· Power On: {d.isPowerOn ? "Yes" : "No"}</span>
                      <span>· Liquid Indicator: {d.isLiquidDamaged ? "Triggered" : "Clear"}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {ticket.quotations.map((q) => (
            <Card
              key={q.id}
              className={q.status === "sent" ? "border-[var(--accent-orange)]" : undefined}
            >
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="font-mono text-base">{q.quoteNumber}</CardTitle>
                  <p className="text-xs text-[var(--text-muted)]">
                    Issued {new Date(q.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
                <Badge
                  variant={
                    q.status === "approved"
                      ? "success"
                      : q.status === "sent"
                        ? "signal"
                        : "outline"
                  }
                  className="capitalize"
                >
                  {q.status}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="divide-y divide-[var(--border-subtle)] text-sm">
                  {q.items.map((item) => (
                    <div key={item.id} className="flex justify-between gap-4 py-2">
                      <div>
                        <p className="font-medium">{item.description}</p>
                        <p className="text-xs text-[var(--text-muted)] capitalize">
                          {item.itemType} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums">
                        {formatInrFromPaise(item.lineTotalPaise)}
                      </span>
                    </div>
                  ))}
                </div>

                <dl className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[var(--text-secondary)]">Subtotal</dt>
                    <dd className="font-mono">{formatInrFromPaise(q.subtotalPaise)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[var(--text-secondary)]">GST ({q.gstRateBps / 100}%)</dt>
                    <dd className="font-mono">{formatInrFromPaise(q.taxPaise)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 font-semibold">
                    <dt>Total Estimate</dt>
                    <dd className="font-mono">{formatInrFromPaise(q.totalPaise)}</dd>
                  </div>
                </dl>

                {q.status === "sent" ? (
                  <div className="space-y-3 rounded-xl bg-[var(--surface-ivory)] p-4">
                    <Field label="Optional Note for Technician" htmlFor={`note-${q.id}`}>
                      <Input
                        id={`note-${q.id}`}
                        value={decisionNote}
                        onChange={(e) => setDecisionNote(e.target.value)}
                        placeholder="Optional instructions"
                      />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="signal"
                        disabled={isPending}
                        onClick={() => handleDecision(q.id, "approved")}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve Quote &amp; Start Repair
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => handleDecision(q.id, "rejected")}
                      >
                        <XCircle className="h-4 w-4 text-red-500" />
                        Decline Quote
                      </Button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}

          {/* Complete Status Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Immutable Status History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {ticket.history.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-2 last:border-b-0"
                >
                  <div>
                    <Badge variant="outline" className="capitalize">
                      {h.toStatus.replace(/_/g, " ")}
                    </Badge>
                    {h.note ? (
                      <p className="mt-1 text-[var(--text-secondary)]">{h.note}</p>
                    ) : null}
                  </div>
                  <span className="font-mono text-[var(--text-muted)]">
                    {new Date(h.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
