import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "./auth";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "./supabase/server";

export async function getAdminDbClient() {
  const serviceClient = createSupabaseServiceClient();
  if (serviceClient) return serviceClient;
  return await createSupabaseServerClient();
}

export async function requireAdminContext() {
  const auth = await getAuthenticatedAdmin();
  if (!auth.configured) {
    return {
      errorResponse: NextResponse.json(
        { error: "Supabase environment variables are not configured." },
        { status: 503 }
      ),
    };
  }
  if (!auth.user || !auth.isAdmin) {
    return {
      errorResponse: NextResponse.json(
        { error: auth.reason ?? "Unauthorized." },
        { status: auth.user ? 403 : 401 }
      ),
    };
  }
  const db = await getAdminDbClient();
  if (!db) {
    return {
      errorResponse: NextResponse.json(
        { error: "Database client unavailable." },
        { status: 500 }
      ),
    };
  }
  return { auth, db };
}

function cleanOptional(val: unknown): string | null {
  const s = typeof val === "string" ? val.trim() : "";
  return s.length > 0 ? s : null;
}

export function validateCompanyInput(body: Record<string, unknown>) {
  const org_number = String(body.org_number ?? "").trim().toUpperCase();
  const name = String(body.name ?? "").trim();
  const company_form = String(body.company_form ?? "Aktiebolag").trim();
  const status = String(body.status ?? "Active").trim();
  const registration_date = String(body.registration_date ?? "").trim();
  const registered_office = String(body.registered_office ?? "").trim();

  if (!org_number) return { error: "Organization number is required." };
  if (!name) return { error: "Company name is required." };
  if (!registration_date || !/^\d{4}-\d{2}-\d{2}$/.test(registration_date)) {
    return { error: "Valid registration date (YYYY-MM-DD) is required." };
  }
  if (!registered_office) return { error: "Registered office is required." };

  const validStatuses = new Set([
    "Active",
    "Dissolved",
    "In Liquidation",
    "Deregistered",
  ]);

  return {
    data: {
      org_number,
      name,
      company_form: company_form || "Aktiebolag",
      status: validStatuses.has(status) ? status : "Active",
      registration_date,
      registered_office,
      municipality: cleanOptional(body.municipality),
      county: cleanOptional(body.county),
      address: cleanOptional(body.address),
      postal_code: cleanOptional(body.postal_code),
      city: cleanOptional(body.city),
      business_activity: cleanOptional(body.business_activity),
      sni_code: cleanOptional(body.sni_code),
      share_capital: cleanOptional(body.share_capital),
      signatory_power: cleanOptional(body.signatory_power),
      fiscal_year: cleanOptional(body.fiscal_year),
      latest_update_note: cleanOptional(body.latest_update_note),
    },
  };
}

export function validateCaseInput(body: Record<string, unknown>) {
  const case_number = String(body.case_number ?? "").trim().toUpperCase();
  const company_name = String(body.company_name ?? "").trim();
  const case_type = String(body.case_type ?? "").trim();
  const status = String(body.status ?? "In Progress").trim();
  const submitted_date = String(body.submitted_date ?? "").trim();
  const decisionRaw = cleanOptional(body.decision_date);

  if (!case_number) return { error: "Case number is required." };
  if (!company_name) return { error: "Company name is required." };
  if (!case_type) return { error: "Case type is required." };
  if (!submitted_date || !/^\d{4}-\d{2}-\d{2}$/.test(submitted_date)) {
    return { error: "Valid submitted date (YYYY-MM-DD) is required." };
  }
  if (decisionRaw && !/^\d{4}-\d{2}-\d{2}$/.test(decisionRaw)) {
    return { error: "Decision date must be YYYY-MM-DD." };
  }

  const validStatuses = new Set([
    "Received",
    "In Progress",
    "Completed",
    "Rejected",
    "Supplement Requested",
  ]);

  return {
    data: {
      case_number,
      company_id: cleanOptional(body.company_id),
      org_number: cleanOptional(body.org_number),
      company_name,
      case_type,
      status: validStatuses.has(status) ? status : "In Progress",
      submitted_date,
      decision_date: decisionRaw,
      summary: cleanOptional(body.summary),
    },
  };
}
