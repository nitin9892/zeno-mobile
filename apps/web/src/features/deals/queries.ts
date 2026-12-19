import "server-only";

import { calculateDiscountPercent } from "@platform/business-logic";
import { getPublicCatalogueImageUrl } from "@/features/catalogue/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AdminDealCampaignDTO,
  AdminDealsPageData,
  DealStatus,
  PublicDealBranchDTO,
  PublicDealDTO,
  PublicDealItemDTO,
} from "./types";

export async function getPublicDealsData(): Promise<{
  deals: PublicDealDTO[];
  featuredDeal: PublicDealDTO | null;
}> {
  const supabase = await createSupabaseServerClient();
  const nowIso = new Date().toISOString();

  const { data: dealsRaw } = await supabase
    .from("daily_deals")
    .select(
      `
      id, title, slug, subtitle, badge_text, banner_storage_path,
      is_featured, starts_at, ends_at, max_per_customer,
      daily_deal_branches (
        branch_id
      ),
      daily_deal_items (
        id, variant_id, original_price_paise, deal_price_paise,
        allocated_qty, reserved_qty, redeemed_qty,
        product_variants!inner (
          id, sku, title, condition_type,
          products!inner (
            id, slug, name, is_active,
            brands ( name ),
            product_images ( storage_path, is_primary, sort_order, device_unit_id )
          )
        )
      )
    `
    )
    .eq("status", "active")
    .lte("starts_at", nowIso)
    .gte("ends_at", nowIso)
    .order("is_featured", { ascending: false })
    .order("starts_at", { ascending: false });

  const dealsList = dealsRaw ?? [];
  if (dealsList.length === 0) {
    return { deals: [], featuredDeal: null };
  }

  const branchIds = Array.from(
    new Set(dealsList.flatMap((d) => (d.daily_deal_branches ?? []).map((b) => b.branch_id)))
  );
  const variantIds = Array.from(
    new Set(dealsList.flatMap((d) => (d.daily_deal_items ?? []).map((i) => i.variant_id)))
  );

  const [{ data: branchesRaw }, { data: stockRaw }] = await Promise.all([
    branchIds.length > 0
      ? supabase
          .from("storefront_branches_v")
          .select("id, code, name, city, supports_pickup, supports_pan_india_shipping")
          .in("id", branchIds)
      : Promise.resolve({ data: [] }),
    variantIds.length > 0 && branchIds.length > 0
      ? supabase
          .from("storefront_branch_stock_v")
          .select("branch_id, variant_id, available_qty")
          .in("variant_id", variantIds)
          .in("branch_id", branchIds)
      : Promise.resolve({ data: [] }),
  ]);

  const branchMap = new Map<string, PublicDealBranchDTO>();
  for (const b of branchesRaw ?? []) {
    if (!b.id || !b.code || !b.name || !b.city) continue;
    branchMap.set(b.id, {
      id: b.id,
      code: b.code,
      name: b.name,
      city: b.city,
      supportsPickup: Boolean(b.supports_pickup),
      supportsPanIndiaShipping: Boolean(b.supports_pan_india_shipping),
    });
  }

  const stockLookup = new Map<string, Record<string, number>>();
  for (const s of stockRaw ?? []) {
    if (!s.variant_id || !s.branch_id) continue;
    const entry = stockLookup.get(s.variant_id) ?? {};
    entry[s.branch_id] = s.available_qty ?? 0;
    stockLookup.set(s.variant_id, entry);
  }

  const deals: PublicDealDTO[] = dealsList
    .map((d) => {
      const eligibleBranches = (d.daily_deal_branches ?? [])
        .map((db) => branchMap.get(db.branch_id))
        .filter((b): b is PublicDealBranchDTO => Boolean(b));

      const items: PublicDealItemDTO[] = (d.daily_deal_items ?? [])
        .map((di) => {
          const pv = Array.isArray(di.product_variants)
            ? di.product_variants[0]
            : di.product_variants;
          if (!pv) return null;
          const prod = Array.isArray(pv.products) ? pv.products[0] : pv.products;
          if (!prod || !prod.is_active) return null;

          const brandObj = Array.isArray(prod.brands) ? prod.brands[0] : prod.brands;
          type ProdImageRow = {
            storage_path: string;
            is_primary: boolean;
            sort_order: number;
            device_unit_id: string | null;
          };
          const imgs = ((prod as { product_images?: ProdImageRow[] }).product_images ?? [])
            .filter((img) => !img.device_unit_id)
            .slice()
            .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order);

          const remainingQty = Math.max(
            0,
            di.allocated_qty - di.reserved_qty - di.redeemed_qty
          );

          return {
            id: di.id,
            dealId: d.id,
            variantId: di.variant_id,
            productId: prod.id,
            productSlug: prod.slug,
            productName: prod.name,
            brandName: brandObj?.name ?? "Brand",
            variantTitle: pv.title,
            sku: pv.sku,
            conditionType: pv.condition_type as "new" | "pre_owned" | "refurbished",
            originalPricePaise: di.original_price_paise,
            dealPricePaise: di.deal_price_paise,
            discountPercent: calculateDiscountPercent(
              di.original_price_paise,
              di.deal_price_paise
            ),
            allocatedQty: di.allocated_qty,
            remainingQty,
            imageUrl: imgs[0]?.storage_path
              ? getPublicCatalogueImageUrl(imgs[0].storage_path)
              : undefined,
            branchStockByBranchId: stockLookup.get(di.variant_id) ?? {},
          } as PublicDealItemDTO;
        })
        .filter((item): item is PublicDealItemDTO => Boolean(item));

      return {
        id: d.id,
        title: d.title,
        slug: d.slug,
        subtitle: d.subtitle,
        badgeText: d.badge_text,
        bannerUrl: d.banner_storage_path
          ? getPublicCatalogueImageUrl(d.banner_storage_path)
          : undefined,
        isFeatured: d.is_featured,
        startsAt: d.starts_at,
        endsAt: d.ends_at,
        maxPerCustomer: d.max_per_customer,
        eligibleBranches,
        items,
      };
    })
    .filter((d) => d.items.length > 0 && d.eligibleBranches.length > 0);

  const featuredDeal = deals.find((d) => d.isFeatured) ?? deals[0] ?? null;
  return { deals, featuredDeal };
}

