"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type { CaseRecord, CompanyRecord } from "@/types/registry";

interface CaseModalProps {
  open: boolean;
  editing: CaseRecord | null;
  companies: CompanyRecord[];
  onClose: () => void;
  onSaved: (caseItem: CaseRecord, isEdit: boolean) => void;
}

export function CaseModal({
  open,
  editing,
  companies,
  onClose,
  onSaved,
}: CaseModalProps) {
  if (!open) return null;

  return (
    <CaseModalDialog
      key={editing ? editing.id : "new-case"}
      editing={editing}
      companies={companies}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function generateCaseNumber() {
  return `${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 899999)}`;
}

function CaseModalDialog({
  editing,
  companies,
  onClose,
  onSaved,
}: Omit<CaseModalProps, "open">) {
  const [caseNumber, setCaseNumber] = useState(
    () => editing?.case_number ?? generateCaseNumber()
  );
  const [companyId, setCompanyId] = useState(editing?.company_id ?? "");
  const [orgNumber, setOrgNumber] = useState(editing?.org_number ?? "");
  const [companyName, setCompanyName] = useState(editing?.company_name ?? "");
  const [caseType, setCaseType] = useState(
    editing?.case_type ?? "Change of Board of Directors"
  );
  const [status, setStatus] = useState<CaseRecord["status"]>(
    editing?.status ?? "In Progress"
  );
  const [submittedDate, setSubmittedDate] = useState(
    editing?.submitted_date ?? new Date().toISOString().slice(0, 10)
  );
  const [decisionDate, setDecisionDate] = useState(
    editing?.decision_date ?? ""
  );
  const [summary, setSummary] = useState(editing?.summary ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectCompany = (id: string) => {
    setCompanyId(id);
    const match = companies.find((c) => c.id === id);
    if (match) {
      setCompanyName(match.name);
      setOrgNumber(match.org_number);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const url = editing
        ? `/api/admin/cases/${editing.id}`
        : "/api/admin/cases";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          case_number: caseNumber,
          company_id: companyId || null,
          org_number: orgNumber,
          company_name: companyName,
          case_type: caseType,
          status,
          submitted_date: submittedDate,
          decision_date: decisionDate || null,
          summary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save case.");
        setSaving(false);
        return;
      }
      onSaved(data.caseItem as CaseRecord, Boolean(editing));
      setSaving(false);
      onClose();
    } catch {
      setError("Network error while saving case.");
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
    >
      <div className="bg-card rounded-sm border border-border shadow-lg w-full max-w-xl my-8 overflow-hidden">
        <div className="h-1.5 bg-primary" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-bold text-primary">
            {editing ? "Edit Case" : "Create Case"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-muted-foreground hover:bg-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded bg-destructive/10 border border-destructive/30 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Case Number *
              </label>
              <input
                type="text"
                value={caseNumber}
                onChange={(e) => setCaseNumber(e.target.value)}
                className="reg-input py-2! font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Status *
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as CaseRecord["status"])
                }
                className="reg-input py-2!"
              >
                <option value="Received">Received</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Supplement Requested">
                  Supplement Requested
                </option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Link Existing Company (Optional)
              </label>
              <select
                value={companyId}
                onChange={(e) => handleSelectCompany(e.target.value)}
                className="reg-input py-2!"
              >
                <option value="">— Manual entry / unlinked —</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.org_number})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Company Name *
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="reg-input py-2!"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Organization Number
              </label>
              <input
                type="text"
                value={orgNumber}
                onChange={(e) => setOrgNumber(e.target.value)}
                className="reg-input py-2! font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Case Type *
              </label>
              <input
                type="text"
                value={caseType}
                onChange={(e) => setCaseType(e.target.value)}
                className="reg-input py-2!"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Submitted Date *
              </label>
              <input
                type="date"
                value={submittedDate}
                onChange={(e) => setSubmittedDate(e.target.value)}
                className="reg-input py-2!"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Decision Date
              </label>
              <input
                type="date"
                value={decisionDate}
                onChange={(e) => setDecisionDate(e.target.value)}
                className="reg-input py-2!"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Summary
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="reg-input py-2!"
            />
          </div>

          <div className="pt-4 border-t border-border flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded border border-border hover:bg-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="reg-btn-navy text-sm! py-2! px-5!"
            >
              {saving ? "Saving..." : editing ? "Save Case" : "Create Case"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
