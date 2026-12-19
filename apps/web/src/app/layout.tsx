import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { defaultBrandConfig } from "@platform/config";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${defaultBrandConfig.name} — ${defaultBrandConfig.tagline}`,
    template: `%s | ${defaultBrandConfig.name}`,
  },
  description: defaultBrandConfig.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
