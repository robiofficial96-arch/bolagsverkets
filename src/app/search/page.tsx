import Link from "next/link";
import { Building2, ChevronRight, MapPin } from "lucide-react";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { SearchHeroShell } from "@/components/SearchHeroShell";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { searchCompanies } from "@/lib/registry";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const [settings, lang, searchRes] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
    searchCompanies(q),
  ]);
  const t = getTranslations(lang);
  const { demoMode, results } = searchRes;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PortalHeader settings={settings} />
      <SearchHeroShell activeTab="company" initialQuery={q} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
        {demoMode && (
          <div className="mb-6 p-3 rounded bg-accent/20 border border-accent text-xs text-foreground">
            <strong>Demo Preview:</strong> Showing sample companies until
            Supabase keys are added to <code>.env.local</code>.
          </div>
        )}

        <div className="flex items-baseline justify-between gap-4 mb-5">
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
            {t.search.noCompanies}
          </div>
        ) : (
          <div className="space-y-3">
            {results.map((company) => (
              <Link
                key={company.id}
                href={`/company/${encodeURIComponent(company.id)}`}
                className="group bg-card rounded-sm border border-border p-5 flex items-center justify-between gap-4 hover:shadow-md hover:border-primary/40 transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0 text-primary mt-0.5">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold text-primary group-hover:underline">
                      {company.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Org.nr: <span className="font-mono">{company.org_number}</span>{" "}
                      &middot; {company.company_form}
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{company.municipality || company.registered_office}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      company.status === "Active"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {company.status}
                  </span>
                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <PortalFooter settings={settings} />
    </div>
  );
}
