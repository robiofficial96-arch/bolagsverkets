import { InfoPageShell } from "@/components/InfoPageShell";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { getOperationalNotices } from "@/lib/registry";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function OperationalProblemsPage() {
  const [settings, lang, noticeRes] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
    getOperationalNotices(),
  ]);
  const t = getTranslations(lang);

  const ongoing = noticeRes.notices.filter((n) => n.category === "ongoing");
  const upcoming = noticeRes.notices.filter((n) => n.category === "upcoming");
  const ended = noticeRes.notices.filter((n) => n.category === "ended");

  const sections = [
    { title: t.pages.opsOngoing, items: ongoing },
    { title: t.pages.opsUpcoming, items: upcoming },
    { title: t.pages.opsEnded, items: ended },
  ];

  return (
    <InfoPageShell
      settings={settings}
      lang={lang}
      crumbs={[{ label: t.pages.opsTitle }]}
      title={t.pages.opsTitle}
    >
      {sections.map((section) => (
        <div key={section.title} className="space-y-2.5 pt-2">
          <h2 className="text-base font-bold text-primary">{section.title}</h2>
          {section.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.pages.none}</p>
          ) : (
            <div className="space-y-2.5">
              {section.items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded bg-background border border-border"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-foreground">
                      {lang === "sv" ? item.title_sv : item.title_en}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">
                      {item.notice_date}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {lang === "sv" ? item.description_sv : item.description_en}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </InfoPageShell>
  );
}
