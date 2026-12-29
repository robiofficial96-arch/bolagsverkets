import Link from "next/link";
import { ChevronRight, UserCheck } from "lucide-react";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { SearchHeroShell } from "@/components/SearchHeroShell";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { searchPeople } from "@/lib/registry";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function PersonPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const [settings, lang, searchRes] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
    searchPeople(q),
  ]);
  const t = getTranslations(lang);
  const { demoMode, results } = searchRes;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PortalHeader settings={settings} />
      <SearchHeroShell activeTab="person" initialQuery={q} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
        {demoMode && (
          <div className="mb-6 p-3 rounded bg-accent/20 border border-accent text-xs text-foreground">
            <strong>Demo Preview:</strong> Showing sample person assignments
            until Supabase keys are added to <code>.env.local</code>.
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
            {t.search.noPeople}
          </div>
        ) : (
          <div className="space-y-3">
            {results.map((person) => (
              <Link
                key={`${person.match_type}-${person.id}`}
                href={`/company/${encodeURIComponent(person.company_id)}`}
                className="group bg-card rounded-sm border border-border p-5 flex items-center justify-between gap-4 hover:shadow-md hover:border-primary/40 transition-all"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 font-bold text-primary group-hover:underline">
                      <UserCheck className="w-4 h-4" />
                      {person.name}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-muted text-foreground font-medium">
                      {person.role_or_share}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {person.company_name} ({person.org_number}) &middot;{" "}
                    {person.registered_office}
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
