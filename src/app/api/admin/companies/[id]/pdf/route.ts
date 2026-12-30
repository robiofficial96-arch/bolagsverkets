import { NextResponse } from "next/server";
import { requireAdminContext } from "@/lib/admin-db";
import {
  generateCombinedCompanyPdf,
  type PdfWatermarkOptions,
} from "@/lib/company-package-pdf";
import {
  MAX_WATERMARK_DATA_URL_LENGTH,
  isValidWatermarkImageDataUrl,
} from "@/lib/watermark-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseOptionalNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

interface BuildPdfParams {
  id: string;
  inline: boolean;
  accountingStandard?: string | null;
  managementAuthorityText?: string | null;
  confidentialityYears?: string | null;
  watermark?: PdfWatermarkOptions | null;
}

async function buildCompanyPdfResponse(params: BuildPdfParams) {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  const [
    { data: company, error },
    { data: boardMembers },
    { data: shareholders },
  ] = await Promise.all([
    ctx.db
      .from("companies")
      .select(
        "id, name, org_number, registration_date, share_capital, signatory_power"
      )
      .eq("id", params.id)
      .maybeSingle(),
    ctx.db
      .from("board_members")
      .select("full_name, role, residence, appointed_date")
      .eq("company_id", params.id)
      .order("created_at", { ascending: true }),
    ctx.db
      .from("shareholders")
      .select("name, ownership_percent")
      .eq("company_id", params.id)
      .order("ownership_percent", { ascending: false }),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!company) {
    return NextResponse.json({ error: "Company not found." }, { status: 404 });
  }

  const shareMap = new Map<string, number>();
  for (const sh of shareholders ?? []) {
    if (sh.name && typeof sh.ownership_percent === "number") {
      shareMap.set(sh.name.trim().toLowerCase(), sh.ownership_percent);
    }
  }

  const members = boardMembers ?? [];
  const partners = members.map((bm) => ({
    full_name: bm.full_name,
    residence: bm.residence,
    ownership_percent: shareMap.get(bm.full_name.trim().toLowerCase()) ?? null,
  }));

  const pdfBytes = await generateCombinedCompanyPdf({
    companyName: company.name,
    orgNumber: company.org_number,
    registrationDate: company.registration_date ?? undefined,
    shareCapital: company.share_capital ?? null,
    signatoryPower: company.signatory_power ?? null,
    boardMembers: members,
    partners,
    accountingStandard: params.accountingStandard,
    managementAuthorityText: params.managementAuthorityText,
    confidentialityYears: params.confidentialityYears,
    watermark: params.watermark,
  });

  const safeOrg = String(company.org_number || company.id).replace(
    /[^A-Za-z0-9_-]/g,
    "_"
  );
  const filename = `bolagsverket-${safeOrg}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${params.inline ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const inline = url.searchParams.get("inline") === "1";

  const watermarkText = url.searchParams.get("watermark_text");
  const watermarkSize = parseOptionalNumber(
    url.searchParams.get("watermark_size")
  );
  const watermarkOpacity = parseOptionalNumber(
    url.searchParams.get("watermark_opacity")
  );
  const watermarkAngle = parseOptionalNumber(
    url.searchParams.get("watermark_angle")
  );

  const watermarkSkipFirst = url.searchParams.get("skip_first_page") !== "0";

  return buildCompanyPdfResponse({
    id,
    inline,
    accountingStandard: url.searchParams.get("accounting_standard"),
    managementAuthorityText: url.searchParams.get("management_authority"),
    confidentialityYears: url.searchParams.get("confidentiality_years"),
    watermark: watermarkText?.trim()
      ? {
          text: watermarkText,
          size: watermarkSize,
          opacity: watermarkOpacity,
          angle: watermarkAngle,
          skipFirstPage: watermarkSkipFirst,
        }
      : null,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const imageDataUrl =
    typeof body.watermark_image === "string"
      ? body.watermark_image.trim()
      : "";
  if (imageDataUrl && imageDataUrl.length > MAX_WATERMARK_DATA_URL_LENGTH) {
    return NextResponse.json(
      { error: "Watermark image is too large (max ~2 MB)." },
      { status: 413 }
    );
  }
  if (imageDataUrl && !isValidWatermarkImageDataUrl(imageDataUrl)) {
    return NextResponse.json(
      { error: "Watermark image must be a PNG or JPG." },
      { status: 400 }
    );
  }

  const watermarkText =
    typeof body.watermark_text === "string" ? body.watermark_text.trim() : "";

  const skipFirstPage =
    body.skip_first_page === undefined ? true : Boolean(body.skip_first_page);

  return buildCompanyPdfResponse({
    id,
    inline: Boolean(body.inline),
    accountingStandard:
      typeof body.accounting_standard === "string"
        ? body.accounting_standard
        : null,
    managementAuthorityText:
      typeof body.management_authority === "string"
        ? body.management_authority
        : null,
    confidentialityYears:
      typeof body.confidentiality_years === "string"
        ? body.confidentiality_years
        : null,
    watermark:
      imageDataUrl || watermarkText
        ? {
            imageDataUrl: imageDataUrl || null,
            text: watermarkText || null,
            size: parseOptionalNumber(body.watermark_size),
            opacity: parseOptionalNumber(body.watermark_opacity),
            angle: parseOptionalNumber(body.watermark_angle),
            skipFirstPage,
          }
        : null,
  });
}
