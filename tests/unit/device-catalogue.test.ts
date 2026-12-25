import { describe, expect, it } from "vitest";
import {
  ALL_DEVICE_FAMILIES,
  ALL_DEVICE_VARIANTS,
  APPLE_DEVICE_FAMILIES,
  DEVICE_CATALOGUE_BRANDS,
  GOOGLE_DEVICE_FAMILIES,
  NOTHING_DEVICE_FAMILIES,
  ONEPLUS_DEVICE_FAMILIES,
  REALME_DEVICE_FAMILIES,
  SAMSUNG_DEVICE_FAMILIES,
  VIVO_DEVICE_FAMILIES,
  XIAOMI_DEVICE_FAMILIES,
  countBrandVariants,
  searchDeviceVariants,
} from "@platform/config";

describe("Device Selection Catalogue (8 Core Brands)", () => {
  it("has globally unique variant IDs and unique model-specific asset slugs", () => {
    const ids = ALL_DEVICE_VARIANTS.map((v) => v.id);
    const slugs = ALL_DEVICE_VARIANTS.map((v) => v.assetSlug);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(ALL_DEVICE_VARIANTS.every((v) => v.imageFilename === `${v.assetSlug}.webp`)).toBe(true);
  });

  it("includes genuine Apple generations from Original iPhone through iPhone 18 & Duo", () => {
    const names = new Set(
      APPLE_DEVICE_FAMILIES.flatMap((f) => f.variants.map((v) => v.variantName))
    );

    for (const required of [
      "iPhone (1st Gen)",
      "iPhone 3G",
      "iPhone 3GS",
      "iPhone 4",
      "iPhone 4s",
      "iPhone 5",
      "iPhone 5c",
      "iPhone 5s",
      "iPhone 6",
      "iPhone 6 Plus",
      "iPhone 6s",
      "iPhone 6s Plus",
      "iPhone 7",
      "iPhone 7 Plus",
      "iPhone 8",
      "iPhone 8 Plus",
      "iPhone X",
      "iPhone XR",
      "iPhone XS",
      "iPhone XS Max",
      "iPhone 11",
      "iPhone 12 mini",
      "iPhone 13 mini",
      "iPhone 14 Plus",
      "iPhone 15 Pro Max",
      "iPhone 16 Pro Max",
      "iPhone 16e",
      "iPhone 17",
      "iPhone Air",
      "iPhone 17 Pro",
      "iPhone 17 Pro Max",
      "iPhone 17e",
      "iPhone 18 Pro",
      "iPhone 18 Pro Max",
      "iPhone Duo",
    ]) {
      expect(names.has(required), `Missing Apple model: ${required}`).toBe(true);
    }

    const iphone17 = APPLE_DEVICE_FAMILIES.find((f) => f.slug === "iphone-17");
    expect(iphone17?.variants.map((v) => v.variantName)).toEqual([
      "iPhone 17",
      "iPhone Air",
      "iPhone 17 Pro",
      "iPhone 17 Pro Max",
      "iPhone 17e",
    ]);
  });

  it("includes major Samsung Galaxy S, Z, A, M, F, Note, and XCover series", () => {
    const seriesSet = new Set(SAMSUNG_DEVICE_FAMILIES.map((f) => f.series));
    expect(seriesSet).toEqual(
      new Set([
        "Galaxy S",
        "Galaxy Z",
        "Galaxy A",
        "Galaxy M",
        "Galaxy F",
        "Galaxy Note",
        "Galaxy XCover",
      ])
    );

    const samsungNames = new Set(
      SAMSUNG_DEVICE_FAMILIES.flatMap((f) => f.variants.map((v) => v.variantName))
    );
    for (const required of [
      "Galaxy S26 Ultra",
      "Galaxy S25 Ultra",
      "Galaxy S24 FE",
      "Galaxy Z Fold 7",
      "Galaxy Z Flip 7",
      "Galaxy A07",
      "Galaxy A17 5G",
      "Galaxy A26 5G",
      "Galaxy A36 5G",
      "Galaxy A56 5G",
      "Galaxy M56 5G",
      "Galaxy F56 5G",
      "Galaxy Note 20 Ultra",
      "Galaxy XCover 7 Pro",
    ]) {
      expect(samsungNames.has(required), `Missing Samsung model: ${required}`).toBe(true);
    }
  });

  it("supports all 8 brands, dynamic counts, and autocomplete search", () => {
    expect(DEVICE_CATALOGUE_BRANDS.map((b) => b.slug)).toEqual([
      "apple",
      "samsung",
      "oneplus",
      "google",
      "xiaomi",
      "vivo",
      "realme",
      "nothing",
    ]);
    const totalByBrand = DEVICE_CATALOGUE_BRANDS.reduce(
      (sum, b) => sum + countBrandVariants(b.slug),
      0
    );
    expect(totalByBrand).toBe(ALL_DEVICE_VARIANTS.length);
    expect(ONEPLUS_DEVICE_FAMILIES.length).toBeGreaterThan(0);
    expect(GOOGLE_DEVICE_FAMILIES.length).toBeGreaterThan(0);
    expect(XIAOMI_DEVICE_FAMILIES.length).toBeGreaterThan(0);
    expect(VIVO_DEVICE_FAMILIES.length).toBeGreaterThan(0);
    expect(REALME_DEVICE_FAMILIES.length).toBeGreaterThan(0);
    expect(NOTHING_DEVICE_FAMILIES.length).toBeGreaterThan(0);
    expect(ALL_DEVICE_FAMILIES.length).toBeGreaterThan(60);
    expect(searchDeviceVariants("iPhone Air")[0]?.variantName).toBe("iPhone Air");
    expect(searchDeviceVariants("S26 Ultra")[0]?.variantName).toBe("Galaxy S26 Ultra");
    expect(searchDeviceVariants("Z Fold 7")[0]?.variantName).toBe("Galaxy Z Fold 7");
    expect(searchDeviceVariants("OnePlus 15")[0]?.variantName).toBe("OnePlus 15");
    expect(searchDeviceVariants("Pixel 10a")[0]?.variantName).toBe("Pixel 10a");
    expect(searchDeviceVariants("Redmi Note 15")[0]?.variantName).toContain("Redmi Note 15");
    expect(searchDeviceVariants("Nothing Phone (3a)")[0]?.variantName).toContain("Nothing Phone (3a)");
  });
});
