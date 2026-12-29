"use client";

import Link from "next/link";
import { Globe, Home } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { getTranslations } from "@/config/i18n";
import { siteConfig } from "@/config/site";
import type { PortalSettings } from "@/types/registry";

interface PortalHeaderProps {
  settings: PortalSettings;
}

export function PortalHeader({ settings }: PortalHeaderProps) {
  const { lang, toggleLanguage } = useLanguage();
  const t = getTranslations(lang);
  const subtitle = lang === "sv" ? settings.subtitle_sv : settings.subtitle_en;

  return (
    <header className="w-full">
      {/* Top White Utility Bar */}
      <div className="bg-card border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-3 hover:opacity-90 transition-opacity"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={settings.header_logo_url || siteConfig.logoSrc}
              alt={settings.brand_name}
              width={28}
              height={28}
              className="w-7 h-7 object-contain shrink-0"
            />
            <div className="leading-tight">
              <span className="block text-lg font-bold text-primary tracking-tight">
                {settings.brand_name}
              </span>
              <span className="block text-xs text-muted-foreground">
                {subtitle}
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded border border-border bg-card text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <Globe className="w-4 h-4 text-primary" />
            <span>{t.langToggleLabel}</span>
          </button>
        </div>
      </div>

      {/* Primary Dark Navy Bar */}
      <nav
        aria-label="Primary"
        className="bg-nav text-nav-foreground"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium hover:bg-nav-hover transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>{t.home}</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
