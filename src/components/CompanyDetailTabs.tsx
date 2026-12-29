"use client";

import { useState } from "react";
import Link from "next/link";
import type {
  BoardMemberRecord,
  CaseRecord,
  CompanyRecord,
  Language,
  ShareholderRecord,
} from "@/types/registry";
import { getTranslations } from "@/config/i18n";

interface CompanyDetailTabsProps {
  lang: Language;
  company: CompanyRecord;
  boardMembers: BoardMemberRecord[];
  shareholders: ShareholderRecord[];
  cases: CaseRecord[];
}

export function CompanyDetailTabs({
  lang,
  company,
  boardMembers,
  shareholders,
  cases,
}: CompanyDetailTabsProps) {
  const [activeTab, setActiveTab] = useState<"info" | "board">("info");
  const t = getTranslations(lang);

  const infoTabLabel =
    lang === "sv" ? "Företagsinformation" : "Company Information";
  const boardTabLabel =
    lang === "sv" ? "Styrelse / Befattningshavare" : "Board Members / Officers";

  const fullAddress = [
    company.address,
    company.postal_code,
    company.city,
  ]
    .filter(Boolean)
    .join(" ");

  const infoRows: Array<{ label: string; value: string | null }> = [
    {
      label: lang === "sv" ? "Företagsnamn" : "Company name",
      value: company.name,
    },
    {
      label: t.companyDetail.orgNumber,
      value: company.org_number,
    },
    {
      label: t.companyDetail.companyForm,
      value: company.company_form,
    },
    {
      label: t.companyDetail.status,
      value: company.status,
    },
    {
      label: t.companyDetail.registrationDate,
      value: company.registration_date,
    },
    {
      label: t.companyDetail.address,
      value: fullAddress || company.registered_office,
    },
    {
      label: lang === "sv" ? "Kommun" : "Municipality",
      value: company.municipality || company.city || company.registered_office,
    },
    {
      label: lang === "sv" ? "Län" : "County",
      value: company.county || company.registered_office,
    },
    ...(company.share_capital
      ? [{ label: t.companyDetail.shareCapital, value: company.share_capital }]
      : []),
    ...(company.sni_code
      ? [{ label: t.companyDetail.sniCode, value: company.sni_code }]
      : []),
    ...(company.fiscal_year
      ? [{ label: t.companyDetail.fiscalYear, value: company.fiscal_year }]
      : []),
    ...(company.signatory_power
      ? [
          {
            label: t.companyDetail.signatoryPower,
            value: company.signatory_power,
          },
        ]
      : []),
    ...(company.business_activity
      ? [
          {
            label: t.companyDetail.businessActivity,
            value: company.business_activity,
          },
        ]
      : []),
    ...(company.latest_update_note
      ? [
          {
            label: t.companyDetail.latestUpdate,
            value: company.latest_update_note,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Underline Tabs matching reference UI */}
      <div className="border-b border-border flex gap-6">
        <button
          type="button"
          onClick={() => setActiveTab("info")}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === "info"
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {infoTabLabel}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("board")}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === "board"
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {boardTabLabel}
        </button>
      </div>

      {activeTab === "info" ? (
        <div className="space-y-6">
          {/* Company Information Table Card */}
          <div className="bg-card rounded-sm border border-border overflow-hidden">
            <div className="px-5 py-3 bg-muted/60 border-b border-border">
              <h2 className="text-sm font-bold text-foreground">
                {infoTabLabel}
              </h2>
            </div>
            <div className="divide-y divide-border">
              {infoRows.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-1 sm:grid-cols-3 text-sm"
                >
                  <div className="px-5 py-3 text-muted-foreground sm:border-r border-border">
                    {row.label}
                  </div>
                  <div className="px-5 py-3 sm:col-span-2 text-foreground font-medium">
                    {row.value || "—"}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Shareholders Card */}
          <div className="bg-card rounded-sm border border-border overflow-hidden">
            <div className="px-5 py-3 bg-muted/60 border-b border-border">
              <h2 className="text-sm font-bold text-foreground">
                {t.companyDetail.shareholders}
              </h2>
            </div>
            {shareholders.length === 0 ? (
              <p className="px-5 py-4 text-sm text-muted-foreground">
                {t.companyDetail.noShareholders}
              </p>
            ) : (
              <div className="divide-y divide-border">
                {shareholders.map((sh) => (
                  <div
                    key={sh.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span className="font-medium text-foreground">
                      {sh.name}
                    </span>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {sh.shares_count !== null && (
                        <span>
                          {sh.shares_count} {t.companyDetail.shares}
                        </span>
                      )}
                      {sh.ownership_percent !== null && (
                        <span className="px-2 py-0.5 rounded bg-muted font-medium text-foreground">
                          {sh.ownership_percent}%
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Related Cases Card if any */}
          {cases.length > 0 && (
            <div className="bg-card rounded-sm border border-border overflow-hidden">
              <div className="px-5 py-3 bg-muted/60 border-b border-border">
                <h2 className="text-sm font-bold text-foreground">
                  {t.companyDetail.relatedCases}
                </h2>
              </div>
              <div className="divide-y divide-border">
                {cases.map((cs) => (
                  <Link
                    key={cs.id}
                    href={`/case/${encodeURIComponent(cs.id)}`}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-muted/40 transition-colors text-sm"
                  >
                    <div>
                      <span className="font-bold text-primary">
                        {cs.case_number}
                      </span>{" "}
                      &mdash; {cs.case_type}
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded bg-muted font-medium">
                      {cs.status}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Board Members / Officers Card */
        <div className="bg-card rounded-sm border border-border overflow-hidden">
          <div className="px-5 py-3 bg-muted/60 border-b border-border">
            <h2 className="text-sm font-bold text-foreground">
              {boardTabLabel}
            </h2>
          </div>
          {boardMembers.length === 0 ? (
            <p className="px-5 py-4 text-sm text-muted-foreground">
              {t.companyDetail.noBoardMembers}
            </p>
          ) : (
            <div className="divide-y divide-border">
              {boardMembers.map((bm) => (
                <div
                  key={bm.id}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <span className="font-bold text-foreground">
                    {bm.full_name}
                  </span>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="px-2 py-0.5 rounded bg-muted text-foreground font-medium">
                      {bm.role}
                    </span>
                    {bm.residence && <span>{bm.residence}</span>}
                    {bm.appointed_date && <span>{bm.appointed_date}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
