import Link from "next/link";
import {
  BarChart3,
  Briefcase,
  Building2,
  FileText,
  Users,
} from "lucide-react";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, lang] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
  ]);
  const t = getTranslations(lang);

  const topCategories = [
    {
      href: "/search",
      title: t.categories.companyTitle,
      desc: t.categories.companyDesc,
      Icon: Building2,
    },
    {
      href: "/person",
      title: t.categories.personTitle,
      desc: t.categories.personDesc,
      Icon: Users,
    },
    {
      href: "/cases",
      title: t.categories.caseTitle,
      desc: t.categories.caseDesc,
      Icon: FileText,
    },
    {
      href: "/search",
      title: t.categories.otherTitle,
      desc: t.categories.otherDesc,
      Icon: Briefcase,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PortalHeader settings={settings} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h1 className="text-2xl sm:text-3xl font-bold text-primary text-center mb-10">
          {t.homeQuestion}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {topCategories.map(({ href, title, desc, Icon }) => (
            <Link
              key={title}
              href={href}
              className="group bg-card rounded-sm shadow-sm border border-border p-6 flex items-start justify-between gap-4 hover:shadow-md hover:border-primary/40 transition-all"
            >
              <div>
                <h2 className="text-lg font-bold text-primary underline underline-offset-4 decoration-primary/60 group-hover:decoration-primary mb-2">
                  {title}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {desc}
                </p>
              </div>
              <div className="w-11 h-11 rounded-full border-2 border-primary flex items-center justify-center shrink-0 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <Icon className="w-5 h-5" />
              </div>
            </Link>
          ))}
        </div>

        {/* Full-Width 5th Card: Statistics */}
        <Link
          href="/search"
          className="group mt-5 bg-card rounded-sm shadow-sm border border-border p-6 flex items-start justify-between gap-4 hover:shadow-md hover:border-primary/40 transition-all"
        >
          <div>
            <h2 className="text-lg font-bold text-primary underline underline-offset-4 decoration-primary/60 group-hover:decoration-primary mb-2">
              {t.categories.statsTitle}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t.categories.statsDesc}
            </p>
          </div>
          <div className="w-11 h-11 rounded-full border-2 border-primary flex items-center justify-center shrink-0 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
            <BarChart3 className="w-5 h-5" />
          </div>
        </Link>
      </main>

      <PortalFooter settings={settings} />
    </div>
  );
}
