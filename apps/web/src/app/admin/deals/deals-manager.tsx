"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { Ban, Eye, Pause, Play, Plus, Trash2, Zap } from "lucide-react";
import { calculateDiscountPercent, formatInrFromPaise, rupeesToPaise } from "@platform/business-logic";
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
  StatCard,
  Textarea,
} from "@platform/ui";
import { DealCountdown } from "@/components/deals/deal-countdown";
import {
  cancelDailyDealAction,
  toggleDailyDealPauseAction,
  upsertDailyDealAction,
} from "@/features/deals/actions";
import type {
  AdminDealBranchOption,
  AdminDealCampaignDTO,
  AdminDealVariantOption,
} from "@/features/deals/types";

interface DraftDealItem {
  variantId: string;
  dealPriceRupees: string;
  allocatedQty: string;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function DealsManager({
  campaigns,
  variants,
  branches,
  canManage,
}: {
  campaigns: AdminDealCampaignDTO[];
  variants: AdminDealVariantOption[];
  branches: AdminDealBranchOption[];
  canManage: boolean;
}) {
  const [feedback, setFeedback] = useState<{ error?: string; success?: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Form modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [badgeText, setBadgeText] = useState("Today's Deal");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isDraft, setIsDraft] = useState(false);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [maxPerCustomer, setMaxPerCustomer] = useState("1");
  const [branchIds, setBranchIds] = useState<string[]>(branches.map((b) => b.id));
  const [items, setItems] = useState<DraftDealItem[]>([]);
  const [bannerFile, setBannerFile] = useState<File | null>(null);

  // Preview modal
  const [previewCampaign, setPreviewCampaign] = useState<AdminDealCampaignDTO | null>(null);

  const variantMap = new Map(variants.map((v) => [v.id, v]));

  const activeCount = campaigns.filter((c) => c.status === "active").length;
  const scheduledCount = campaigns.filter((c) => c.status === "scheduled" || c.status === "draft").length;
  const totalImpressions = campaigns.reduce((s, c) => s + c.impressions, 0);
  const totalClicks = campaigns.reduce((s, c) => s + c.clicks, 0);
  const totalConversions = campaigns.reduce((s, c) => s + c.conversions, 0);

  function openNewModal() {
    setFeedback(null);
    const now = new Date();
    const end = new Date(now.getTime() + 24 * 3600 * 1000);
    setEditingId("");
    setTitle("");
    setSlug("");
    setSubtitle("");
    setBadgeText("Flash Deal");
    setIsFeatured(true);
    setIsDraft(false);
    setStartsAt(toDatetimeLocalValue(now.toISOString()));
    setEndsAt(toDatetimeLocalValue(end.toISOString()));
    setMaxPerCustomer("1");
    setBranchIds(branches.map((b) => b.id));
    const firstVar = variants[0];
    setItems(
      firstVar
        ? [
            {
              variantId: firstVar.id,
              dealPriceRupees: String(Math.max(100, Math.round((firstVar.sellingPricePaise * 0.9) / 100))),
              allocatedQty: "5",
            },
          ]
        : []
    );
    setBannerFile(null);
    setModalOpen(true);
  }

  function openEditModal(c: AdminDealCampaignDTO) {
    setFeedback(null);
    setEditingId(c.id);
    setTitle(c.title);
    setSlug(c.slug);
    setSubtitle(c.subtitle ?? "");
    setBadgeText(c.badgeText);
    setIsFeatured(c.isFeatured);
    setIsDraft(c.status === "draft");
    setStartsAt(toDatetimeLocalValue(c.startsAt));
    setEndsAt(toDatetimeLocalValue(c.endsAt));
    setMaxPerCustomer(String(c.maxPerCustomer));
    setBranchIds(c.branchIds);
    setItems(
      c.items.map((it) => ({
        variantId: it.variantId,
        dealPriceRupees: String(Math.round(it.dealPricePaise / 100)),
        allocatedQty: String(it.allocatedQty),
      }))
    );
    setBannerFile(null);
    setModalOpen(true);
  }

  function toggleBranch(id: string) {
    setBranchIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleSaveCampaign(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    const payload = {
      dealId: editingId || undefined,
      title,
      slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      subtitle,
      badgeText,
      isFeatured,
      isDraft,
      startsAt,
      endsAt,
      maxPerCustomer: Number(maxPerCustomer),
      branchIds,
      items: items.map((it) => ({
        variantId: it.variantId,
        dealPriceRupees: it.dealPriceRupees,
        allocatedQty: Number(it.allocatedQty),
      })),
    };

    const formData = new FormData();
    formData.append("payload", JSON.stringify(payload));
    if (bannerFile) {
      formData.append("banner", bannerFile);
    }

    startTransition(async () => {
      const res = await upsertDailyDealAction(formData);
      setFeedback(res);
      if (!res.error) setModalOpen(false);
    });
  }

  function handlePauseToggle(c: AdminDealCampaignDTO) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleDailyDealPauseAction(c.id, c.status !== "paused");
      setFeedback(res);
    });
  }

  function handleCancelCampaign(c: AdminDealCampaignDTO) {
    setFeedback(null);
    startTransition(async () => {
      const res = await cancelDailyDealAction(c.id);
      setFeedback(res);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Daily Deals &amp; Campaign Console</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Schedule time-boxed branch promotions, enforce per-customer caps, upload banners, and monitor conversion funnels.
          </p>
        </div>
        {canManage ? (
          <Button type="button" variant="signal" onClick={openNewModal}>
            <Plus className="h-4 w-4" />
            New Deal Campaign
          </Button>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active Campaigns" value={String(activeCount)} highlight="signal" />
        <StatCard label="Scheduled / Draft" value={String(scheduledCount)} />
        <StatCard
          label="Impressions / Clicks"
          value={`${totalImpressions} / ${totalClicks}`}
          hint="Storefront view & action telemetry"
        />
        <StatCard label="Verified Conversions" value={String(totalConversions)} highlight="champagne" />
      </div>

      {feedback?.error ? <Alert variant="danger">{feedback.error}</Alert> : null}
      {feedback?.success ? <Alert variant="success">{feedback.success}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Promotional Campaigns ({campaigns.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {campaigns.length === 0 ? (
            <EmptyState
              icon={<Zap className="h-6 w-6" />}
              title="No promotional campaigns created"
              description="Launch a time-boxed Daily Deal campaign with atomic allocation limits and eligible branches."
            />
          ) : (
            campaigns.map((c) => (
              <div
                key={c.id}
                className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold">{c.title}</span>
                      <Badge
                        variant={
                          c.status === "active"
                            ? "success"
                            : c.status === "scheduled" || c.status === "draft"
                              ? "warning"
                              : c.status === "cancelled"
                                ? "danger"
                                : "outline"
                        }
                      >
                        {c.status}
                      </Badge>
                      {c.isFeatured ? <Badge variant="signal">Featured Homepage</Badge> : null}
                      <Badge variant="outline">Max {c.maxPerCustomer}/cust</Badge>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {new Date(c.startsAt).toLocaleString("en-IN")} →{" "}
                      {new Date(c.endsAt).toLocaleString("en-IN")} · Branches:{" "}
                      <span className="font-mono">{c.branchCodes.join(", ") || "None"}</span>
                    </p>
                    <p className="font-mono text-xs text-[var(--text-muted)]">
                      Impressions: {c.impressions} · Clicks: {c.clicks} · Conversions: {c.conversions}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setPreviewCampaign(c)}>
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </Button>
                    {canManage && c.status !== "cancelled" ? (
                      <Button size="sm" variant="outline" onClick={() => openEditModal(c)}>
                        Edit
                      </Button>
                    ) : null}
                    {canManage && ["active", "paused", "scheduled"].includes(c.status) ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => handlePauseToggle(c)}
                      >
                        {c.status === "paused" ? (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            Resume
                          </>
                        ) : (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            Pause
                          </>
                        )}
                      </Button>
                    ) : null}
                    {canManage && ["draft", "scheduled", "active", "paused"].includes(c.status) ? (
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={isPending}
                        onClick={() => handleCancelCampaign(c)}
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {c.items.map((it) => (
                    <div
                      key={it.id}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs"
                    >
                      <p className="font-semibold">
                        {it.productName} · {it.variantTitle}
                      </p>
                      <p className="mt-0.5 font-mono">
                        {formatInrFromPaise(it.dealPricePaise)}{" "}
                        <span className="text-[var(--text-muted)] line-through">
                          {formatInrFromPaise(it.originalPricePaise)}
                        </span>{" "}
                        · {calculateDiscountPercent(it.originalPricePaise, it.dealPricePaise)}% OFF
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        Quota: {it.remainingQty} left / {it.allocatedQty} total (Reserved:{" "}
                        {it.reservedQty}, Sold: {it.redeemedQty})
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Deal Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Daily Deal Campaign" : "Schedule Daily Deal Campaign"}
        description="Deals validate prices, schedule windows, branch eligibility, and stock strictly on the database server."
      >
        <form onSubmit={handleSaveCampaign} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Campaign Title" htmlFor="dl-title" required>
              <Input
                id="dl-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Weekend Flagship Drop"
              />
            </Field>
            <Field label="URL Slug" htmlFor="dl-slug" required>
              <Input
                id="dl-slug"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="weekend-flagship-drop"
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Badge Label" htmlFor="dl-badge" required>
              <Input
                id="dl-badge"
                required
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
              />
            </Field>
            <Field label="Max Units Per Customer" htmlFor="dl-cap" required>
              <Input
                id="dl-cap"
                type="number"
                min={1}
                max={10}
                required
                value={maxPerCustomer}
                onChange={(e) => setMaxPerCustomer(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Campaign Subtitle" htmlFor="dl-sub">
            <Textarea
              id="dl-sub"
              rows={2}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Limited branch allocation on sealed & flagship devices."
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Starts At (Local)" htmlFor="dl-start" required>
              <Input
                id="dl-start"
                type="datetime-local"
                required
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </Field>
            <Field label="Ends At (Local)" htmlFor="dl-end" required>
              <Input
                id="dl-end"
                type="datetime-local"
                required
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </Field>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-medium">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Feature on Storefront Homepage
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isDraft}
                onChange={(e) => setIsDraft(e.target.checked)}
              />
              Save as Draft (do not auto-activate)
            </label>
          </div>

          <Field label="Eligible Physical Branches" required>
            <div className="flex flex-wrap gap-2">
              {branches.map((b) => {
                const checked = branchIds.includes(b.id);
                return (
                  <label
                    key={b.id}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBranch(b.id)}
                    />
                    <span className="font-mono">{b.code}</span> ({b.city})
                  </label>
                );
              })}
            </div>
          </Field>

          <Field label="Promotional Banner Image (JPG/PNG/WebP <= 4 MB)" htmlFor="dl-banner">
            <input
              id="dl-banner"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setBannerFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-[var(--text-secondary)]"
            />
          </Field>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-[var(--text-muted)]">
                Deal Variant Offers
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  const first = variants[0];
                  if (!first) return;
                  setItems((prev) => [
                    ...prev,
                    {
                      variantId: first.id,
                      dealPriceRupees: String(
                        Math.max(100, Math.round((first.sellingPricePaise * 0.9) / 100))
                      ),
                      allocatedQty: "5",
                    },
                  ]);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Variant
              </Button>
            </div>

            {items.map((item, idx) => {
              const chosen = variantMap.get(item.variantId);
              let previewDiscount = 0;
              try {
                if (chosen) {
                  previewDiscount = calculateDiscountPercent(
                    chosen.sellingPricePaise,
                    rupeesToPaise(item.dealPriceRupees)
                  );
                }
              } catch {
                previewDiscount = 0;
              }

              return (
                <div
                  key={`${item.variantId}-${idx}`}
                  className="grid gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-2.5 sm:grid-cols-[1fr_110px_80px_auto] sm:items-end"
                >
                  <Field label="Variant SKU">
                    <Select
                      value={item.variantId}
                      onChange={(e) => {
                        const vId = e.target.value;
                        setItems((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, variantId: vId } : row))
                        );
                      }}
                    >
                      {variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.productName} · {v.title} (MRP {formatInrFromPaise(v.sellingPricePaise)})
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field
                    label={`Deal INR${previewDiscount > 0 ? ` (${previewDiscount}%)` : ""}`}
                  >
                    <Input
                      required
                      value={item.dealPriceRupees}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, dealPriceRupees: e.target.value } : row
                          )
                        )
                      }
                    />
                  </Field>
                  <Field label="Qty Cap">
                    <Input
                      type="number"
                      min={1}
                      max={1000}
                      required
                      value={item.allocatedQty}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, allocatedQty: e.target.value } : row
                          )
                        )
                      }
                    />
                  </Field>
                  {items.length > 1 ? (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4 text-[#dc2626]" />
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="signal" disabled={isPending}>
              {isPending ? "Saving..." : editingId ? "Update Campaign" : "Save Deal Campaign"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Live Campaign Preview Modal */}
      <Modal
        open={Boolean(previewCampaign)}
        onClose={() => setPreviewCampaign(null)}
        title={`Storefront Preview · ${previewCampaign?.title ?? ""}`}
        description="Preview how this campaign renders to customers when active."
      >
        {previewCampaign ? (
          <div className="space-y-4">
            {previewCampaign.bannerUrl ? (
              <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)]">
                <Image
                  src={previewCampaign.bannerUrl}
                  alt={previewCampaign.title}
                  width={640}
                  height={200}
                  unoptimized
                  className="h-36 w-full object-cover"
                />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="signal">{previewCampaign.badgeText}</Badge>
                <Badge variant="outline">Max {previewCampaign.maxPerCustomer}/customer</Badge>
              </div>
              <DealCountdown endsAt={previewCampaign.endsAt} />
            </div>
            <div>
              <p className="text-lg font-semibold">{previewCampaign.title}</p>
              {previewCampaign.subtitle ? (
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {previewCampaign.subtitle}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              {previewCampaign.items.map((it) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2 text-xs"
                >
                  <span>
                    {it.productName} ({it.variantTitle})
                  </span>
                  <span className="font-mono font-bold">
                    {formatInrFromPaise(it.dealPricePaise)}{" "}
                    <span className="text-[var(--text-muted)] line-through">
                      {formatInrFromPaise(it.originalPricePaise)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
