"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";
import { getTranslations } from "@/config/i18n";
import { siteConfig } from "@/config/site";
import type { PortalSettings } from "@/types/registry";

interface PortalFooterProps {
  settings: PortalSettings;
}

export function PortalFooter({ settings }: PortalFooterProps) {
  const { lang } = useLanguage();
  const t = getTranslations(lang);

  return (
    <footer className="bg-primary text-primary-foreground mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {/* Left Column: Brand & Address */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.footer_logo_url || siteConfig.footerLogoSrc}
                alt={settings.brand_name}
                width={28}
                height={28}
                className="w-7 h-7 object-contain shrink-0"
              />
              <span className="text-xl font-bold tracking-tight">
                {settings.brand_name}
              </span>
            </div>

            <div className="text-sm text-primary-foreground/85 space-y-1">
              <p>{settings.contact_phone}</p>
              <p>{settings.brand_name}</p>
              <p>{settings.contact_address}</p>
              <p>{settings.contact_city}</p>
            </div>
          </div>

          {/* Right Column: Links */}
          <div className="md:justify-self-end">
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/contact"
                  className="text-primary-foreground/90 hover:text-white underline underline-offset-4 decoration-primary-foreground/40 hover:decoration-white transition-colors"
                >
                  {t.footer.contactUs}
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="text-primary-foreground/90 hover:text-white underline underline-offset-4 decoration-primary-foreground/40 hover:decoration-white transition-colors"
                >
                  {t.footer.aboutService}
                </Link>
              </li>
              <li>
                <Link
                  href="/accessibility"
                  className="text-primary-foreground/90 hover:text-white underline underline-offset-4 decoration-primary-foreground/40 hover:decoration-white transition-colors"
                >
                  {t.footer.accessibility}
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="text-primary-foreground/90 hover:text-white underline underline-offset-4 decoration-primary-foreground/40 hover:decoration-white transition-colors"
                >
                  {t.footer.privacyPolicy}
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-primary-foreground/90 hover:text-white underline underline-offset-4 decoration-primary-foreground/40 hover:decoration-white transition-colors"
                >
                  {t.footer.terms}
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
