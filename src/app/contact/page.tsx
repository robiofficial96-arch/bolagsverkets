import { Mail, MapPin, Phone } from "lucide-react";
import { InfoPageShell } from "@/components/InfoPageShell";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const [settings, lang] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
  ]);
  const t = getTranslations(lang);

  return (
    <InfoPageShell
      settings={settings}
      lang={lang}
      crumbs={[{ label: t.pages.contactTitle }]}
      title={t.pages.contactTitle}
    >
      <p>
        {lang === "sv"
          ? "Via denna webbplats kan du ta del av de senaste uppdateringarna som har registrerats i företagsregistret."
          : "Through this portal, you can view the latest updates registered in the company registry."}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <div className="p-4 rounded bg-background border border-border space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-primary">
            <Phone className="w-4 h-4" />
            <span>{lang === "sv" ? "Telefon" : "Phone"}</span>
          </div>
          <p className="text-sm">{settings.contact_phone}</p>
          <p className="text-xs text-muted-foreground">
            {lang === "sv" ? "Mån–Fre 09:00–16:00" : "Mon–Fri 09:00–16:00"}
          </p>
        </div>

        <div className="p-4 rounded bg-background border border-border space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-primary">
            <Mail className="w-4 h-4" />
            <span>{lang === "sv" ? "E-post" : "Email"}</span>
          </div>
          <p className="text-sm break-all">{settings.contact_email}</p>
        </div>

        <div className="p-4 rounded bg-background border border-border space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-primary">
            <MapPin className="w-4 h-4" />
            <span>{lang === "sv" ? "Postadress" : "Address"}</span>
          </div>
          <p className="text-sm">
            {settings.brand_name}
            <br />
            {settings.contact_address}
            <br />
            {settings.contact_city}
          </p>
        </div>
      </div>
    </InfoPageShell>
  );
}
