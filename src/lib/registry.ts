import {
  DEMO_BOARD_MEMBERS,
  DEMO_CASES,
  DEMO_COMPANIES,
  DEMO_NOTICES,
  DEMO_SHAREHOLDERS,
} from "./demo-data";
import { getSupabaseEnv } from "./supabase/env";
import { createSupabasePublicClient } from "./supabase/server";
import type {
  BoardMemberRecord,
  CaseRecord,
  CompanyDetailData,
  CompanyRecord,
  OperationalNoticeRecord,
  PersonSearchMatch,
  ShareholderRecord,
} from "@/types/registry";

export async function searchCompanies(rawQuery: string): Promise<{
  demoMode: boolean;
  results: CompanyRecord[];
}> {
  const q = rawQuery.trim();
  const { isConfigured } = getSupabaseEnv();

  if (!isConfigured) {
    if (!q) {
      return { demoMode: true, results: DEMO_COMPANIES };
    }
    const lower = q.toLowerCase();
    const compact = lower.replace(/[-\s]/g, "");
    const results = DEMO_COMPANIES.filter(
      (c) =>
        c.name.toLowerCase().includes(lower) ||
        c.org_number.toLowerCase().includes(lower) ||
        c.org_number.replace(/[-\s]/g, "").toLowerCase().includes(compact)
    );
    return { demoMode: true, results };
  }

  const client = createSupabasePublicClient();
  if (!client) return { demoMode: false, results: [] };

  let query = client
    .from("companies")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(50);

  if (q) {
    const safe = q.replace(/[%_]/g, "");
    query = query.or(`name.ilike.%${safe}%,org_number.ilike.%${safe}%`);
  }

  const { data } = await query;
  return { demoMode: false, results: (data ?? []) as CompanyRecord[] };
}

export async function searchPeople(rawQuery: string): Promise<{
  demoMode: boolean;
  results: PersonSearchMatch[];
}> {
  const q = rawQuery.trim();
  const { isConfigured } = getSupabaseEnv();

  if (!isConfigured) {
    const lower = q.toLowerCase();
    const companyMap = new Map(DEMO_COMPANIES.map((c) => [c.id, c]));
    const matches: PersonSearchMatch[] = [];

    for (const bm of DEMO_BOARD_MEMBERS) {
      if (!q || bm.full_name.toLowerCase().includes(lower)) {
        const comp = companyMap.get(bm.company_id);
        if (comp) {
          matches.push({
            id: bm.id,
            name: bm.full_name,
            match_type: "board_member",
            role_or_share: bm.role,
            company_id: comp.id,
            company_name: comp.name,
            org_number: comp.org_number,
            registered_office: comp.registered_office,
          });
        }
      }
    }

    for (const sh of DEMO_SHAREHOLDERS) {
      if (!q || sh.name.toLowerCase().includes(lower)) {
        const comp = companyMap.get(sh.company_id);
        if (comp) {
          matches.push({
            id: sh.id,
            name: sh.name,
            match_type: "shareholder",
            role_or_share:
              sh.ownership_percent !== null
                ? `Shareholder (${sh.ownership_percent}%)`
                : "Shareholder",
            company_id: comp.id,
            company_name: comp.name,
            org_number: comp.org_number,
            registered_office: comp.registered_office,
          });
        }
      }
    }

    return { demoMode: true, results: matches };
  }

  const client = createSupabasePublicClient();
  if (!client) return { demoMode: false, results: [] };

  const safe = q.replace(/[%_]/g, "");

  let bmQuery = client
    .from("board_members")
    .select(
      "id, full_name, role, company_id, companies(id, name, org_number, registered_office)"
    )
    .limit(40);
  if (safe) bmQuery = bmQuery.ilike("full_name", `%${safe}%`);

  let shQuery = client
    .from("shareholders")
    .select(
      "id, name, ownership_percent, company_id, companies(id, name, org_number, registered_office)"
    )
    .limit(40);
  if (safe) shQuery = shQuery.ilike("name", `%${safe}%`);

  const [{ data: bms }, { data: shs }] = await Promise.all([bmQuery, shQuery]);
  const matches: PersonSearchMatch[] = [];

  for (const row of bms ?? []) {
    const comp = Array.isArray(row.companies)
      ? row.companies[0]
      : row.companies;
    if (comp) {
      matches.push({
        id: row.id,
        name: row.full_name,
        match_type: "board_member",
        role_or_share: row.role,
        company_id: comp.id,
        company_name: comp.name,
        org_number: comp.org_number,
        registered_office: comp.registered_office,
      });
    }
  }

  for (const row of shs ?? []) {
    const comp = Array.isArray(row.companies)
      ? row.companies[0]
      : row.companies;
    if (comp) {
      matches.push({
        id: row.id,
        name: row.name,
        match_type: "shareholder",
        role_or_share:
          row.ownership_percent !== null
            ? `Shareholder (${row.ownership_percent}%)`
            : "Shareholder",
        company_id: comp.id,
        company_name: comp.name,
        org_number: comp.org_number,
        registered_office: comp.registered_office,
      });
    }
  }

  return { demoMode: false, results: matches };
}

