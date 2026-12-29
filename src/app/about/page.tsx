import Link from "next/link";
import { InfoPageShell } from "@/components/InfoPageShell";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const [settings, lang] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
  ]);
  const t = getTranslations(lang);

  return (
    <InfoPageShell
      settings={settings}
      lang={lang}
      crumbs={[{ label: t.pages.aboutTitle }]}
      title={t.pages.aboutTitle}
    >
      <p>
        {lang === "sv"
          ? `${settings.brand_name} tillhandahåller digital sökning av företagsinformation, styrelseuppdrag, ägaruppgifter och ärendestatus.`
          : `${settings.brand_name} provides public lookup access to registered company records, board and management assignments, ownership structures, and ongoing registry cases.`}
      </p>
      <h2 className="text-lg font-bold text-primary pt-2">
        {lang === "sv" ? "Tillgänglig information" : "Available information"}
      </h2>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          {lang === "sv"
            ? "Grunduppgifter: organisationsnummer, företagsform, status och registreringsdatum."
            : "Core registration records: organization number, legal form, status, and registration date."}
        </li>
        <li>
          {lang === "sv"
            ? "Ledning och ägare: styrelseledamöter, verkställande direktör och registrerade aktieägare."
            : "Governance & ownership: board members, managing directors, and shareholders."}
        </li>
        <li>
          {lang === "sv"
            ? "Ärendestatus: handläggning av registreringar och årsredovisningar."
            : "Case status: current processing state for submitted filings and annual reports."}
        </li>
      </ul>
      <p className="pt-2">
        <Link href="/operational-problems" className="text-primary underline">
          {t.pages.opsTitle} &rarr;
        </Link>
      </p>
    </InfoPageShell>
  );
}
