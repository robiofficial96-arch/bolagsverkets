import { NextResponse } from "next/server";
import { requireAdminContext } from "@/lib/admin-db";
import { generatePartnershipAgreementPdf } from "@/lib/partnership-agreement-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
      .select("id, name, org_number, share_capital")
      .eq("id", id)
      .maybeSingle(),
    ctx.db
      .from("board_members")
      .select("full_name, residence")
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

  const partners = (boardMembers ?? []).map((bm) => ({
    full_name: bm.full_name,
    residence: bm.residence,
    ownership_percent: shareMap.get(bm.full_name.trim().toLowerCase()) ?? null,
  }));

  const url = new URL(request.url);
  const inline = url.searchParams.get("inline") === "1";
  const accountingStandard = url.searchParams.get("accounting_standard");
  const managementAuthorityText = url.searchParams.get("management_authority");
  const confidentialityYears = url.searchParams.get("confidentiality_years");

  const pdfBytes = await generatePartnershipAgreementPdf({
    companyName: company.name,
    orgNumber: company.org_number,
    shareCapital: company.share_capital ?? null,
    partners,
    accountingStandard,
    managementAuthorityText,
    confidentialityYears,
  });

  const safeOrg = String(company.org_number || company.id).replace(
    /[^A-Za-z0-9_-]/g,
    "_"
  );
  const filename = `partnership-agreement-${safeOrg}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
