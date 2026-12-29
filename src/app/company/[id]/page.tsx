import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { CompanyDetailTabs } from "@/components/CompanyDetailTabs";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { getCompanyDetail } from "@/lib/registry";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [settings, lang, detailRes] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
    getCompanyDetail(id),
  ]);
  const t = getTranslations(lang);
  const { demoMode, data } = detailRes;

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <PortalHeader settings={settings} />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-16">
          <div className="bg-card rounded-sm border border-border shadow-sm p-8 text-center space-y-4">
            <h1 className="text-2xl font-bold text-primary">
              {t.companyDetail.notFoundTitle}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t.companyDetail.notFoundDesc}
            </p>
            <Link
              href="/search"
              className="reg-btn-yellow inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.companyDetail.backToSearch}
            </Link>
          </div>
        </main>
        <PortalFooter settings={settings} />
      </div>
    );
  }

  const { company, boardMembers, shareholders, cases } = data;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PortalHeader settings={settings} />

      {/* Top White Breadcrumb + Company Header Band */}
      <div className="bg-card border-b border-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-2">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Link href="/search" className="hover:text-primary underline">
              {t.search.companyInfoTitle}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-foreground font-medium">{company.name}</span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                {company.name}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {t.companyDetail.orgNumber}: {company.org_number}
              </p>
            </div>
            {demoMode && (
              <span className="text-xs px-2.5 py-1 rounded bg-accent/25 text-foreground font-medium">
                Demo Preview
              </span>
            )}
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        <CompanyDetailTabs
          lang={lang}
          company={company}
          boardMembers={boardMembers}
          shareholders={shareholders}
          cases={cases}
        />
      </main>

      <PortalFooter settings={settings} />
    </div>
  );
}
