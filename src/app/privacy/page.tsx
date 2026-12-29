import { InfoPageShell } from "@/components/InfoPageShell";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const [settings, lang] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
  ]);
  const t = getTranslations(lang);

  return (
    <InfoPageShell
      settings={settings}
      lang={lang}
      crumbs={[{ label: t.pages.privacyTitle }]}
      title={t.pages.privacyTitle}
    >
      <p>
        {lang === "sv"
          ? `${settings.brand_name} behandlar registeruppgifter i enlighet med gällande dataskyddsbestämmelser (GDPR). Uppgifter som visas i söktjänsten är kopplade till registrerade företag, styrelseuppdrag och aktieägare.`
          : `${settings.brand_name} processes registry data in accordance with applicable data protection regulations (GDPR). Public lookup entries display business registration details, board assignments, and shareholder records maintained for transparency.`}
      </p>
      <p>
        {lang === "sv"
          ? `Frågor om personuppgifter kan skickas till ${settings.contact_email}.`
          : `Questions regarding personal data processing may be directed to ${settings.contact_email}.`}
      </p>
    </InfoPageShell>
  );
}
