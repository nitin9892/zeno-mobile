import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@platform/business-logic",
    "@platform/config",
    "@platform/types",
    "@platform/ui",
    "@platform/validation",
  ],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
};

export default nextConfig;
