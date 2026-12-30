"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  FileDown,
  FileText,
  Image as ImageIcon,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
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
  PdfWatermarkSettings,
  PortalSettings,
  ShareholderRecord,
} from "@/types/registry";
import { BrandingSettingsPanel } from "./BrandingSettingsPanel";
import { CaseModal } from "./CaseModal";
import { CompanyFormView } from "./CompanyFormView";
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
  initialPdfWatermark: PdfWatermarkSettings;
}

type AdminTab = "companies" | "cases" | "notices" | "branding";

export function AdminDashboardClient({
  adminEmail,
  initialCompanies,
  initialMembers,
  initialShareholders,
  initialCases,
  initialNotices,
  initialSettings,
  initialPdfWatermark,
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
  const [pdfWatermark, setPdfWatermark] =
    useState<PdfWatermarkSettings>(initialPdfWatermark);

  const [activeTab, setActiveTab] = useState<AdminTab>("companies");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState("");

  // Full-screen company add/edit view state (replaces popup modal)
  const [companyFormOpen, setCompanyFormOpen] = useState(false);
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

  const openTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setCompanyFormOpen(false);
    setEditingCompany(null);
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

  const activeCount = useMemo(
    () => companies.filter((c) => c.status === "Active").length,
    [companies]
  );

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

  const navItems: Array<{
    id: AdminTab;
    label: string;
    count?: number;
    icon: typeof Building2;
  }> = [
    {
      id: "companies",
      label: "Companies",
      count: companies.length,
      icon: Building2,
    },
    { id: "cases", label: "Cases", count: cases.length, icon: FileText },
    {
      id: "notices",
      label: "Operational Notices",
      count: notices.length,
      icon: Wrench,
    },
    { id: "branding", label: "Settings & Watermark", icon: ImageIcon },
  ];

  const statusBadgeClass = (status: string) => {
    if (status === "Active" || status === "Completed") {
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    }
    if (status === "In Progress" || status === "Received") {
      return "bg-blue-50 text-blue-700 border border-blue-200";
    }
    if (status === "Rejected" || status === "Dissolved") {
      return "bg-red-50 text-red-700 border border-red-200";
    }
    return "bg-muted text-foreground border border-border";
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Left Sidebar (Desktop collapsible sticky, Mobile top bar) */}
      <aside
        className={`bg-primary text-primary-foreground lg:shrink-0 lg:sticky lg:top-0 lg:h-screen flex flex-col transition-all duration-200 ${
          sidebarCollapsed ? "lg:w-[76px]" : "lg:w-64"
        }`}
      >
        {/* Brand + Collapse Toggle */}
        <div
          className={`px-4 py-5 border-b border-white/10 flex items-center gap-2 ${
            sidebarCollapsed ? "lg:flex-col lg:justify-center" : "justify-between"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={settings.header_logo_url || siteConfig.logoSrc}
              alt={settings.brand_name}
              width={32}
              height={32}
              className="w-8 h-8 object-contain shrink-0"
            />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <span className="font-bold text-base block leading-tight truncate">
                  {settings.brand_name}
                </span>
                <span className="text-[11px] text-primary-foreground/70 block">
                  Admin Registry Panel
                </span>
              </div>
            )}
          </div>

          {/* Desktop Collapse / Expand Button */}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className="hidden lg:inline-flex items-center justify-center p-1.5 rounded-lg text-primary-foreground/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          {/* Mobile Logout Button (wrapped so .reg-btn-yellow never overrides lg:hidden) */}
          <div className="lg:hidden shrink-0">
            <button
              type="button"
              onClick={handleSignOut}
              className="reg-btn-yellow text-xs! py-1.5! px-2.5!"
              title={`Log Out (${adminEmail})`}
              aria-label="Log Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation Categories */}
        <nav className="p-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible lg:flex-1">
          {!sidebarCollapsed && (
            <span className="hidden lg:block px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-primary-foreground/50">
              Categories
            </span>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openTab(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`flex items-center rounded-lg text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  sidebarCollapsed
                    ? "px-3 py-2.5 lg:justify-center lg:px-0"
                    : "justify-between gap-2.5 px-3 py-2.5"
                } ${
                  active
                    ? "bg-accent text-primary shadow-sm"
                    : "text-primary-foreground/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className={sidebarCollapsed ? "lg:hidden" : ""}>
                    {item.label}
                  </span>
                </span>
                {typeof item.count === "number" && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                      sidebarCollapsed ? "lg:hidden" : ""
                    } ${
                      active
                        ? "bg-primary/15 text-primary"
                        : "bg-white/15 text-primary-foreground"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer (Desktop — Logout only) */}
        <div className="hidden lg:block p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleSignOut}
            title={`Log Out (${adminEmail})`}
            aria-label="Log Out"
            className={`w-full reg-btn-yellow text-xs! rounded-lg! ${
              sidebarCollapsed ? "py-2.5! px-0!" : "py-2.5! px-3!"
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Log Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold shadow-lg">
            {toast}
          </div>
        )}

        {/* Full-screen Add / Edit Company View (NO popup) */}
        {activeTab === "companies" && companyFormOpen ? (
          <CompanyFormView
            key={editingCompany ? editingCompany.id : "new-company"}
            editing={editingCompany}
            onCancel={() => {
              setCompanyFormOpen(false);
              setEditingCompany(null);
            }}
            onSaved={(saved, isEdit) => {
              setCompanies((prev) =>
                isEdit
                  ? prev.map((c) => (c.id === saved.id ? saved : c))
                  : [saved, ...prev]
              );
              showToast(
                isEdit ? `Updated ${saved.name}` : `Added ${saved.name}`
              );
            }}
            onOpenPdf={(company) => setPdfCompany(company)}
          />
        ) : (
          <>
            {/* Top Workspace Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-primary tracking-tight">
                  {activeTab === "companies" && "Companies"}
                  {activeTab === "cases" && "Cases"}
                  {activeTab === "notices" && "Operational Notices"}
                  {activeTab === "branding" && "Settings & Watermark"}
                </h1>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {activeTab === "companies" &&
                    "Manage registered companies, board members, shareholders, and generate watermarked 7-page PDFs."}
                  {activeTab === "cases" &&
                    "Track and update ongoing and completed registration cases."}
                  {activeTab === "notices" &&
                    "Publish maintenance and operational announcements in English and Swedish."}
                  {activeTab === "branding" &&
                    "Customize header/footer logos, site name, contact info, and saved default PDF watermark."}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <Link
                  href="/"
                  className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-border bg-card hover:bg-muted"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Public Site
                </Link>
                {activeTab === "companies" && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCompany(null);
                      setCompanyFormOpen(true);
                    }}
                    className="reg-btn-yellow text-sm! py-2.5! px-4! rounded-lg! inline-flex items-center gap-1.5"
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
                    className="reg-btn-yellow text-sm! py-2.5! px-4! rounded-lg! inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Add Case
                  </button>
                )}
              </div>
            </div>

            {/* Stats Row */}
            {activeTab !== "branding" && (
              <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-card rounded-xl border border-border shadow-xs p-5 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground">
                      Total Companies
                    </span>
                    <span className="block mt-1 text-2xl font-bold text-primary">
                      {companies.length}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-card rounded-xl border border-border shadow-xs p-5 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground">
                      Active Companies
                    </span>
                    <span className="block mt-1 text-2xl font-bold text-emerald-700">
                      {activeCount}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-card rounded-xl border border-border shadow-xs p-5 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground">
                      People / Share Links
                    </span>
                    <span className="block mt-1 text-2xl font-bold text-primary">
                      {members.length + shareholders.length}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-card rounded-xl border border-border shadow-xs p-5 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground">
                      Registered Cases
                    </span>
                    <span className="block mt-1 text-2xl font-bold text-primary">
                      {cases.length}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-accent/25 text-primary flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                </div>
              </section>
            )}

            {/* Companies Tab */}
            {activeTab === "companies" && (
              <div className="bg-card rounded-xl border border-border shadow-xs overflow-hidden">
                <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
                  <div className="relative w-full max-w-md">
                    <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter companies by name, org number, or office..."
                      className="reg-input py-2! pl-9! text-sm! rounded-lg!"
                    />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    Showing {filteredCompanies.length} of {companies.length}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-muted/60 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
                        <th className="py-3.5 px-5">Org. Number</th>
                        <th className="py-3.5 px-5">Company Name</th>
                        <th className="py-3.5 px-5">Form &amp; Office</th>
                        <th className="py-3.5 px-5">People</th>
                        <th className="py-3.5 px-5">Status</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredCompanies.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-12 text-center text-muted-foreground"
                          >
                            No companies yet. Click{" "}
                            <strong>Add Company</strong> to create one.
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
                            <tr
                              key={comp.id}
                              className="hover:bg-muted/25 transition-colors"
                            >
                              <td className="py-3.5 px-5 font-mono font-semibold whitespace-nowrap">
                                {comp.org_number}
                              </td>
                              <td className="py-3.5 px-5 font-semibold text-primary">
                                {comp.name}
                              </td>
                              <td className="py-3.5 px-5 text-xs text-muted-foreground">
                                <div className="font-medium text-foreground/85">
                                  {comp.company_form}
                                </div>
                                <div>{comp.registered_office}</div>
                              </td>
                              <td className="py-3.5 px-5">
                                <button
                                  type="button"
                                  onClick={() => setPeopleCompany(comp)}
                                  className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-muted hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                                >
                                  <Users className="w-3.5 h-3.5" />
                                  {bmCount} Board / {shCount} Owners
                                </button>
                              </td>
                              <td className="py-3.5 px-5">
                                <span
                                  className={`text-xs px-2.5 py-1 rounded-full font-semibold ${statusBadgeClass(comp.status)}`}
                                >
                                  {comp.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setPdfCompany(comp)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-primary/25 bg-primary/5 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer mr-1"
                                    title="Download 7-page PDF & Watermark"
                                  >
                                    <FileDown className="w-3.5 h-3.5" />
                                    PDF
                                  </button>
                                  <Link
                                    href={`/company/${encodeURIComponent(comp.id)}`}
                                    target="_blank"
                                    className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
                                    title="View public profile"
                                  >
                                    <ExternalLink className="w-4 h-4" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCompany(comp);
                                      setCompanyFormOpen(true);
                                    }}
                                    className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition-colors cursor-pointer"
                                    title="Edit company"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCompany(comp)}
                                    className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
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
              <div className="bg-card rounded-xl border border-border shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-muted/60 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border">
                        <th className="py-3.5 px-5">Case Number</th>
                        <th className="py-3.5 px-5">Company</th>
                        <th className="py-3.5 px-5">Type</th>
                        <th className="py-3.5 px-5">Submitted</th>
                        <th className="py-3.5 px-5">Status</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {cases.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-12 text-center text-muted-foreground"
                          >
                            No cases recorded yet.
                          </td>
                        </tr>
                      ) : (
                        cases.map((cs) => (
                          <tr
                            key={cs.id}
                            className="hover:bg-muted/25 transition-colors"
                          >
                            <td className="py-3.5 px-5 font-mono font-semibold">
                              {cs.case_number}
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="font-semibold text-primary">
                                {cs.company_name}
                              </div>
                              {cs.org_number && (
                                <div className="text-xs font-mono text-muted-foreground">
                                  {cs.org_number}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-5">{cs.case_type}</td>
                            <td className="py-3.5 px-5 text-muted-foreground">
                              {cs.submitted_date}
                            </td>
                            <td className="py-3.5 px-5">
                              <span
                                className={`text-xs px-2.5 py-1 rounded-full font-semibold ${statusBadgeClass(cs.status)}`}
                              >
                                {cs.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <Link
                                  href={`/case/${encodeURIComponent(cs.id)}`}
                                  target="_blank"
                                  className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCase(cs);
                                    setCaseModalOpen(true);
                                  }}
                                  className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCase(cs)}
                                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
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
              </div>
            )}

            {/* Operational Notices Tab */}
            {activeTab === "notices" && (
              <div className="space-y-6">
                <form
                  onSubmit={handleAddNotice}
                  className="bg-card rounded-xl border border-border shadow-xs p-6 space-y-4"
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
                      className="reg-input py-2! rounded-lg!"
                      required
                    />
                    <input
                      type="text"
                      value={noticeTitleSv}
                      onChange={(e) => setNoticeTitleSv(e.target.value)}
                      placeholder="Title (Swedish)"
                      className="reg-input py-2! rounded-lg!"
                    />
                    <input
                      type="text"
                      value={noticeDescEn}
                      onChange={(e) => setNoticeDescEn(e.target.value)}
                      placeholder="Description (English) *"
                      className="reg-input py-2! rounded-lg!"
                      required
                    />
                    <input
                      type="text"
                      value={noticeDescSv}
                      onChange={(e) => setNoticeDescSv(e.target.value)}
                      placeholder="Description (Swedish)"
                      className="reg-input py-2! rounded-lg!"
                    />
                    <select
                      value={noticeCategory}
                      onChange={(e) =>
                        setNoticeCategory(
                          e.target.value as "ongoing" | "upcoming" | "ended"
                        )
                      }
                      className="reg-input py-2! rounded-lg!"
                    >
                      <option value="ongoing">Ongoing</option>
                      <option value="upcoming">Upcoming</option>
                      <option value="ended">Ended</option>
                    </select>
                    <input
                      type="date"
                      value={noticeDate}
                      onChange={(e) => setNoticeDate(e.target.value)}
                      className="reg-input py-2! rounded-lg!"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="reg-btn-navy text-sm! py-2! px-4! rounded-lg! inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Publish Notice
                  </button>
                </form>

                <div className="bg-card rounded-xl border border-border shadow-xs divide-y divide-border overflow-hidden">
                  {notices.map((n) => (
                    <div
                      key={n.id}
                      className="p-5 flex items-center justify-between gap-4 hover:bg-muted/25 transition-colors"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-primary">
                            {n.title_en}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted font-semibold uppercase">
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
                        className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Branding, Settings & PDF Watermark Tab */}
            {activeTab === "branding" && (
              <BrandingSettingsPanel
                initialSettings={settings}
                initialPdfWatermark={pdfWatermark}
                onUpdated={(updatedSettings, updatedWatermark) => {
                  setSettings(updatedSettings);
                  setPdfWatermark(updatedWatermark);
                  showToast("Settings & watermark saved!");
                  router.refresh();
                }}
              />
            )}
          </>
        )}
      </main>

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
        initialWatermark={pdfWatermark}
        onWatermarkSaved={(wm) => setPdfWatermark(wm)}
        onClose={() => setPdfCompany(null)}
      />
    </div>
  );
}
