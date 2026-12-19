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
  description: defaultBrandConfig.tagline,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen bg-[#FAF9F6] font-sans text-[#15171B] antialiased">
        {children}
      </body>
    </html>
  );
}
