import type { Metadata } from "next";
import { DEVICE_CATALOGUE_BRANDS, type DeviceBrandSlug } from "@platform/config";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import {
  getDeviceCatalogueLivePricing,
  resolveAvailableDeviceImages,
} from "@/features/device-catalogue/assets";
import { DeviceSelectionCatalogue } from "@/components/device-catalogue/device-selection-catalogue";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getActiveBrandConfig();
  return {
    title: `Select Your Device | ${brand.name}`,
    description: `Browse verified Apple, Samsung, OnePlus, Google Pixel, Xiaomi, Vivo, Realme, and Nothing models to book repairs, estimate trade-in value, or check live ${brand.name} store stock.`,
  };
}

export default async function DevicesCataloguePage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string }>;
}) {
  const sp = await searchParams;
  const availableImages = resolveAvailableDeviceImages();
  const pricing = await getDeviceCatalogueLivePricing();
  const requested = sp.brand?.trim().toLowerCase() ?? "";
  const validBrand = DEVICE_CATALOGUE_BRANDS.find((b) => b.slug === requested);
  const initialBrand: DeviceBrandSlug = validBrand?.slug ?? "apple";

  return (
    <DeviceSelectionCatalogue
      availableImages={availableImages}
      minRepairStartingPaise={pricing.minRepairStartingPaise}
      liveStoreProducts={pricing.liveStoreProducts}
      initialBrand={initialBrand}
    />
  );
}