export async function searchCases(rawQuery: string): Promise<{
  demoMode: boolean;
  results: CaseRecord[];
}> {
  const q = rawQuery.trim();
  const { isConfigured } = getSupabaseEnv();

  if (!isConfigured) {
    if (!q) return { demoMode: true, results: DEMO_CASES };
    const lower = q.toLowerCase();
    const results = DEMO_CASES.filter(
      (cs) =>
        cs.case_number.toLowerCase().includes(lower) ||
        (cs.org_number ?? "").toLowerCase().includes(lower) ||
        cs.company_name.toLowerCase().includes(lower) ||
        cs.case_type.toLowerCase().includes(lower)
    );
    return { demoMode: true, results };
  }

  const client = createSupabasePublicClient();
  if (!client) return { demoMode: false, results: [] };

  let query = client
    .from("cases")
    .select("*")
    .order("submitted_date", { ascending: false })
    .limit(50);

  if (q) {
    const safe = q.replace(/[%_]/g, "");
    query = query.or(
      `case_number.ilike.%${safe}%,org_number.ilike.%${safe}%,company_name.ilike.%${safe}%`
    );
  }

  const { data } = await query;
  return { demoMode: false, results: (data ?? []) as CaseRecord[] };
}

export async function getCompanyDetail(idOrOrg: string): Promise<{
  demoMode: boolean;
  data: CompanyDetailData | null;
}> {
  const key = decodeURIComponent(idOrOrg).trim();
  const { isConfigured } = getSupabaseEnv();

  if (!isConfigured) {
    const comp = DEMO_COMPANIES.find(
      (c) =>
        c.id === key || c.org_number.toLowerCase() === key.toLowerCase()
    );
    if (!comp) return { demoMode: true, data: null };
    return {
      demoMode: true,
      data: {
        company: comp,
        boardMembers: DEMO_BOARD_MEMBERS.filter(
          (b) => b.company_id === comp.id
        ),
        shareholders: DEMO_SHAREHOLDERS.filter(
          (s) => s.company_id === comp.id
        ),
        cases: DEMO_CASES.filter((cs) => cs.company_id === comp.id),
      },
    };
  }

  const client = createSupabasePublicClient();
  if (!client) return { demoMode: false, data: null };

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      key
    );

  const { data: compRow } = await client
    .from("companies")
    .select("*")
    .eq(isUuid ? "id" : "org_number", key)
    .maybeSingle();

  if (!compRow) {
    return { demoMode: false, data: null };
  }

  const company = compRow as CompanyRecord;
  const [{ data: bms }, { data: shs }, { data: caseRows }] = await Promise.all([
    client
      .from("board_members")
      .select("*")
      .eq("company_id", company.id)
      .order("created_at", { ascending: true }),
    client
      .from("shareholders")
      .select("*")
      .eq("company_id", company.id)
      .order("ownership_percent", { ascending: false }),
    client
      .from("cases")
      .select("*")
      .eq("company_id", company.id)
      .order("submitted_date", { ascending: false }),
  ]);

  return {
    demoMode: false,
    data: {
      company,
      boardMembers: (bms ?? []) as BoardMemberRecord[],
      shareholders: (shs ?? []) as ShareholderRecord[],
      cases: (caseRows ?? []) as CaseRecord[],
    },
  };
}

export async function getCaseDetail(idOrNumber: string): Promise<{
  demoMode: boolean;
  data: CaseRecord | null;
}> {
  const key = decodeURIComponent(idOrNumber).trim();
  const { isConfigured } = getSupabaseEnv();

  if (!isConfigured) {
    const found = DEMO_CASES.find(
      (cs) =>
        cs.id === key || cs.case_number.toLowerCase() === key.toLowerCase()
    );
    return { demoMode: true, data: found ?? null };
  }

  const client = createSupabasePublicClient();
  if (!client) return { demoMode: false, data: null };

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      key
    );

  const { data } = await client
    .from("cases")
    .select("*")
    .eq(isUuid ? "id" : "case_number", key)
    .maybeSingle();

  return { demoMode: false, data: (data as CaseRecord) ?? null };
}

export async function getOperationalNotices(): Promise<{
  demoMode: boolean;
  notices: OperationalNoticeRecord[];
}> {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { demoMode: true, notices: DEMO_NOTICES };
  }

  const client = createSupabasePublicClient();
  if (!client) return { demoMode: false, notices: [] };

  const { data } = await client
    .from("operational_notices")
    .select("*")
    .order("notice_date", { ascending: false });

  return {
    demoMode: false,
    notices: (data ?? []) as OperationalNoticeRecord[],
  };
}
