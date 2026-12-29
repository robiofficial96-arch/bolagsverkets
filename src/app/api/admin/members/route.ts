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
  const full_name = String(body.full_name ?? "").trim();
  const role = String(body.role ?? "").trim();
  const appointed_date =
    typeof body.appointed_date === "string" && body.appointed_date.trim()
      ? body.appointed_date.trim()
      : null;
  const residence =
    typeof body.residence === "string" && body.residence.trim()
      ? body.residence.trim()
      : null;

  if (!company_id || !full_name || !role) {
    return NextResponse.json(
      { error: "Company, full name, and role are required." },
      { status: 400 }
    );
  }

  const { data: created, error } = await ctx.db
    .from("board_members")
    .insert({ company_id, full_name, role, appointed_date, residence })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ member: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing member id." }, { status: 400 });
  }

  const { error } = await ctx.db.from("board_members").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
