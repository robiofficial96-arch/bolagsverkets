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

  const title_en = String(body.title_en ?? "").trim();
  const title_sv = String(body.title_sv ?? "").trim() || title_en;
  const description_en = String(body.description_en ?? "").trim();
  const description_sv =
    String(body.description_sv ?? "").trim() || description_en;
  const categoryRaw = String(body.category ?? "ended").trim();
  const category = ["ongoing", "upcoming", "ended"].includes(categoryRaw)
    ? categoryRaw
    : "ended";
  const notice_date = String(body.notice_date ?? "").trim();

  if (!title_en || !description_en || !/^\d{4}-\d{2}-\d{2}$/.test(notice_date)) {
    return NextResponse.json(
      { error: "Title, description, and valid notice date are required." },
      { status: 400 }
    );
  }

  const { data: created, error } = await ctx.db
    .from("operational_notices")
    .insert({
      title_en,
      title_sv,
      description_en,
      description_sv,
      category,
      notice_date,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ notice: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const ctx = await requireAdminContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing notice id." }, { status: 400 });
  }

  const { error } = await ctx.db
    .from("operational_notices")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
