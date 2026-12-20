import { describe, expect, it } from "vitest";
import {
  adminNavGroups,
  defaultBrandConfig,
  formatBrandTitle,
  mergeBrandConfig,
  mergeDeviceBrandCatalog,
  staffNavItems,
  storefrontNavItems,
  technicianNavItems,
} from "@platform/config";

describe("Stage 1 brand configuration & navigation", () => {
  it("merges runtime brand overrides cleanly without leaving hardcoded brand name", () => {
    const custom = mergeBrandConfig({
      name: "NOVA",
      legalName: "NOVA Electronics Pvt. Ltd.",
      idPrefixes: { repair: "NVR" },
    });

    expect(custom.name).toBe("NOVA");
    expect(custom.shortMark).toBe("N");
    expect(custom.legalName).toBe("NOVA Electronics Pvt. Ltd.");
    expect(custom.idPrefixes.repair).toBe("NVR");
    expect(custom.idPrefixes.order).toBe(defaultBrandConfig.idPrefixes.order);
    expect(formatBrandTitle("Store", custom)).toBe("Store | NOVA");
  });

  it("includes all required routes across the four portals without duplicates", () => {
    const allAdminHrefs = adminNavGroups.flatMap((g) => g.items.map((i) => i.href));
    expect(allAdminHrefs).toHaveLength(17);
    expect(new Set(allAdminHrefs).size).toBe(17);

    expect(staffNavItems).toHaveLength(7);
    expect(staffNavItems.map((i) => i.href)).toContain("/staff/phones");
    expect(technicianNavItems).toHaveLength(2);
    expect(storefrontNavItems.map((i) => i.href)).toContain("/track-repair");
    expect(storefrontNavItems.map((i) => i.href)).toContain("/exchange");
  });

  it("merges DB smartphone products and brands cleanly into radio catalog without duplicates", () => {
    const merged = mergeDeviceBrandCatalog(
      [
        { id: "b1", name: "Apple", slug: "apple" },
        { id: "b2", name: "Motorola", slug: "motorola" },
      ],
      [
        { brandId: "b1", name: "iPhone 14 Pro (Certified Pre-Owned)" },
        { brandId: "b2", name: "Motorola Edge 50 Pro" },
      ]
    );

    const apple = merged.find((g) => g.brandName === "Apple");
    expect(apple?.models.filter((m) => m === "iPhone 14 Pro")).toHaveLength(1);

    const moto = merged.find((g) => g.brandName === "Motorola");
    expect(moto?.models).toContain("Motorola Edge 50 Pro");
  });
});
