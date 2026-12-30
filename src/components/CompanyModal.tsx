"use client";

import { useState, type FormEvent } from "react";
import { FileDown, X } from "lucide-react";
import type { CompanyRecord, CompanyStatus } from "@/types/registry";

interface CompanyModalProps {
  open: boolean;
  editing: CompanyRecord | null;
  onClose: () => void;
  onSaved: (company: CompanyRecord, isEdit: boolean) => void;
}

export function CompanyModal({
  open,
  editing,
  onClose,
  onSaved,
}: CompanyModalProps) {
  if (!open) return null;

  return (
    <CompanyModalDialog
      key={editing ? editing.id : "new-company"}
      editing={editing}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function CompanyModalDialog({
  editing,
  onClose,
  onSaved,
}: Omit<CompanyModalProps, "open">) {
  const [orgNumber, setOrgNumber] = useState(editing?.org_number ?? "");
  const [name, setName] = useState(editing?.name ?? "");
  const [companyForm, setCompanyForm] = useState(
    editing?.company_form ?? "Aktiebolag"
  );
  const [status, setStatus] = useState<CompanyStatus>(
    editing?.status ?? "Active"
  );
  const [registrationDate, setRegistrationDate] = useState(
    editing?.registration_date ?? new Date().toISOString().slice(0, 10)
  );
  const [registeredOffice, setRegisteredOffice] = useState(
    editing?.registered_office ?? "Stockholm, Stockholms län"
  );
  const [municipality, setMunicipality] = useState(
    editing?.municipality ?? ""
  );
  const [county, setCounty] = useState(editing?.county ?? "");
  const [address, setAddress] = useState(editing?.address ?? "");
  const [postalCode, setPostalCode] = useState(editing?.postal_code ?? "");
  const [city, setCity] = useState(editing?.city ?? "");
  const [sniCode, setSniCode] = useState(editing?.sni_code ?? "");
  const [shareCapital, setShareCapital] = useState(
    editing?.share_capital ?? ""
  );
  const [fiscalYear, setFiscalYear] = useState(
    editing?.fiscal_year ?? "0101 - 1231"
  );
  const [signatoryPower, setSignatoryPower] = useState(
    editing?.signatory_power ?? ""
  );
  const [businessActivity, setBusinessActivity] = useState(
    editing?.business_activity ?? ""
  );
  const [latestUpdateNote, setLatestUpdateNote] = useState(
    editing?.latest_update_note ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const url = editing
        ? `/api/admin/companies/${editing.id}`
        : "/api/admin/companies";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          org_number: orgNumber,
          name,
          company_form: companyForm,
          status,
          registration_date: registrationDate,
          registered_office: registeredOffice,
          municipality,
          county,
          address,
          postal_code: postalCode,
          city,
          sni_code: sniCode,
          share_capital: shareCapital,
          fiscal_year: fiscalYear,
          signatory_power: signatoryPower,
          business_activity: businessActivity,
          latest_update_note: latestUpdateNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save company.");
        setSaving(false);
        return;
      }
      onSaved(data.company as CompanyRecord, Boolean(editing));
      setSaving(false);
      onClose();
    } catch {
      setError("Network error while saving company.");
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
    >
      <div className="bg-card rounded-sm border border-border shadow-lg w-full max-w-2xl my-8 overflow-hidden">
        <div className="h-1.5 bg-primary" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-bold text-primary">
            {editing ? "Edit Company" : "Add New Company"}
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
                Organization Number *
              </label>
              <input
                type="text"
                value={orgNumber}
                onChange={(e) => setOrgNumber(e.target.value)}
                placeholder="556891-2340"
                className="reg-input py-2! font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Company Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nordic Cloud Solutions AB"
                className="reg-input py-2!"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Company Form *
              </label>
              <input
                type="text"
                value={companyForm}
                onChange={(e) => setCompanyForm(e.target.value)}
                className="reg-input py-2!"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Status *
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CompanyStatus)}
                className="reg-input py-2!"
              >
                <option value="Active">Active</option>
                <option value="Dissolved">Dissolved</option>
                <option value="In Liquidation">In Liquidation</option>
                <option value="Deregistered">Deregistered</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Registration Date *
              </label>
              <input
                type="date"
                value={registrationDate}
                onChange={(e) => setRegistrationDate(e.target.value)}
                className="reg-input py-2!"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Registered Office *
              </label>
              <input
                type="text"
                value={registeredOffice}
                onChange={(e) => setRegisteredOffice(e.target.value)}
                className="reg-input py-2!"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                  Municipality
                </label>
                <input
                  type="text"
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="reg-input py-2!"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                  County
                </label>
                <input
                  type="text"
                  value={county}
                  onChange={(e) => setCounty(e.target.value)}
                  className="reg-input py-2!"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Street Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="reg-input py-2!"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                  Postal Code
                </label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="reg-input py-2!"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="reg-input py-2!"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Share Capital
              </label>
              <input
                type="text"
                value={shareCapital}
                onChange={(e) => setShareCapital(e.target.value)}
                placeholder="500 000 SEK"
                className="reg-input py-2!"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Fiscal Year
              </label>
              <input
                type="text"
                value={fiscalYear}
                onChange={(e) => setFiscalYear(e.target.value)}
                placeholder="0101 - 1231"
                className="reg-input py-2!"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Industry (SNI Code)
              </label>
              <input
                type="text"
                value={sniCode}
                onChange={(e) => setSniCode(e.target.value)}
                placeholder="62010 - Computer programming activities"
                className="reg-input py-2!"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Signatory Power
            </label>
            <input
              type="text"
              value={signatoryPower}
              onChange={(e) => setSignatoryPower(e.target.value)}
              className="reg-input py-2!"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Business Activity
            </label>
            <textarea
              rows={2}
              value={businessActivity}
              onChange={(e) => setBusinessActivity(e.target.value)}
              className="reg-input py-2!"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Latest Update Note
            </label>
            <input
              type="text"
              value={latestUpdateNote}
              onChange={(e) => setLatestUpdateNote(e.target.value)}
              placeholder="Summary of most recent registration update"
              className="reg-input py-2!"
            />
          </div>

          <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {editing && (
                <a
                  href={`/api/admin/companies/${encodeURIComponent(editing.id)}/pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm rounded border border-border hover:bg-muted text-primary font-medium"
                >
                  <FileDown className="w-4 h-4" />
                  Download PDF (7 pages)
                </a>
              )}
            </div>
            <div className="flex justify-end gap-3">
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
                {saving
                  ? "Saving..."
                  : editing
                    ? "Save Changes"
                    : "Add Company"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
