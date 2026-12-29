import { InfoPageShell } from "@/components/InfoPageShell";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const [settings, lang] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
  ]);
  const t = getTranslations(lang);

  return (
    <InfoPageShell
      settings={settings}
      lang={lang}
      crumbs={[{ label: t.pages.termsTitle }]}
      title={t.pages.termsTitle}
    >
      <p>
        {lang === "sv"
          ? `Dessa villkor gäller för användning av ${settings.brand_name} söktjänst för företagsinformation. Tjänsten tillhandahålls dygnet runt med reservation för planerat tekniskt underhåll.`
          : `These terms govern access to the ${settings.brand_name} company information lookup service. The portal operates continuously, subject to scheduled maintenance windows.`}
      </p>
      <p>
        {lang === "sv"
          ? "Automatiserad massnedladdning eller obehörig ändring av data är inte tillåten."
          : "Automated bulk scraping or unauthorized alteration of registry records is prohibited."}
      </p>
    </InfoPageShell>
  );
}
