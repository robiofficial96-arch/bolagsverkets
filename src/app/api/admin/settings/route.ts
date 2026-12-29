import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { requireAdminContext } from "@/lib/admin-db";
import { getPortalSettings, validateLogoSource } from "@/lib/settings";

export async function GET() {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  const settings = await getPortalSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const headerLogo = validateLogoSource(body.header_logo_url);
  if (headerLogo.error) {
    return NextResponse.json({ error: headerLogo.error }, { status: 400 });
  }

  const footerLogo = validateLogoSource(body.footer_logo_url);
  if (footerLogo.error) {
    return NextResponse.json({ error: footerLogo.error }, { status: 400 });
  }

  const payload = {
    id: "default",
    brand_name: String(body.brand_name ?? "").trim() || siteConfig.brandName,
    subtitle_en:
      String(body.subtitle_en ?? "").trim() || siteConfig.subtitleEn,
    subtitle_sv:
      String(body.subtitle_sv ?? "").trim() || siteConfig.subtitleSv,
    header_logo_url: headerLogo.value,
    footer_logo_url: footerLogo.value,
    contact_phone:
      String(body.contact_phone ?? "").trim() || siteConfig.contactPhone,
    contact_email:
      String(body.contact_email ?? "").trim() || siteConfig.contactEmail,
    contact_address:
      String(body.contact_address ?? "").trim() || siteConfig.contactAddress,
    contact_city:
      String(body.contact_city ?? "").trim() || siteConfig.contactCity,
  };

  const { data: updated, error } = await ctx.db
    .from("portal_settings")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    settings: {
      ...updated,
      header_logo_url: updated.header_logo_url || siteConfig.logoSrc,
      footer_logo_url: updated.footer_logo_url || siteConfig.footerLogoSrc,
    },
  });
}
