import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { siteConfig } from "@/config/site";
import { getRequestLanguage } from "@/lib/language";
import "./globals.css";

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: `${siteConfig.brandName} — ${siteConfig.subtitleEn}`,
  description: `${siteConfig.subtitleEn} · ${siteConfig.subtitleSv}`,
  icons: {
    icon: [
      { url: "/logo.svg", type: "image/svg+xml" },
    ],
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
  openGraph: {
    title: `${siteConfig.brandName} — ${siteConfig.subtitleEn}`,
    description: `${siteConfig.subtitleEn} · ${siteConfig.subtitleSv}`,
    type: "website",
    siteName: siteConfig.brandName,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.brandName} — ${siteConfig.subtitleEn}`,
    description: `${siteConfig.subtitleEn} · ${siteConfig.subtitleSv}`,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = await getRequestLanguage();

  return (
    <html lang={lang} className={`${openSans.variable} h-full antialiased`}>
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        <LanguageProvider initialLang={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
