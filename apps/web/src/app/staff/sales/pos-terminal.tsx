"use client";

import * as React from "react";
import { CheckCircle2, Plus, ReceiptText, Search, ShieldCheck, Trash2 } from "lucide-react";
import {
  computeCommerceLineBreakdown,
  formatInrFromPaise,
  rupeesToPaise,
  validateSplitPayments,
} from "@platform/business-logic";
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
  Select,
  Textarea,
} from "@platform/ui";
import { completePosSaleAction } from "@/features/commerce/actions";

export interface PosVariantOption {
  variantId: string;
  sku: string;
  productName: string;
  variantTitle: string;
  conditionType: string;
  isSerialized: boolean;
  sellingPricePaise: number;
  gstRateBps: number;
  isMarginScheme: boolean;
  warrantyMonths: number;
  availableQty: number;
}

export interface PosUnitOption {
  id: string;
  variantId: string;
  unitCode: string;
  imeiLast4: string | null;
  imei1: string | null;
  conditionGrade: string | null;
  sellingPricePaise: number | null;
  warrantyMonths: number | null;
}

export interface PosCustomerOption {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  gstin: string | null;
}

interface PosBasketLine {
  key: string;
  variant: PosVariantOption;
  unit?: PosUnitOption;
  quantity: number;
}

interface SplitPaymentRow {
  id: string;
  method: "cash" | "upi" | "card" | "bank_transfer" | "exchange_credit";
  amountRupees: string;
  providerRef: string;
}

