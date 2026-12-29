import { NextResponse } from "next/server";
import { requireAdminContext, validateCompanyInput } from "@/lib/admin-db";

export async function GET() {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  const [{ data: companies, error }, { data: members }, { data: shareholders }] =
    await Promise.all([
      ctx.db
        .from("companies")
        .select("*")
        .order("updated_at", { ascending: false }),
      ctx.db
        .from("board_members")
        .select("*")
        .order("created_at", { ascending: true }),
      ctx.db
        .from("shareholders")
        .select("*")
        .order("ownership_percent", { ascending: false }),
    ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    companies: companies ?? [],
    boardMembers: members ?? [],
    shareholders: shareholders ?? [],
  });
}

export async function POST(request: Request) {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = validateCompanyInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { data: created, error } = await ctx.db
    .from("companies")
    .insert(parsed.data)
    .select("*")
    .single();

  if (error) {
    const isDuplicate = error.code === "23505";
    return NextResponse.json(
      {
        error: isDuplicate
          ? `Company "${parsed.data.org_number}" already exists.`
          : error.message,
      },
      { status: isDuplicate ? 409 : 500 }
    );
  }

  return NextResponse.json({ company: created }, { status: 201 });
}
