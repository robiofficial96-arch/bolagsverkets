"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  ExternalLink,
  FileDown,
  FileText,
  Image as ImageIcon,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  Wrench,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  BoardMemberRecord,
  CaseRecord,
  CompanyRecord,
  OperationalNoticeRecord,
  PortalSettings,
  ShareholderRecord,
} from "@/types/registry";
import { BrandingSettingsPanel } from "./BrandingSettingsPanel";
import { CaseModal } from "./CaseModal";
import { CompanyModal } from "./CompanyModal";
import { CompanyPeopleModal } from "./CompanyPeopleModal";
import { PdfOptionsModal } from "./PdfOptionsModal";

interface AdminDashboardClientProps {
  adminEmail: string;
  initialCompanies: CompanyRecord[];
  initialMembers: BoardMemberRecord[];
  initialShareholders: ShareholderRecord[];
  initialCases: CaseRecord[];
  initialNotices: OperationalNoticeRecord[];
  initialSettings: PortalSettings;
}

export function AdminDashboardClient({
  adminEmail,
  initialCompanies,
  initialMembers,
  initialShareholders,
  initialCases,
  initialNotices,
  initialSettings,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [companies, setCompanies] = useState<CompanyRecord[]>(initialCompanies);
  const [members, setMembers] = useState<BoardMemberRecord[]>(initialMembers);
  const [shareholders, setShareholders] =
    useState<ShareholderRecord[]>(initialShareholders);
  const [cases, setCases] = useState<CaseRecord[]>(initialCases);
  const [notices, setNotices] =
    useState<OperationalNoticeRecord[]>(initialNotices);
  const [settings, setSettings] = useState<PortalSettings>(initialSettings);

  const [activeTab, setActiveTab] = useState<
    "companies" | "cases" | "notices" | "branding"
  >("companies");
  const [search, setSearch] = useState("");
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyRecord | null>(
    null
  );
  const [peopleCompany, setPeopleCompany] = useState<CompanyRecord | null>(
    null
  );
  const [pdfCompany, setPdfCompany] = useState<CompanyRecord | null>(null);
  const [caseModalOpen, setCaseModalOpen] = useState(false);
  const [editingCase, setEditingCase] = useState<CaseRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Quick add notice state
  const [noticeTitleEn, setNoticeTitleEn] = useState("");
  const [noticeTitleSv, setNoticeTitleSv] = useState("");
  const [noticeDescEn, setNoticeDescEn] = useState("");
  const [noticeDescSv, setNoticeDescSv] = useState("");
  const [noticeCategory, setNoticeCategory] = useState<
    "ongoing" | "upcoming" | "ended"
  >("ended");
  const [noticeDate, setNoticeDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.org_number.toLowerCase().includes(q) ||
        c.registered_office.toLowerCase().includes(q)
    );
  }, [companies, search]);

  const handleDeleteCompany = async (comp: CompanyRecord) => {
    if (!window.confirm(`Delete ${comp.name} (${comp.org_number})?`)) return;
    const res = await fetch(`/api/admin/companies/${comp.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCompanies((prev) => prev.filter((c) => c.id !== comp.id));
      setMembers((prev) => prev.filter((m) => m.company_id !== comp.id));
      setShareholders((prev) => prev.filter((s) => s.company_id !== comp.id));
      showToast(`Deleted ${comp.name}`);
    }
  };

  const handleDeleteCase = async (cs: CaseRecord) => {
    if (!window.confirm(`Delete case ${cs.case_number}?`)) return;
    const res = await fetch(`/api/admin/cases/${cs.id}`, { method: "DELETE" });
    if (res.ok) {
      setCases((prev) => prev.filter((item) => item.id !== cs.id));
      showToast(`Deleted case ${cs.case_number}`);
    }
  };

  const handleAddNotice = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title_en: noticeTitleEn,
        title_sv: noticeTitleSv || noticeTitleEn,
        description_en: noticeDescEn,
        description_sv: noticeDescSv || noticeDescEn,
        category: noticeCategory,
        notice_date: noticeDate,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setNotices((prev) => [data.notice as OperationalNoticeRecord, ...prev]);
      setNoticeTitleEn("");
      setNoticeTitleSv("");
      setNoticeDescEn("");
      setNoticeDescSv("");
      showToast("Operational notice published");
    }
  };

  const handleDeleteNotice = async (id: string) => {
    const res = await fetch(`/api/admin/notices?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotices((prev) => prev.filter((n) => n.id !== id));
      showToast("Notice deleted");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="bg-primary text-primary-foreground">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={settings.header_logo_url || siteConfig.logoSrc}
              alt={settings.brand_name}
              width={28}
              height={28}
              className="w-7 h-7 object-contain"
            />
            <div>
              <span className="font-bold text-base sm:text-lg block leading-tight">
                {settings.brand_name}
              </span>
              <span className="text-xs text-primary-foreground/75">
                Admin Registry Management
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline text-xs px-2.5 py-1 rounded bg-nav-hover">
              {adminEmail}
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm px-3 py-1.5 rounded bg-nav-hover hover:opacity-90"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Site
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="reg-btn-yellow text-xs! sm:text-sm! py-1.5! px-3!"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded bg-primary text-primary-foreground text-sm font-semibold shadow-lg">
            {toast}
          </div>
        )}

        {/* Stats */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-card rounded-sm border border-border p-5">
            <span className="text-xs uppercase font-semibold text-muted-foreground">
              Total Companies
            </span>
            <span className="block mt-1.5 text-2xl font-bold text-primary">
              {companies.length}
            </span>
          </div>
          <div className="bg-card rounded-sm border border-border p-5">
            <span className="text-xs uppercase font-semibold text-muted-foreground">
              Active Companies
            </span>
            <span className="block mt-1.5 text-2xl font-bold text-emerald-700">
              {companies.filter((c) => c.status === "Active").length}
            </span>
          </div>
          <div className="bg-card rounded-sm border border-border p-5">
            <span className="text-xs uppercase font-semibold text-muted-foreground">
              People / Share Links
            </span>
            <span className="block mt-1.5 text-2xl font-bold text-primary">
              {members.length + shareholders.length}
            </span>
          </div>
          <div className="bg-card rounded-sm border border-border p-5">
            <span className="text-xs uppercase font-semibold text-muted-foreground">
              Registered Cases
            </span>
            <span className="block mt-1.5 text-2xl font-bold text-primary">
              {cases.length}
            </span>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("companies")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded cursor-pointer ${
                activeTab === "companies"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border hover:bg-muted"
              }`}
            >
              <Building2 className="w-4 h-4" />
              Companies ({companies.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("cases")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded cursor-pointer ${
                activeTab === "cases"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border hover:bg-muted"
              }`}
            >
              <FileText className="w-4 h-4" />
              Cases ({cases.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("notices")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded cursor-pointer ${
                activeTab === "notices"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border hover:bg-muted"
              }`}
            >
              <Wrench className="w-4 h-4" />
              Operational Notices ({notices.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("branding")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded cursor-pointer ${
                activeTab === "branding"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border hover:bg-muted"
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              Branding &amp; Logos
            </button>
          </div>

          {activeTab === "companies" && (
            <button
              type="button"
              onClick={() => {
                setEditingCompany(null);
                setCompanyModalOpen(true);
              }}
              className="reg-btn-yellow text-sm! py-2! px-4!"
            >
              <Plus className="w-4 h-4" />
              Add Company
            </button>
          )}
          {activeTab === "cases" && (
            <button
              type="button"
              onClick={() => {
                setEditingCase(null);
                setCaseModalOpen(true);
              }}
              className="reg-btn-yellow text-sm! py-2! px-4!"
            >
              <Plus className="w-4 h-4" />
              Add Case
            </button>
          )}
        </div>

        {/* Companies Tab */}
        {activeTab === "companies" && (
          <div className="space-y-4">
            <div className="bg-card rounded-sm border border-border p-3.5">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter companies by name, org number, or office..."
                  className="reg-input py-1.5! pl-9! text-sm!"
                />
              </div>
            </div>

            <div className="bg-card rounded-sm border border-border overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-muted text-xs uppercase text-muted-foreground">
                    <th className="py-3 px-4">Org. Number</th>
                    <th className="py-3 px-4">Company Name</th>
                    <th className="py-3 px-4">Form &amp; Office</th>
                    <th className="py-3 px-4">People</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCompanies.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-muted-foreground"
                      >
                        No companies yet. Click <strong>Add Company</strong> to
                        create one.
                      </td>
                    </tr>
                  ) : (
                    filteredCompanies.map((comp) => {
                      const bmCount = members.filter(
                        (m) => m.company_id === comp.id
                      ).length;
                      const shCount = shareholders.filter(
                        (s) => s.company_id === comp.id
                      ).length;
                      return (
                        <tr key={comp.id} className="border-t border-border">
                          <td className="py-3 px-4 font-mono font-semibold whitespace-nowrap">
                            {comp.org_number}
                          </td>
                          <td className="py-3 px-4 font-semibold text-primary">
                            {comp.name}
                          </td>
                          <td className="py-3 px-4 text-xs text-muted-foreground">
                            <div>{comp.company_form}</div>
                            <div>{comp.registered_office}</div>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => setPeopleCompany(comp)}
                              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-muted hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                            >
                              <Users className="w-3.5 h-3.5" />
                              {bmCount} Board / {shCount} Owners
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-xs px-2 py-0.5 rounded bg-muted font-medium">
                              {comp.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setPdfCompany(comp)}
                                className="p-1.5 rounded text-muted-foreground hover:text-primary hover:bg-muted cursor-pointer"
                                title="Download Complete PDF (7 pages) & Watermark"
                              >
                                <FileDown className="w-4 h-4" />
                              </button>
                              <Link
                                href={`/company/${encodeURIComponent(comp.id)}`}
                                target="_blank"
                                className="p-1.5 rounded text-muted-foreground hover:text-primary hover:bg-muted"
                                title="View public profile"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCompany(comp);
                                  setCompanyModalOpen(true);
                                }}
                                className="p-1.5 rounded text-muted-foreground hover:text-primary hover:bg-muted cursor-pointer"
                                title="Edit company"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCompany(comp)}
                                className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                                title="Delete company"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Cases Tab */}
        {activeTab === "cases" && (
          <div className="bg-card rounded-sm border border-border overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-muted text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-4">Case Number</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {cases.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-muted-foreground"
                    >
                      No cases recorded yet.
                    </td>
                  </tr>
                ) : (
                  cases.map((cs) => (
                    <tr key={cs.id} className="border-t border-border">
                      <td className="py-3 px-4 font-mono font-semibold">
                        {cs.case_number}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{cs.company_name}</div>
                        {cs.org_number && (
                          <div className="text-xs font-mono text-muted-foreground">
                            {cs.org_number}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">{cs.case_type}</td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {cs.submitted_date}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs px-2 py-0.5 rounded bg-muted font-medium">
                          {cs.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/case/${encodeURIComponent(cs.id)}`}
                            target="_blank"
                            className="p-1.5 rounded text-muted-foreground hover:text-primary hover:bg-muted"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCase(cs);
                              setCaseModalOpen(true);
                            }}
                            className="p-1.5 rounded text-muted-foreground hover:text-primary hover:bg-muted cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCase(cs)}
                            className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Operational Notices Tab */}
        {activeTab === "notices" && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddNotice}
              className="bg-card rounded-sm border border-border p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-primary">
                Add Operational Notice
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={noticeTitleEn}
                  onChange={(e) => setNoticeTitleEn(e.target.value)}
                  placeholder="Title (English) *"
                  className="reg-input py-2!"
                  required
                />
                <input
                  type="text"
                  value={noticeTitleSv}
                  onChange={(e) => setNoticeTitleSv(e.target.value)}
                  placeholder="Title (Swedish)"
                  className="reg-input py-2!"
                />
                <input
                  type="text"
                  value={noticeDescEn}
                  onChange={(e) => setNoticeDescEn(e.target.value)}
                  placeholder="Description (English) *"
                  className="reg-input py-2!"
                  required
                />
                <input
                  type="text"
                  value={noticeDescSv}
                  onChange={(e) => setNoticeDescSv(e.target.value)}
                  placeholder="Description (Swedish)"
                  className="reg-input py-2!"
                />
                <select
                  value={noticeCategory}
                  onChange={(e) =>
                    setNoticeCategory(
                      e.target.value as "ongoing" | "upcoming" | "ended"
                    )
                  }
                  className="reg-input py-2!"
                >
                  <option value="ongoing">Ongoing</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="ended">Ended</option>
                </select>
                <input
                  type="date"
                  value={noticeDate}
                  onChange={(e) => setNoticeDate(e.target.value)}
                  className="reg-input py-2!"
                  required
                />
              </div>
              <button
                type="submit"
                className="reg-btn-navy text-sm! py-2! px-4!"
              >
                <Plus className="w-4 h-4" />
                Publish Notice
              </button>
            </form>

            <div className="bg-card rounded-sm border border-border divide-y divide-border">
              {notices.map((n) => (
                <div
                  key={n.id}
                  className="p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{n.title_en}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-muted uppercase">
                        {n.category}
                      </span>
                      <span className="text-xs font-mono text-muted-foreground">
                        {n.notice_date}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {n.description_en}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteNotice(n.id)}
                    className="p-1.5 rounded text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Branding & Logos Tab */}
        {activeTab === "branding" && (
          <BrandingSettingsPanel
            initialSettings={settings}
            onUpdated={(updated) => {
              setSettings(updated);
              showToast("Branding & logos saved!");
              router.refresh();
            }}
          />
        )}
      </main>

      <CompanyModal
        open={companyModalOpen}
        editing={editingCompany}
        onClose={() => {
          setCompanyModalOpen(false);
          setEditingCompany(null);
        }}
        onSaved={(saved, isEdit) => {
          setCompanies((prev) =>
            isEdit
              ? prev.map((c) => (c.id === saved.id ? saved : c))
              : [saved, ...prev]
          );
          showToast(isEdit ? `Updated ${saved.name}` : `Added ${saved.name}`);
        }}
      />

      <CompanyPeopleModal
        company={peopleCompany}
        members={members}
        shareholders={shareholders}
        onClose={() => setPeopleCompany(null)}
        onMemberAdded={(m) => {
          setMembers((prev) => [...prev, m]);
          showToast("Added board member");
        }}
        onMemberDeleted={(id) => {
          setMembers((prev) => prev.filter((m) => m.id !== id));
          showToast("Removed board member");
        }}
        onShareholderAdded={(s) => {
          setShareholders((prev) => [...prev, s]);
          showToast("Added shareholder");
        }}
        onShareholderDeleted={(id) => {
          setShareholders((prev) => prev.filter((s) => s.id !== id));
          showToast("Removed shareholder");
        }}
      />

      <CaseModal
        open={caseModalOpen}
        editing={editingCase}
        companies={companies}
        onClose={() => {
          setCaseModalOpen(false);
          setEditingCase(null);
        }}
        onSaved={(saved, isEdit) => {
          setCases((prev) =>
            isEdit
              ? prev.map((c) => (c.id === saved.id ? saved : c))
              : [saved, ...prev]
          );
          showToast(
            isEdit
              ? `Updated case ${saved.case_number}`
              : `Created case ${saved.case_number}`
          );
        }}
      />

      <PdfOptionsModal
        company={pdfCompany}
        onClose={() => setPdfCompany(null)}
      />
    </div>
  );
}