export async function getAdminDealsData(): Promise<AdminDealsPageData> {
  const supabase = await createSupabaseServerClient();

  const [{ data: orgs }, { data: branchesRaw }, { data: variantsRaw }, { data: dealsRaw }, { data: eventsRaw }] =
    await Promise.all([
      supabase.from("organizations").select("id").limit(1),
      supabase
        .from("branches")
        .select("id, code, name, city, is_active")
        .eq("is_active", true)
        .eq("is_warehouse", false)
        .order("code"),
      supabase
        .from("product_variants")
        .select("id, sku, title, selling_price_paise, condition_type, products!inner(name)")
        .eq("is_active", true)
        .order("sku"),
      supabase
        .from("daily_deals")
        .select(
          `
          id, organization_id, title, slug, subtitle, badge_text, banner_storage_path,
          status, is_featured, starts_at, ends_at, max_per_customer, cancelled_at,
          daily_deal_branches ( branch_id, branches ( code ) ),
          daily_deal_items (
            id, variant_id, original_price_paise, deal_price_paise,
            allocated_qty, reserved_qty, redeemed_qty,
            product_variants ( sku, title, products ( name ) )
          )
        `
        )
        .order("created_at", { ascending: false })
        .limit(60),
      supabase.from("deal_events").select("deal_id, event_type").limit(5000),
    ]);

  const metricsMap = new Map<
    string,
    { impressions: number; clicks: number; conversions: number }
  >();
  for (const ev of eventsRaw ?? []) {
    const m = metricsMap.get(ev.deal_id) ?? {
      impressions: 0,
      clicks: 0,
      conversions: 0,
    };
    if (ev.event_type === "impression") m.impressions += 1;
    if (ev.event_type === "click") m.clicks += 1;
    if (ev.event_type === "conversion") m.conversions += 1;
    metricsMap.set(ev.deal_id, m);
  }

  const campaigns: AdminDealCampaignDTO[] = (dealsRaw ?? []).map((d) => {
    const m = metricsMap.get(d.id) ?? {
      impressions: 0,
      clicks: 0,
      conversions: 0,
    };
    const branchLinks = d.daily_deal_branches ?? [];
    const branchIds = branchLinks.map((b) => b.branch_id);
    const branchCodes = branchLinks
      .map((b) => {
        const br = Array.isArray(b.branches) ? b.branches[0] : b.branches;
        return br?.code ?? "";
      })
      .filter(Boolean);

    const items = (d.daily_deal_items ?? []).map((di) => {
      const pv = Array.isArray(di.product_variants)
        ? di.product_variants[0]
        : di.product_variants;
      const prod = pv
        ? Array.isArray(pv.products)
          ? pv.products[0]
          : pv.products
        : null;
      return {
        id: di.id,
        variantId: di.variant_id,
        sku: pv?.sku ?? "",
        productName: prod?.name ?? "Model",
        variantTitle: pv?.title ?? "",
        originalPricePaise: di.original_price_paise,
        dealPricePaise: di.deal_price_paise,
        allocatedQty: di.allocated_qty,
        reservedQty: di.reserved_qty,
        redeemedQty: di.redeemed_qty,
        remainingQty: Math.max(0, di.allocated_qty - di.reserved_qty - di.redeemed_qty),
      };
    });

    return {
      id: d.id,
      organizationId: d.organization_id,
      title: d.title,
      slug: d.slug,
      subtitle: d.subtitle,
      badgeText: d.badge_text,
      bannerStoragePath: d.banner_storage_path,
      bannerUrl: d.banner_storage_path
        ? getPublicCatalogueImageUrl(d.banner_storage_path)
        : undefined,
      status: d.status as DealStatus,
      isFeatured: d.is_featured,
      startsAt: d.starts_at,
      endsAt: d.ends_at,
      maxPerCustomer: d.max_per_customer,
      cancelledAt: d.cancelled_at,
      branchIds,
      branchCodes,
      items,
      impressions: m.impressions,
      clicks: m.clicks,
      conversions: m.conversions,
    };
  });

  const variants = (variantsRaw ?? []).map((v) => {
    const prod = Array.isArray(v.products) ? v.products[0] : v.products;
    return {
      id: v.id,
      sku: v.sku,
      productName: prod?.name ?? "Model",
      title: v.title,
      sellingPricePaise: v.selling_price_paise,
      conditionType: v.condition_type as "new" | "pre_owned" | "refurbished",
    };
  });

  return {
    organizationId: orgs?.[0]?.id ?? "",
    campaigns,
    variants,
    branches: (branchesRaw ?? []).map((b) => ({
      id: b.id,
      code: b.code,
      name: b.name,
      city: b.city,
    })),
  };
}
