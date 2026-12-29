import { siteConfig } from "@/config/site";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import type { PortalSettings } from "@/types/registry";

export const DEFAULT_PORTAL_SETTINGS: PortalSettings = {
  id: "default",
  brand_name: siteConfig.brandName,
  subtitle_en: siteConfig.subtitleEn,
  subtitle_sv: siteConfig.subtitleSv,
  header_logo_url: siteConfig.logoSrc,
  footer_logo_url: siteConfig.footerLogoSrc,
  contact_phone: siteConfig.contactPhone,
  contact_email: siteConfig.contactEmail,
  contact_address: siteConfig.contactAddress,
  contact_city: siteConfig.contactCity,
};

export function validateLogoSource(raw: unknown): {
  value: string | null;
  error?: string;
} {
  if (raw === null || raw === undefined) {
    return { value: null };
  }

  const trimmed = String(raw).trim();
  if (!trimmed) {
    return { value: null };
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { value: trimmed };
  }

  if (/^https?:\/\/.+/i.test(trimmed)) {
    return { value: trimmed };
  }

  if (
    /^data:image\/(png|jpeg|jpg|webp|svg\+xml|x-icon);base64,[A-Za-z0-9+/=]+$/i.test(
      trimmed
    )
  ) {
    if (trimmed.length > 750_000) {
      return {
        value: null,
        error: "Uploaded logo must be under 500 KB.",
      };
    }
    return { value: trimmed };
  }

  return {
    value: null,
    error:
      "Invalid logo format. Upload PNG/SVG/JPG/WebP or enter an https:// or / image path.",
  };
}

export async function getPortalSettings(): Promise<PortalSettings> {
  const client = createSupabasePublicClient();
  if (!client) {
    return DEFAULT_PORTAL_SETTINGS;
  }

  try {
    const { data, error } = await client
      .from("portal_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_PORTAL_SETTINGS;
    }

    return {
      id: data.id ?? "default",
      brand_name: data.brand_name?.trim() || siteConfig.brandName,
      subtitle_en: data.subtitle_en?.trim() || siteConfig.subtitleEn,
      subtitle_sv: data.subtitle_sv?.trim() || siteConfig.subtitleSv,
      header_logo_url: data.header_logo_url?.trim() || siteConfig.logoSrc,
      footer_logo_url:
        data.footer_logo_url?.trim() || siteConfig.footerLogoSrc,
      contact_phone: data.contact_phone?.trim() || siteConfig.contactPhone,
      contact_email: data.contact_email?.trim() || siteConfig.contactEmail,
      contact_address:
        data.contact_address?.trim() || siteConfig.contactAddress,
      contact_city: data.contact_city?.trim() || siteConfig.contactCity,
      updated_at: data.updated_at,
    };
  } catch {
    return DEFAULT_PORTAL_SETTINGS;
  }
}
