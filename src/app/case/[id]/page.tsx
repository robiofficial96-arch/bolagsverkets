import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { getTranslations } from "@/config/i18n";
import { getRequestLanguage } from "@/lib/language";
import { getCaseDetail } from "@/lib/registry";
import { getPortalSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function CaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [settings, lang, caseRes] = await Promise.all([
    getPortalSettings(),
    getRequestLanguage(),
    getCaseDetail(id),
  ]);
  const t = getTranslations(lang);
  const { demoMode, data } = caseRes;

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <PortalHeader settings={settings} />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-16">
          <div className="bg-card rounded-sm border border-border shadow-sm p-8 text-center space-y-4">
            <h1 className="text-2xl font-bold text-primary">
              {t.caseDetail.notFoundTitle}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t.caseDetail.notFoundDesc}
            </p>
            <Link
              href="/cases"
              className="reg-btn-yellow inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.caseDetail.backToSearch}
            </Link>
          </div>
        </main>
        <PortalFooter settings={settings} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PortalHeader settings={settings} />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/cases"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.caseDetail.backToSearch}
          </Link>
          {demoMode && (
            <span className="text-xs px-2.5 py-1 rounded bg-accent/25 text-foreground font-medium">
              Demo Preview
            </span>
          )}
        </div>

        <section className="bg-card rounded-sm border border-border shadow-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-border">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground mb-1">
                <FileText className="w-4 h-4 text-primary" />
                <span>{data.case_number}</span>
              </div>
              <h1 className="text-2xl font-bold text-primary">
                {data.case_type}
              </h1>
            </div>
            <span className="self-start sm:self-center text-xs font-bold px-3 py-1 rounded bg-muted text-foreground">
              {data.status}
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-6 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                {t.caseDetail.caseNumber}
              </dt>
              <dd className="font-mono font-medium">{data.case_number}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                {t.caseDetail.status}
              </dt>
              <dd className="font-medium">{data.status}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                {t.caseDetail.company}
              </dt>
              <dd className="font-medium">{data.company_name}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                {t.caseDetail.orgNumber}
              </dt>
              <dd className="font-mono font-medium">
                {data.org_number ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                {t.caseDetail.submittedDate}
              </dt>
              <dd className="font-medium">{data.submitted_date}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                {t.caseDetail.decisionDate}
              </dt>
              <dd className="font-medium">{data.decision_date ?? "—"}</dd>
            </div>
          </dl>

          {data.summary && (
            <div className="mt-6 pt-5 border-t border-border">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                {t.caseDetail.summary}
              </h2>
              <p className="text-sm leading-relaxed">{data.summary}</p>
            </div>
          )}

          {data.company_id && (
            <div className="mt-6 pt-5 border-t border-border">
              <Link
                href={`/company/${encodeURIComponent(data.company_id)}`}
                className="reg-btn-navy text-sm!"
              >
                {t.caseDetail.viewCompany}
              </Link>
            </div>
          )}
        </section>
      </main>

      <PortalFooter settings={settings} />
    </div>
  );
}