export function PosTerminal({
  branchId,
  branchName,
  variants,
  units,
  customers,
}: {
  branchId: string;
  branchName: string;
  variants: PosVariantOption[];
  units: PosUnitOption[];
  customers: PosCustomerOption[];
}) {
  const [search, setSearch] = React.useState("");
  const [basket, setBasket] = React.useState<PosBasketLine[]>([]);
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [customerGstin, setCustomerGstin] = React.useState("");
  const [notes, setNotes] = React.useState("");

  const [payments, setPayments] = React.useState<SplitPaymentRow[]>([
    { id: "p1", method: "upi", amountRupees: "", providerRef: "" },
  ]);

  const [error, setError] = React.useState<string | null>(null);
  const [completedReceipt, setCompletedReceipt] = React.useState<{
    invoiceNumber: string;
    totalPaise: number;
    taxPaise: number;
    warrantyNumbers: string[];
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const filteredVariants = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return variants;
    return variants.filter((v) => {
      const matchingUnit = units.some(
        (u) =>
          u.variantId === v.variantId &&
          (u.unitCode.toLowerCase().includes(q) ||
            (u.imeiLast4 ?? "").includes(q) ||
            (u.imei1 ?? "").includes(q))
      );
      return (
        matchingUnit ||
        v.productName.toLowerCase().includes(q) ||
        v.variantTitle.toLowerCase().includes(q) ||
        v.sku.toLowerCase().includes(q)
      );
    });
  }, [variants, units, search]);

  const lineBreakdowns = React.useMemo(() => {
    return basket.map((line) => {
      const unitPricePaise = line.unit?.sellingPricePaise ?? line.variant.sellingPricePaise;
      const breakdown = computeCommerceLineBreakdown({
        unitPricePaise,
        quantity: line.quantity,
        gstRateBps: line.variant.gstRateBps,
        isMarginScheme: line.variant.isMarginScheme,
      });
      return { line, unitPricePaise, breakdown };
    });
  }, [basket]);

  const totalPaise = lineBreakdowns.reduce((sum, x) => sum + x.breakdown.lineTotalPaise, 0);
  const taxPaise = lineBreakdowns.reduce((sum, x) => sum + x.breakdown.gstPaise, 0);

  const parsedPayments = React.useMemo(() => {
    return payments.map((p) => {
      let paise = 0;
      try {
        paise = p.amountRupees.trim() ? rupeesToPaise(p.amountRupees) : 0;
      } catch {
        paise = -1;
      }
      return { method: p.method, amountPaise: paise };
    });
  }, [payments]);

  const splitValidation = React.useMemo(() => {
    if (totalPaise <= 0 || parsedPayments.some((p) => p.amountPaise <= 0)) {
      return { valid: false, paidPaise: 0, differencePaise: totalPaise };
    }
    return validateSplitPayments(totalPaise, parsedPayments);
  }, [totalPaise, parsedPayments]);

  function addVariantToBasket(variant: PosVariantOption, unit?: PosUnitOption) {
    setError(null);
    setCompletedReceipt(null);
    const key = `${variant.variantId}:${unit?.id ?? "std"}`;

    setBasket((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        if (unit) return prev;
        if (existing.quantity >= variant.availableQty) return prev;
        return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [...prev, { key, variant, unit, quantity: 1 }];
    });
  }

  function removeLine(key: string) {
    setBasket((prev) => prev.filter((l) => l.key !== key));
  }

  function updateQty(key: string, nextQty: number) {
    setBasket((prev) =>
      prev.map((l) => {
        if (l.key !== key || l.unit) return l;
        const clamped = Math.max(1, Math.min(l.variant.availableQty, nextQty));
        return { ...l, quantity: clamped };
      })
    );
  }

  function handleCustomerPick(customerId: string) {
    const match = customers.find((c) => c.id === customerId);
    if (!match) return;
    setCustomerName(match.fullName);
    setCustomerPhone(match.phone);
    setCustomerEmail(match.email ?? "");
    setCustomerGstin(match.gstin ?? "");
  }

  function matchRemainingOnRow(rowId: string) {
    const otherSumPaise = payments.reduce((sum, p) => {
      if (p.id === rowId || !p.amountRupees.trim()) return sum;
      try {
        return sum + rupeesToPaise(p.amountRupees);
      } catch {
        return sum;
      }
    }, 0);
    const remaining = Math.max(0, totalPaise - otherSumPaise);
    const rupeesText =
      remaining % 100 === 0 ? String(remaining / 100) : (remaining / 100).toFixed(2);
    setPayments((prev) =>
      prev.map((p) => (p.id === rowId ? { ...p, amountRupees: rupeesText } : p))
    );
  }

  function addPaymentRow() {
    setPayments((prev) => [
      ...prev,
      { id: `p${Date.now()}`, method: "cash", amountRupees: "", providerRef: "" },
    ]);
  }

  function removePaymentRow(id: string) {
    setPayments((prev) => (prev.length > 1 ? prev.filter((p) => p.id !== id) : prev));
  }

  function handleCompleteSale(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCompletedReceipt(null);

    if (basket.length === 0) {
      setError("Add at least one item to the POS bill.");
      return;
    }
    if (!splitValidation.valid) {
      setError("Payment splits must exactly equal the invoice total.");
      return;
    }

    startTransition(async () => {
      const res = await completePosSaleAction({
        branchId,
        customerName,
        customerPhone,
        customerEmail,
        customerGstin,
        notes,
        items: basket.map((l) => ({
          variantId: l.variant.variantId,
          deviceUnitId: l.unit?.id || "",
          quantity: l.quantity,
        })),
        payments: payments.map((p) => ({
          method: p.method,
          amountRupees: p.amountRupees,
          providerRef: p.providerRef || undefined,
        })),
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      if (res.invoiceNumber) {
        setCompletedReceipt({
          invoiceNumber: res.invoiceNumber,
          totalPaise: res.totalPaise ?? totalPaise,
          taxPaise: res.taxPaise ?? taxPaise,
          warrantyNumbers: res.warrantyNumbers ?? [],
        });
        setBasket([]);
        setNotes("");
        setPayments([{ id: "p1", method: "upi", amountRupees: "", providerRef: "" }]);
      }
    });
  }

  const usedUnitIdsInBasket = new Set(basket.map((l) => l.unit?.id).filter(Boolean));

  return (
    <div className="space-y-6">
      {completedReceipt ? (
        <Alert variant="success" className="space-y-2">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              Sale Completed — Invoice{" "}
              <span className="font-mono">{completedReceipt.invoiceNumber}</span> (
              {formatInrFromPaise(completedReceipt.totalPaise)})
            </span>
          </div>
          {completedReceipt.warrantyNumbers.length > 0 ? (
            <p className="text-xs">
              Warranties issued:{" "}
              <span className="font-mono font-medium">
                {completedReceipt.warrantyNumbers.join(", ")}
              </span>
            </p>
          ) : null}
        </Alert>
      ) : null}

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Branch Stock Picker */}
        <div className="space-y-4 lg:col-span-6">
          <Card>
            <CardHeader>
              <CardTitle>Branch Inventory ({branchName})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[var(--text-muted)]" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search SKU, phone model, unit code, or IMEI last 4..."
                  className="pl-9"
                />
              </div>

              <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
                {filteredVariants.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                    No matching in-stock items at {branchName}.
                  </p>
                ) : (
                  filteredVariants.map((v) => {
                    const variantUnits = units.filter((u) => u.variantId === v.variantId);
                    const nonUnitQtyRemaining = Math.max(0, v.availableQty - variantUnits.length);

                    return (
                      <div
                        key={v.variantId}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {v.productName}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {v.variantTitle} · <span className="font-mono">{v.sku}</span>
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              <Badge variant="outline" className="capitalize">
                                {v.conditionType.replace(/_/g, " ")}
                              </Badge>
                              <Badge variant="success" className="font-mono">
                                {v.availableQty} avail
                              </Badge>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-mono text-sm font-semibold tabular-nums">
                              {formatInrFromPaise(v.sellingPricePaise)}
                            </p>
                            {(!v.isSerialized || nonUnitQtyRemaining > 0) ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="mt-2"
                                onClick={() => addVariantToBasket(v)}
                              >
                                <Plus className="h-3.5 w-3.5" />
                                Add SKU
                              </Button>
                            ) : null}
                          </div>
                        </div>

                        {variantUnits.length > 0 ? (
                          <div className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
                            <p className="text-[11px] font-medium text-[var(--text-muted)] uppercase">
                              Serialized Physical Units ({variantUnits.length})
                            </p>
                            {variantUnits.map((unit) => {
                              const alreadyPicked = usedUnitIdsInBasket.has(unit.id);
                              return (
                                <div
                                  key={unit.id}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--surface-card)] px-2.5 py-1.5 text-xs"
                                >
                                  <div className="space-y-0.5">
                                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                                      {unit.unitCode}
                                    </span>
                                    {unit.imei1 ? (
                                      <span className="ml-2 font-mono text-[var(--text-muted)]">
                                        IMEI: {unit.imei1}
                                      </span>
                                    ) : unit.imeiLast4 ? (
                                      <span className="ml-2 font-mono text-[var(--text-muted)]">
                                        ••{unit.imeiLast4}
                                      </span>
                                    ) : null}
                                    {unit.conditionGrade ? (
                                      <Badge variant="champagne" className="ml-2">
                                        Grade {unit.conditionGrade}
                                      </Badge>
                                    ) : null}
                                  </div>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={alreadyPicked ? "outline" : "signal"}
                                    disabled={alreadyPicked}
                                    onClick={() => addVariantToBasket(v, unit)}
                                  >
                                    {alreadyPicked ? "In Bill" : "Select Unit"}
                                  </Button>
                                </div>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Customer + Bill + Split Payments */}
        <form onSubmit={handleCompleteSale} className="space-y-4 lg:col-span-6">
          <Card>
            <CardHeader>
              <CardTitle>1. Customer Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {customers.length > 0 ? (
                <Field label="Quick Pick Returning Customer" htmlFor="pos-cust-pick">
                  <Select
                    id="pos-cust-pick"
                    defaultValue=""
                    onChange={(e) => handleCustomerPick(e.target.value)}
                  >
                    <option value="">-- Enter walk-in or choose customer --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} ({c.phone})
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Customer Name" htmlFor="pos-name" required>
                  <Input
                    id="pos-name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    required
                  />
                </Field>
                <Field label="Mobile Number" htmlFor="pos-phone" required>
                  <Input
                    id="pos-phone"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="9820012345"
                    required
                  />
                </Field>
                <Field label="Email (Optional)" htmlFor="pos-email">
                  <Input
                    id="pos-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                  />
                </Field>
                <Field label="Customer GSTIN (Optional B2B)" htmlFor="pos-gstin">
                  <Input
                    id="pos-gstin"
                    value={customerGstin}
                    onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                    maxLength={15}
                  />
                </Field>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. Active Bill ({basket.length} lines)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {lineBreakdowns.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                  Select products or serialized device units from the left to start billing.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)] text-xs">
                  {lineBreakdowns.map(({ line, breakdown }) => (
                    <div key={line.key} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-[var(--text-primary)]">
                          {line.variant.productName} · {line.variant.variantTitle}
                        </p>
                        <p className="text-[var(--text-muted)]">
                          <span className="font-mono">{line.variant.sku}</span>
                          {line.unit ? ` · ${line.unit.unitCode}` : ""}
                          {line.variant.warrantyMonths > 0 ? (
                            <span className="ml-2 inline-flex items-center gap-0.5 text-emerald-700">
                              <ShieldCheck className="h-3 w-3" /> {line.unit?.warrantyMonths ?? line.variant.warrantyMonths}m
                            </span>
                          ) : null}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min={1}
                          max={line.unit ? 1 : line.variant.availableQty}
                          disabled={Boolean(line.unit)}
                          value={line.quantity}
                          onChange={(e) => updateQty(line.key, Number(e.target.value))}
                          className="h-8 w-16 text-center font-mono"
                          aria-label="Line quantity"
                        />
                        <span className="w-24 text-right font-mono font-semibold tabular-nums">
                          {formatInrFromPaise(breakdown.lineTotalPaise)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeLine(line.key)}
                          aria-label="Remove line"
                          className="p-1 text-[var(--text-muted)] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-sm">
                <span className="text-[var(--text-secondary)]">
                  GST Included: <span className="font-mono">{formatInrFromPaise(taxPaise)}</span>
                </span>
                <span className="font-mono text-lg font-semibold tabular-nums">
                  Total: {formatInrFromPaise(totalPaise)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>3. Split Payments</CardTitle>
              <Button type="button" size="sm" variant="outline" onClick={addPaymentRow}>
                <Plus className="h-3.5 w-3.5" />
                Add Split
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {payments.map((row) => (
                <div key={row.id} className="grid gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <Select
                      value={row.method}
                      onChange={(e) =>
                        setPayments((prev) =>
                          prev.map((p) =>
                            p.id === row.id
                              ? { ...p, method: e.target.value as SplitPaymentRow["method"] }
                              : p
                          )
                        )
                      }
                      aria-label="Payment method"
                    >
                      <option value="upi">UPI</option>
                      <option value="card">Card</option>
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="exchange_credit">Exchange Credit</option>
                    </Select>
                  </div>
                  <div className="flex gap-1 sm:col-span-4">
                    <Input
                      value={row.amountRupees}
                      onChange={(e) =>
                        setPayments((prev) =>
                          prev.map((p) =>
                            p.id === row.id ? { ...p, amountRupees: e.target.value } : p
                          )
                        )
                      }
                      placeholder="Amount ₹"
                      required
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      title="Fill remaining balance"
                      onClick={() => matchRemainingOnRow(row.id)}
                      disabled={totalPaise <= 0}
                    >
                      Exact
                    </Button>
                  </div>
                  <div className="flex gap-1 sm:col-span-4">
                    <Input
                      value={row.providerRef}
                      onChange={(e) =>
                        setPayments((prev) =>
                          prev.map((p) =>
                            p.id === row.id ? { ...p, providerRef: e.target.value } : p
                          )
                        )
                      }
                      placeholder="UTR / Auth Ref"
                    />
                    {payments.length > 1 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removePaymentRow(row.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between rounded-lg bg-[var(--surface-elevated)] px-3 py-2 text-xs">
                <span>Split Balance Check</span>
                {totalPaise === 0 ? (
                  <span className="text-[var(--text-muted)]">Add items first</span>
                ) : splitValidation.valid ? (
                  <Badge variant="success">Exact Match ✓</Badge>
                ) : (
                  <Badge variant="warning" className="font-mono">
                    Diff: {formatInrFromPaise(splitValidation.differencePaise)}
                  </Badge>
                )}
              </div>

              <Field label="Invoice Notes (Optional)" htmlFor="pos-notes">
                <Textarea
                  id="pos-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional accessories note or handover confirmation"
                />
              </Field>

              <Button
                type="submit"
                variant="signal"
                size="lg"
                className="w-full"
                disabled={isPending || basket.length === 0 || !splitValidation.valid}
              >
                <ReceiptText className="h-4 w-4" aria-hidden="true" />
                {isPending ? "Generating Invoice & Warranties..." : "Complete POS Sale"}
              </Button>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}
