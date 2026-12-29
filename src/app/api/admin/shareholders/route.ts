import { NextResponse } from "next/server";
import { requireAdminContext } from "@/lib/admin-db";

export async function POST(request: Request) {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const company_id = String(body.company_id ?? "").trim();
  const name = String(body.name ?? "").trim();
  const holder_type =
    body.holder_type === "Organization" ? "Organization" : "Person";
  const shares_count =
    body.shares_count !== "" && body.shares_count !== undefined && body.shares_count !== null
      ? Number(body.shares_count)
      : null;
  const ownership_percent =
    body.ownership_percent !== "" &&
    body.ownership_percent !== undefined &&
    body.ownership_percent !== null
      ? Number(body.ownership_percent)
      : null;
  const voting_percent =
    body.voting_percent !== "" &&
    body.voting_percent !== undefined &&
    body.voting_percent !== null
      ? Number(body.voting_percent)
      : null;

  if (!company_id || !name) {
    return NextResponse.json(
      { error: "Company and shareholder name are required." },
      { status: 400 }
    );
  }

  const { data: created, error } = await ctx.db
    .from("shareholders")
    .insert({
      company_id,
      name,
      holder_type,
      shares_count: Number.isFinite(shares_count) ? shares_count : null,
      ownership_percent: Number.isFinite(ownership_percent)
        ? ownership_percent
        : null,
      voting_percent: Number.isFinite(voting_percent) ? voting_percent : null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ shareholder: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Missing shareholder id." },
      { status: 400 }
    );
  }

  const { error } = await ctx.db.from("shareholders").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
