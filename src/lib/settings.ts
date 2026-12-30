import { siteConfig } from "@/config/site";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import {
  DEFAULT_PDF_WATERMARK_SETTINGS,
  MAX_WATERMARK_DATA_URL_LENGTH,
  isValidWatermarkImageDataUrl,
  normalizePdfWatermarkSettings,
} from "@/lib/watermark-utils";
import type { PdfWatermarkSettings, PortalSettings } from "@/types/registry";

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
      .select(
        "id, brand_name, subtitle_en, subtitle_sv, header_logo_url, footer_logo_url, contact_phone, contact_email, contact_address, contact_city, updated_at"
      )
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

type PortalSettingsDbClient = NonNullable<
  ReturnType<typeof createSupabasePublicClient>
>;

export async function getPdfWatermarkSettings(
  dbClient?: PortalSettingsDbClient | null
): Promise<PdfWatermarkSettings> {
  const client = dbClient ?? createSupabasePublicClient();
  if (!client) {
    return { ...DEFAULT_PDF_WATERMARK_SETTINGS };
  }

  try {
    const { data, error } = await client
      .from("portal_settings")
      .select("*")
      .in("id", ["default", "pdf_watermark"]);

    if (error || !data || data.length === 0) {
      return { ...DEFAULT_PDF_WATERMARK_SETTINGS };
    }

    const defaultRow = data.find((r) => r.id === "default") as
      | Record<string, unknown>
      | undefined;
    if (defaultRow?.pdf_watermark && typeof defaultRow.pdf_watermark === "object") {
      return normalizePdfWatermarkSettings(defaultRow.pdf_watermark);
    }

    const fallbackRow = data.find((r) => r.id === "pdf_watermark") as
      | Record<string, unknown>
      | undefined;
    if (fallbackRow) {
      let parsedMeta: Record<string, unknown> = {};
      if (typeof fallbackRow.subtitle_en === "string") {
        try {
          const parsed = JSON.parse(fallbackRow.subtitle_en);
          if (parsed && typeof parsed === "object") {
            parsedMeta = parsed as Record<string, unknown>;
          }
        } catch {
          parsedMeta = {};
        }
      }
      return normalizePdfWatermarkSettings({
        ...parsedMeta,
        image_data_url:
          typeof fallbackRow.header_logo_url === "string"
            ? fallbackRow.header_logo_url
            : parsedMeta.image_data_url,
      });
    }

    return { ...DEFAULT_PDF_WATERMARK_SETTINGS };
  } catch {
    return { ...DEFAULT_PDF_WATERMARK_SETTINGS };
  }
}

export async function savePdfWatermarkSettings(
  db: PortalSettingsDbClient,
  rawInput: unknown
): Promise<{ settings?: PdfWatermarkSettings; error?: string }> {
  if (rawInput && typeof rawInput === "object") {
    const rawImg = (rawInput as Record<string, unknown>).image_data_url;
    if (typeof rawImg === "string" && rawImg.trim().length > 0) {
      const trimmed = rawImg.trim();
      if (trimmed.length > MAX_WATERMARK_DATA_URL_LENGTH) {
        return { error: "Watermark image is too large (max ~2 MB)." };
      }
      if (!isValidWatermarkImageDataUrl(trimmed)) {
        return { error: "Watermark image must be a PNG or JPG." };
      }
    }
  }

  const normalized = normalizePdfWatermarkSettings(rawInput);

  // Prefer the dedicated pdf_watermark JSONB column on the 'default' row.
  const { data: existingDefault } = await db
    .from("portal_settings")
    .select("id")
    .eq("id", "default")
    .maybeSingle();

  const writeRes = existingDefault
    ? await db
        .from("portal_settings")
        .update({ pdf_watermark: normalized })
        .eq("id", "default")
    : await db.from("portal_settings").upsert(
        {
          id: "default",
          brand_name: siteConfig.brandName,
          subtitle_en: siteConfig.subtitleEn,
          subtitle_sv: siteConfig.subtitleSv,
          contact_phone: siteConfig.contactPhone,
          contact_email: siteConfig.contactEmail,
          contact_address: siteConfig.contactAddress,
          contact_city: siteConfig.contactCity,
          pdf_watermark: normalized,
        },
        { onConflict: "id" }
      );

  if (!writeRes.error) {
    return { settings: normalized };
  }

  // Graceful fallback if the DB has not yet added the pdf_watermark column.
  const missingColumn =
    writeRes.error.code === "42703" ||
    writeRes.error.code === "PGRST204" ||
    /pdf_watermark/i.test(writeRes.error.message);

  if (!missingColumn) {
    return { error: writeRes.error.message };
  }

  const { image_data_url, ...meta } = normalized;
  const fallbackRes = await db.from("portal_settings").upsert(
    {
      id: "pdf_watermark",
      brand_name: "PDF Watermark Settings",
      subtitle_en: JSON.stringify(meta),
      subtitle_sv: "PDF Watermark",
      header_logo_url: image_data_url,
    },
    { onConflict: "id" }
  );

  if (fallbackRes.error) {
    return { error: fallbackRes.error.message };
  }

  return { settings: normalized };
}
