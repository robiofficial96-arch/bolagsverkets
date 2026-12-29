import { InfoPageShell } from "@/components/InfoPageShell";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AccessibilityPage() {
  const [settings, lang] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
  ]);
  const t = getTranslations(lang);

  return (
    <InfoPageShell
      settings={settings}
      lang={lang}
      crumbs={[{ label: t.pages.accessibilityTitle }]}
      title={t.pages.accessibilityTitle}
    >
      <p>
        {lang === "sv"
          ? `${settings.brand_name} strävar efter att denna webbplats ska uppfylla kraven på digital tillgänglighet (WCAG 2.1 AA) med tydlig kontrast, tangentbordsnavigering och semantisk struktur.`
          : `${settings.brand_name} is committed to maintaining digital accessibility in line with WCAG 2.1 Level AA guidelines, including high-contrast typography, keyboard-accessible controls, and semantic landmarks.`}
      </p>
      <p>
        {lang === "sv"
          ? `Upplever du tillgänglighetsproblem kan du kontakta oss på ${settings.contact_email}.`
          : `If you encounter any accessibility barriers while using this service, please contact ${settings.contact_email}.`}
      </p>
    </InfoPageShell>
  );
}
