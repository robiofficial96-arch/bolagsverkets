import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { getTranslations } from "@/config/i18n";
import type { Language, PortalSettings } from "@/types/registry";

interface InfoPageShellProps {
  settings: PortalSettings;
  lang: Language;
  crumbs: Array<{ label: string; href?: string }>;
  title: string;
  children: ReactNode;
}

export function InfoPageShell({
  settings,
  lang,
  crumbs,
  title,
  children,
}: InfoPageShellProps) {
  const t = getTranslations(lang);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PortalHeader settings={settings} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-muted-foreground mb-6"
        >
          <Link href="/" className="hover:text-primary underline">
            {t.startpage}
          </Link>
          {crumbs.map((c) => (
            <span key={c.label} className="inline-flex items-center gap-1.5">
              <ChevronRight className="w-3.5 h-3.5" />
              {c.href ? (
                <Link href={c.href} className="hover:text-primary underline">
                  {c.label}
                </Link>
              ) : (
                <span className="text-foreground font-medium">{c.label}</span>
              )}
            </span>
          ))}
        </nav>

        <div className="bg-card rounded-sm border border-border shadow-sm p-6 sm:p-8 space-y-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-primary border-b border-border pb-4">
            {title}
          </h1>
          <div className="space-y-4 text-sm text-foreground leading-relaxed">
            {children}
          </div>
        </div>
      </main>

      <PortalFooter settings={settings} />
    </div>
  );
}
