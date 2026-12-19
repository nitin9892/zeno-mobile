import { describe, expect, it } from "vitest";
import { mergeBrandConfig } from "@platform/config";
import { updateOrganizationSettingsSchema } from "@platform/validation";

describe("Stage 10 Brand Settings & Prefix Configuration", () => {
  it("merges dynamic organization brand overrides onto defaults without mutating constants", () => {
    const merged = mergeBrandConfig({
      name: "NOVA",
      shortMark: "NV",
      idPrefixes: {
        repair: "NVR",
        order: "NVO",
        sale: "NVI",
        exchange: "NVX",
        transfer: "NVT",
        warranty: "NVW",
      },
    });
    expect(merged.name).toBe("NOVA");
    expect(merged.idPrefixes.repair).toBe("NVR");
    expect(merged.palette.champagne).toBe("#C9A96E");
  });

  it("validates organization settings updates and uppercases prefixes", () => {
    const parsed = updateOrganizationSettingsSchema.safeParse({
      organizationId: "019b0000-0000-7000-8000-000000000001",
      name: "NOVA",
      shortMark: "NV",
      legalName: "Nova Mobile Tech Pvt Ltd",
      tagline: "Flagship Devices. Precision Repair.",
      description: "Multi-branch mobile retail, pre-owned exchange, and certified care.",
      supportEmail: "support@example.com",
      supportPhone: "+91 22 4000 1000",
      repairPrefix: "nvrep",
      orderPrefix: "nvord",
      salePrefix: "nvinv",
      exchangePrefix: "nvexc",
      transferPrefix: "nvtrf",
      warrantyPrefix: "nvwrn",
      newDeviceWarrantyMonths: 12,
      refurbishedWarrantyMonths: 6,
      repairWarrantyDays: 90,
      pricesTaxInclusive: true,
      defaultRepairGstBps: 1800,
      requireOtpForQuoteApproval: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.repairPrefix).toBe("NVREP");
      expect(parsed.data.warrantyPrefix).toBe("NVWRN");
    }
  });
});
