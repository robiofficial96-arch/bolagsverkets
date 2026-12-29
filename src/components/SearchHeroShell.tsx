"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Search, Users } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { getTranslations } from "@/config/i18n";
import { siteConfig } from "@/config/site";

interface SearchHeroShellProps {
  activeTab: "company" | "person";
  initialQuery: string;
}

export function SearchHeroShell({
  activeTab,
  initialQuery,
}: SearchHeroShellProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = getTranslations(lang);
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const target = activeTab === "company" ? "/search" : "/person";
    const trimmed = query.trim();
    router.push(trimmed ? `${target}?q=${encodeURIComponent(trimmed)}` : target);
  };

  const label =
    activeTab === "company"
      ? t.search.companyInputLabel
      : t.search.personInputLabel;
  const placeholder =
    activeTab === "company"
      ? t.search.companyPlaceholder
      : t.search.personPlaceholder;
  const infoTitle =
    activeTab === "company"
      ? t.search.companyInfoTitle
      : t.search.personInfoTitle;
  const infoBody =
    activeTab === "company"
      ? t.search.companyInfoBody
      : t.search.personInfoBody;

  return (
    <section
      className="relative bg-cover bg-center"
      style={{ backgroundImage: `url(${siteConfig.heroBgSrc})` }}
    >
      {/* Navy Overlay */}
      <div className="bg-primary/80 py-14 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          {/* Tabs */}
          <div className="flex flex-wrap gap-1 mb-5">
            <Link
              href="/search"
              className={`px-5 py-2.5 text-sm font-semibold rounded-t transition-colors ${
                activeTab === "company"
                  ? "bg-card text-primary"
                  : "bg-primary/60 text-primary-foreground hover:bg-nav-hover"
              }`}
            >
              {t.search.companyTab}
            </Link>
            <Link
              href="/person"
              className={`px-5 py-2.5 text-sm font-semibold rounded-t transition-colors ${
                activeTab === "person"
                  ? "bg-card text-primary"
                  : "bg-primary/60 text-primary-foreground hover:bg-nav-hover"
              }`}
            >
              {t.search.personTab}
            </Link>
            <Link
              href="/cases"
              className="px-5 py-2.5 text-sm font-semibold rounded-t bg-primary/60 text-primary-foreground hover:bg-nav-hover transition-colors"
            >
              {t.search.caseTab}
            </Link>
          </div>

          {/* Search Card */}
          <div className="bg-card rounded-sm shadow-md p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block text-sm font-semibold text-foreground">
                {label}
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={placeholder}
                    className="reg-input pl-10!"
                  />
                </div>
                <button type="submit" className="reg-btn-yellow shrink-0">
                  <Search className="w-4 h-4" />
                  {t.search.searchBtn}
                </button>
              </div>
            </form>

            <div className="mt-6 pt-5 border-t border-border flex items-start justify-between gap-4">
              <div>
                <h1 className="text-lg font-bold text-primary mb-1.5">
                  {infoTitle}
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {infoBody}
                </p>
              </div>
              <div className="hidden sm:flex w-12 h-12 rounded-full border-2 border-primary items-center justify-center shrink-0 text-primary">
                {activeTab === "company" ? (
                  <Building2 className="w-6 h-6" />
                ) : (
                  <Users className="w-6 h-6" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
