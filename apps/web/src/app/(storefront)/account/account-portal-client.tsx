"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Wrench,
  XCircle,
} from "lucide-react";
import { formatInrFromPaise } from "@platform/business-logic";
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
  Modal,
  Textarea,
  cn,
} from "@platform/ui";
import {
  decideCustomerExchangeOfferAction,
  markNotificationsReadAction,
  submitWarrantyClaimAction,
} from "@/features/customer-portal/actions";
import type {
  CustomerNotificationDTO,
  CustomerPortalData,
  CustomerPortalWarrantyDTO,
} from "@/features/customer-portal/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AccountTab = "notifications" | "orders" | "repairs" | "exchange" | "warranties";

export function AccountPortalClient({
  userId,
  initialData,
}: {
  userId: string;
  initialData: CustomerPortalData;
}) {
  const [tab, setTab] = useState<AccountTab>("notifications");
  const [notifications, setNotifications] = useState<CustomerNotificationDTO[]>(
    initialData.notifications
  );
  const [feedback, setFeedback] = useState<{ error?: string; success?: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Warranty claim modal
  const [claimWarranty, setClaimWarranty] = useState<CustomerPortalWarrantyDTO | null>(null);
  const [issueDescription, setIssueDescription] = useState("");

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`account-notifications-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `profile_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as {
            id?: string;
            event_type?: string;
            channel?: string;
            title?: string;
            body?: string;
            is_read?: boolean;
            created_at?: string;
          };
          if (!row.id || !row.title) return;
          setNotifications((prev) => {
            if (prev.some((n) => n.id === row.id)) return prev;
            return [
              {
                id: row.id!,
                eventType: row.event_type ?? "update",
                channel: row.channel ?? "in_app",
                title: row.title!,
                body: row.body ?? "",
                isRead: Boolean(row.is_read),
                createdAt: row.created_at ?? new Date().toISOString(),
              },
              ...prev,
            ];
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  function handleMarkRead(ids?: string[]) {
    setFeedback(null);
    startTransition(async () => {
      const res = await markNotificationsReadAction(ids);
      if (res.error) {
        setFeedback({ error: res.error });
        return;
      }
      setNotifications((prev) =>
        prev.map((n) => (!ids || ids.includes(n.id) ? { ...n, isRead: true } : n))
      );
    });
  }

  function handleOfferDecision(valuationId: string, decision: "accepted" | "declined") {
    setFeedback(null);
    startTransition(async () => {
      const res = await decideCustomerExchangeOfferAction({ valuationId, decision });
      setFeedback(res);
    });
  }

  function handleClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!claimWarranty) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await submitWarrantyClaimAction({
        warrantyId: claimWarranty.id,
        branchId: claimWarranty.branchId,
        issueDescription,
      });
      setFeedback(res);
      if (!res.error) {
        setClaimWarranty(null);
        setIssueDescription("");
      }
    });
  }

  const tabs: Array<{ key: AccountTab; label: string; count?: number }> = [
    { key: "notifications", label: "Notifications", count: unreadCount },
    { key: "orders", label: "Orders", count: initialData.orders.length },
    { key: "repairs", label: "Repairs", count: initialData.repairs.length },
    { key: "exchange", label: "Exchange & Buyback", count: initialData.exchanges.length },
    { key: "warranties", label: "Warranties & Claims", count: initialData.warranties.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1.5">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors",
              tab === t.key
                ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
            )}
          >
            <span>{t.label}</span>
            {t.count != null && t.count > 0 ? (
              <span className="rounded-full bg-[var(--accent-signal)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                {t.count}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {feedback?.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback?.success ? <Alert variant="success">{feedback.success}</Alert> : null}

      {tab === "notifications" ? (
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[var(--accent-champagne)]" />
                Live Notification Center
              </CardTitle>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Real-time order confirmations, repair quotes, buyback valuations, and warranty claim updates.
              </p>
            </div>
            {unreadCount > 0 ? (
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => handleMarkRead()}
              >
                Mark All Read ({unreadCount})
              </Button>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-3">
            {notifications.length === 0 ? (
              <EmptyState
                icon={<Bell className="h-6 w-6" />}
                title="You are all caught up"
                description="Order, repair, exchange, and warranty alerts stream here automatically."
              />
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4",
                    n.isRead
                      ? "border-[var(--border-subtle)] bg-[var(--surface-card)]"
                      : "border-[var(--accent-champagne)]/40 bg-[var(--surface-elevated)]"
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {!n.isRead ? <Badge variant="signal">New</Badge> : null}
                      <p className="text-sm font-semibold">{n.title}</p>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">{n.body}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {new Date(n.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>
                  {!n.isRead ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isPending}
                      onClick={() => handleMarkRead([n.id])}
                    >
                      Mark Read
                    </Button>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      {tab === "orders" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-[var(--accent-champagne)]" />
              My Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {initialData.orders.length === 0 ? (
              <EmptyState
                icon={<ShoppingBag className="h-6 w-6" />}
                title="No orders linked yet"
                description="Browse smartphones and accessories in the store to place an online or pickup order."
                action={
                  <Link
                    href="/store"
                    className="inline-flex h-10 items-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-fg)]"
                  >
                    Explore Store
                  </Link>
                }
              />
            ) : (
              initialData.orders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold">
                        {order.orderNumber}
                      </span>
                      <Badge variant="outline" className="capitalize">
                        {order.fulfillmentType}
                      </Badge>
                      <Badge
                        variant={
                          order.status === "delivered"
                            ? "success"
                            : order.status === "cancelled"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {order.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {order.branchName} ({order.branchCity}) · {order.itemsCount} item(s) · Payment{" "}
                      {order.paymentStatus} ({order.paymentMethod.toUpperCase()})
                    </p>
                    {order.trackingAwb ? (
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        AWB: {order.courierName ? `${order.courierName} · ` : ""}
                        {order.trackingAwb}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-base font-bold">
                      {formatInrFromPaise(order.totalPaise)}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {new Date(order.placedAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      {tab === "repairs" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[var(--accent-champagne)]" />
              My Repair Tickets
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {initialData.repairs.length === 0 ? (
              <EmptyState
                icon={<Wrench className="h-6 w-6" />}
                title="No repair bookings yet"
                description="Need display, battery, or board service? Book a slot online in 60 seconds."
                action={
                  <Link
                    href="/repair"
                    className="inline-flex h-10 items-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-fg)]"
                  >
                    Book Repair
                  </Link>
                }
              />
            ) : (
              initialData.repairs.map((repair) => (
                <div
                  key={repair.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold">{repair.repairCode}</span>
                      <Badge
                        variant={
                          repair.status === "delivered" || repair.status === "ready_for_pickup"
                            ? "success"
                            : repair.status === "waiting_for_approval"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {repair.status.replace(/_/g, " ")}
                      </Badge>
                      {repair.pendingQuotationTotalPaise != null ? (
                        <Badge variant="signal">
                          Quote {formatInrFromPaise(repair.pendingQuotationTotalPaise)} Awaiting Approval
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-sm font-medium">
                      {repair.deviceBrand} {repair.deviceModel} — {repair.issueCategory}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {repair.branchName} · Booked {new Date(repair.bookedAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <Link
                    href={`/track-repair?code=${encodeURIComponent(repair.repairCode)}`}
                    className="inline-flex h-9 items-center rounded-lg border border-[var(--border-default)] px-3 text-xs font-medium hover:bg-[var(--surface-card)]"
                  >
                    Open Live Tracker
                  </Link>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      {tab === "exchange" ? (
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-[var(--accent-champagne)]" />
              Exchange &amp; Buyback Requests
            </CardTitle>
            <Link
              href="/exchange"
              className="inline-flex h-9 items-center rounded-lg bg-[var(--accent-signal)] px-3 text-xs font-medium text-[var(--accent-signal-fg)]"
            >
              Submit Device for Buyback
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {initialData.exchanges.length === 0 ? (
              <EmptyState
                icon={<RefreshCw className="h-6 w-6" />}
                title="No buyback requests"
                description="Trade in a smartphone for verified branch inspection and an instant buyback offer."
              />
            ) : (
              initialData.exchanges.map((ex) => {
                const latestVal = ex.valuations[0];
                return (
                  <div
                    key={ex.id}
                    className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold">{ex.exchangeCode}</span>
                          <Badge
                            variant={
                              ex.status === "completed" || ex.status === "accepted"
                                ? "success"
                                : ex.status === "offer_sent"
                                  ? "warning"
                                  : "outline"
                            }
                          >
                            {ex.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm font-medium">
                          {ex.deviceBrand} {ex.deviceModel} ({ex.storageLabel})
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {ex.branchName} ({ex.branchCity})
                        </p>
                      </div>
                      <Link
                        href={`/exchange?code=${encodeURIComponent(ex.exchangeCode)}`}
                        className="text-xs font-medium underline"
                      >
                        Full Details
                      </Link>
                    </div>

                    {latestVal ? (
                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3 text-xs space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            Valuation: <strong>Grade {latestVal.inspectionGrade}</strong>
                            {latestVal.batteryVerified && latestVal.batteryPct != null
                              ? ` · Battery ${latestVal.batteryPct}%`
                              : ""}
                          </span>
                          <span className="font-mono text-sm font-bold">
                            {formatInrFromPaise(latestVal.offeredAmountPaise)}
                          </span>
                        </div>
                        {latestVal.status === "offered" ? (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Button
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleOfferDecision(latestVal.id, "accepted")}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Accept Offer
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPending}
                              onClick={() => handleOfferDecision(latestVal.id, "declined")}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Decline Offer
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      ) : null}

      {tab === "warranties" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--accent-champagne)]" />
              My Warranties &amp; Claims
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {initialData.warranties.length === 0 ? (
              <EmptyState
                icon={<ShieldCheck className="h-6 w-6" />}
                title="No warranties on record"
                description="Store device warranties and repair service warranties issued against your mobile number appear here automatically."
              />
            ) : (
              initialData.warranties.map((w) => {
                const isActive = w.isActive;
                return (
                  <div
                    key={w.id}
                    className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold">
                            {w.warrantyNumber}
                          </span>
                          <Badge variant={isActive ? "success" : "outline"}>
                            {isActive ? "Active Coverage" : w.status}
                          </Badge>
                          <Badge variant="outline">{w.coverageType}</Badge>
                        </div>
                        <p className="text-sm font-medium">
                          {w.deviceLabel}{" "}
                          {w.imeiLast4 ? (
                            <span className="font-mono text-xs text-[var(--text-muted)]">
                              (IMEI •••• {w.imeiLast4})
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {w.branchName} · Valid{" "}
                          {new Date(w.startsAt).toLocaleDateString("en-IN")} to{" "}
                          {new Date(w.endsAt).toLocaleDateString("en-IN")}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">{w.termsSummary}</p>
                      </div>

                      {isActive ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setClaimWarranty(w);
                            setIssueDescription("");
                          }}
                        >
                          File Warranty Claim
                        </Button>
                      ) : null}
                    </div>

                    {w.claims.length > 0 ? (
                      <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                        <p className="text-xs font-semibold text-[var(--text-secondary)]">
                          Filed Claims
                        </p>
                        {w.claims.map((clm) => (
                          <div
                            key={clm.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--surface-card)] px-3 py-2 text-xs"
                          >
                            <div>
                              <span className="font-mono font-semibold">{clm.claimCode}</span> —{" "}
                              {clm.issueDescription}
                              {clm.resolutionNotes ? (
                                <p className="mt-0.5 text-[var(--text-muted)]">
                                  Note: {clm.resolutionNotes}
                                </p>
                              ) : null}
                            </div>
                            <Badge variant={clm.status === "resolved" ? "success" : "warning"}>
                              {clm.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      ) : null}

      <Modal
        open={Boolean(claimWarranty)}
        onClose={() => setClaimWarranty(null)}
        title={`File Warranty Claim${claimWarranty ? ` · ${claimWarranty.warrantyNumber}` : ""}`}
        description="Describe the hardware or service issue covered under this active warranty."
      >
        <form onSubmit={handleClaimSubmit} className="space-y-4">
          <Field label="Defect / Issue Description" htmlFor="claim-desc" required>
            <Textarea
              id="claim-desc"
              rows={4}
              required
              minLength={10}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder="Explain the symptom noticed and when it started..."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setClaimWarranty(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="signal" disabled={isPending}>
              {isPending ? "Submitting..." : "Submit Warranty Claim"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
