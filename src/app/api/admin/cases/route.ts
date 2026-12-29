import { NextResponse } from "next/server";
import { requireAdminContext, validateCaseInput } from "@/lib/admin-db";

export async function GET() {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  const { data, error } = await ctx.db
    .from("cases")
    .select("*")
    .order("submitted_date", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ cases: data ?? [] });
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

  const parsed = validateCaseInput(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { data: created, error } = await ctx.db
    .from("cases")
    .insert(parsed.data)
    .select("*")
    .single();

  if (error) {
    const isDuplicate = error.code === "23505";
    return NextResponse.json(
      {
        error: isDuplicate
          ? `Case "${parsed.data.case_number}" already exists.`
          : error.message,
      },
      { status: isDuplicate ? 409 : 500 }
    );
  }

  return NextResponse.json({ caseItem: created }, { status: 201 });
}
