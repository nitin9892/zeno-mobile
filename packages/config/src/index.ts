export interface BrandConfig {
  name: string;
  legalName: string;
  tagline: string;
  currency: "INR";
  locale: "en-IN";
  repairIdPrefix: string;
  orderIdPrefix: string;
}

export const defaultBrandConfig: BrandConfig = {
  name: "ZENO",
  legalName: "ZENO Mobile Retail & Care",
  tagline: "Smartphones, Verified Pre-Owned & Precision Care",
  currency: "INR",
  locale: "en-IN",
  repairIdPrefix: "REP",
  orderIdPrefix: "ORD",
};
