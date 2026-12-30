import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getAdminDbClient } from "@/lib/admin-db";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getPdfWatermarkSettings, getPortalSettings } from "@/lib/settings";
import type {
  BoardMemberRecord,
  CaseRecord,
  CompanyRecord,
  OperationalNoticeRecord,
  ShareholderRecord,
} from "@/types/registry";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const auth = await getAuthenticatedAdmin();

  if (!auth.configured || !auth.user) {
    redirect("/login");
  }

  if (!auth.isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="bg-card rounded-sm border border-border shadow-md max-w-md w-full overflow-hidden">
          <div className="h-1.5 bg-destructive" />
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
            <h1 className="text-xl font-bold text-foreground">
              Admin Access Required
            </h1>
            <p className="text-sm text-muted-foreground">
              Signed in as <strong>{auth.user.email}</strong>, but this user is
              not in <code>public.admin_users</code>.
            </p>
            <p className="text-xs font-mono bg-muted p-3 rounded text-left overflow-x-auto">
              INSERT INTO public.admin_users (user_id, email, role)
              <br />
              VALUES (&apos;{auth.user.id}&apos;, &apos;{auth.user.email}
              &apos;, &apos;super_admin&apos;);
            </p>
            <Link href="/" className="reg-btn-navy inline-flex">
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [db, settings] = await Promise.all([
    getAdminDbClient(),
    getPortalSettings(),
  ]);
  const pdfWatermark = await getPdfWatermarkSettings(db);

  let companies: CompanyRecord[] = [];
  let members: BoardMemberRecord[] = [];
  let shareholders: ShareholderRecord[] = [];
  let cases: CaseRecord[] = [];
  let notices: OperationalNoticeRecord[] = [];

  if (db) {
    const [compRes, memRes, shRes, caseRes, notRes] = await Promise.all([
      db.from("companies").select("*").order("updated_at", { ascending: false }),
      db
        .from("board_members")
        .select("*")
        .order("created_at", { ascending: true }),
      db
        .from("shareholders")
        .select("*")
        .order("ownership_percent", { ascending: false }),
      db.from("cases").select("*").order("submitted_date", { ascending: false }),
      db
        .from("operational_notices")
        .select("*")
        .order("notice_date", { ascending: false }),
    ]);

    companies = (compRes.data ?? []) as CompanyRecord[];
    members = (memRes.data ?? []) as BoardMemberRecord[];
    shareholders = (shRes.data ?? []) as ShareholderRecord[];
    cases = (caseRes.data ?? []) as CaseRecord[];
    notices = (notRes.data ?? []) as OperationalNoticeRecord[];
  }

  return (
    <AdminDashboardClient
      adminEmail={auth.user.email ?? "Admin"}
      initialCompanies={companies}
      initialMembers={members}
      initialShareholders={shareholders}
      initialCases={cases}
      initialNotices={notices}
      initialSettings={settings}
      initialPdfWatermark={pdfWatermark}
    />
  );
}
