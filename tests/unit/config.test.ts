import { describe, expect, it } from "vitest";
import {
  adminNavGroups,
  defaultBrandConfig,
  formatBrandTitle,
  mergeBrandConfig,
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

    expect(staffNavItems).toHaveLength(6);
    expect(technicianNavItems).toHaveLength(2);
    expect(storefrontNavItems.map((i) => i.href)).toContain("/track-repair");
    expect(storefrontNavItems.map((i) => i.href)).toContain("/exchange");
  });
});
