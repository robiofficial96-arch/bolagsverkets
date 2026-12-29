import Link from "next/link";
import { ChevronRight, FileText, Search } from "lucide-react";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { searchCases } from "@/lib/registry";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function CasesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const [settings, lang, searchRes] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
    searchCases(q),
  ]);
  const t = getTranslations(lang);
  const { demoMode, results } = searchRes;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PortalHeader settings={settings} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12">
        <div className="bg-card rounded-sm border border-border shadow-sm p-6 sm:p-8 mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-primary mb-2">
            {t.search.caseHeading}
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            {t.search.caseIntro}
          </p>

          <form action="/cases" method="GET" className="space-y-2">
            <label className="block text-sm font-semibold text-foreground">
              {t.search.caseInputLabel}
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  name="q"
                  defaultValue={q}
                  placeholder={t.search.casePlaceholder}
                  className="reg-input pl-10!"
                />
              </div>
              <button type="submit" className="reg-btn-yellow shrink-0">
                <Search className="w-4 h-4" />
                {t.search.searchBtn}
              </button>
            </div>
          </form>
        </div>

        {demoMode && (
          <div className="mb-6 p-3 rounded bg-accent/20 border border-accent text-xs text-foreground">
            <strong>Demo Preview:</strong> Showing sample cases until Supabase
            keys are added to <code>.env.local</code>.
          </div>
        )}

        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold text-primary">
            {q.trim() ? (
              <>
                {t.search.resultsFor} &ldquo;{q.trim()}&rdquo;
              </>
            ) : (
              t.search.allRecords
            )}
          </h2>
          <span className="text-sm text-muted-foreground">
            {results.length}{" "}
            {results.length === 1
              ? t.search.resultSingular
              : t.search.resultsCount}
          </span>
        </div>

        {results.length === 0 ? (
          <div className="bg-card rounded-sm border border-border p-8 text-center text-sm text-muted-foreground">
            {t.search.noCases}
          </div>
        ) : (
          <div className="space-y-3">
            {results.map((item) => (
              <Link
                key={item.id}
                href={`/case/${encodeURIComponent(item.id)}`}
                className="group bg-card rounded-sm border border-border p-5 flex items-center justify-between gap-4 hover:shadow-md hover:border-primary/40 transition-all"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 font-bold text-primary group-hover:underline">
                      <FileText className="w-4 h-4" />
                      {item.case_number}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-muted text-foreground font-medium">
                      {item.status}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    {item.case_type}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.company_name}
                    {item.org_number ? ` (${item.org_number})` : ""} &middot;{" "}
                    {item.submitted_date}
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </main>

      <PortalFooter settings={settings} />
    </div>
  );
}
