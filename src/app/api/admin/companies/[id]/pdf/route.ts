import { NextResponse } from "next/server";
import { requireAdminContext } from "@/lib/admin-db";
import { generateCombinedCompanyPdf } from "@/lib/company-package-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseOptionalNumber(raw: string | null): number | null {
  if (raw === null || raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  const { id } = await context.params;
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
      .eq("id", id)
      .maybeSingle(),
    ctx.db
      .from("board_members")
      .select("full_name, role, residence, appointed_date")
      .eq("company_id", id)
      .order("created_at", { ascending: true }),
    ctx.db
      .from("shareholders")
      .select("name, ownership_percent")
      .eq("company_id", id)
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

  const pdfBytes = await generateCombinedCompanyPdf({
    companyName: company.name,
    orgNumber: company.org_number,
    registrationDate: company.registration_date ?? undefined,
    shareCapital: company.share_capital ?? null,
    signatoryPower: company.signatory_power ?? null,
    boardMembers: members,
    partners,
    accountingStandard: url.searchParams.get("accounting_standard"),
    managementAuthorityText: url.searchParams.get("management_authority"),
    confidentialityYears: url.searchParams.get("confidentiality_years"),
    watermark: watermarkText?.trim()
      ? {
          text: watermarkText,
          size: watermarkSize,
          opacity: watermarkOpacity,
          angle: watermarkAngle,
        }
      : null,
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
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
