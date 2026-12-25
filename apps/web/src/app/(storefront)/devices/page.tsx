import type { Metadata } from "next";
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
    description: `Browse verified Apple iPhone and Samsung Galaxy models to book repairs, request trade-in valuation, or check live ${brand.name} store availability.`,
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
  const initialBrand =
    sp.brand?.trim().toLowerCase() === "samsung" ? "samsung" : "apple";

  return (
    <DeviceSelectionCatalogue
      availableImages={availableImages}
      minRepairStartingPaise={pricing.minRepairStartingPaise}
      liveStoreProducts={pricing.liveStoreProducts}
      initialBrand={initialBrand}
    />
  );
}
