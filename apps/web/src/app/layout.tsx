import type { Metadata } from "next";
import { Host_Grotesk } from "next/font/google";
import { GeistMono } from "geist/font/mono";
import { getActiveBrandConfig } from "@/lib/settings/brand";
import "./globals.css";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-host-grotesk",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getActiveBrandConfig();
  return {
    title: {
      default: `${brand.name} — ${brand.tagline}`,
      template: `%s | ${brand.name}`,
    },
    description: brand.description,
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${hostGrotesk.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen bg-[var(--surface-canvas)] font-sans text-[var(--text-primary)] antialiased selection:bg-[#2e5bff]/15 selection:text-[#201f20]">
        {children}
      </body>
    </html>
  );
}
