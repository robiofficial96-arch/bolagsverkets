"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, Building2, FileDown, MapPin, Save, Briefcase } from "lucide-react";
import type { CompanyRecord, CompanyStatus } from "@/types/registry";

interface CompanyFormViewProps {
  editing: CompanyRecord | null;
  onCancel: () => void;
  onSaved: (company: CompanyRecord, isEdit: boolean) => void;
  onOpenPdf?: (company: CompanyRecord) => void;
}

export function CompanyFormView({
  editing,
  onCancel,
  onSaved,
  onOpenPdf,
}: CompanyFormViewProps) {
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
      onCancel();
    } catch {
      setError("Network error while saving company.");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-primary transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Companies
          </button>
          <h2 className="text-2xl font-bold text-primary tracking-tight">
            {editing ? `Edit Company: ${editing.name}` : "Add New Company"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {editing
              ? "Update registration details, signatory power, and capital information used across the public profile and 7-page PDF."
              : "Register a new company record. Once saved, you can manage board members, shareholders, and generate the 7-page PDF."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {editing && onOpenPdf && (
            <button
              type="button"
              onClick={() => onOpenPdf(editing)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg border border-primary/25 bg-primary/5 text-primary hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              PDF &amp; Watermark
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-border bg-card hover:bg-muted transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="company-full-form"
            disabled={saving}
            className="reg-btn-yellow text-sm! py-2! px-5! rounded-lg! inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            {saving
              ? "Saving..."
              : editing
                ? "Save Changes"
                : "Add Company"}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/30 text-sm text-destructive font-medium">
          {error}
        </div>
      )}

      <form
        id="company-full-form"
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        {/* Card 1: Company Identity */}
        <section className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Company Identity
              </h3>
              <p className="text-xs text-muted-foreground">
                Core legal identification shown on Pages 1, 2 &amp; 3 of the PDF
              </p>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Organization Number *
              </label>
              <input
                type="text"
                value={orgNumber}
                onChange={(e) => setOrgNumber(e.target.value)}
                placeholder="969791-2203"
                className="reg-input py-2.5! font-mono rounded-lg!"
                required
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Company Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nordic Cloud Solutions AB"
                className="reg-input py-2.5! rounded-lg!"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Company Form *
              </label>
              <input
                type="text"
                value={companyForm}
                onChange={(e) => setCompanyForm(e.target.value)}
                placeholder="Handelsbolag / Aktiebolag"
                className="reg-input py-2.5! rounded-lg!"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Status *
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CompanyStatus)}
                className="reg-input py-2.5! rounded-lg!"
              >
                <option value="Active">Active</option>
                <option value="Dissolved">Dissolved</option>
                <option value="In Liquidation">In Liquidation</option>
                <option value="Deregistered">Deregistered</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Registration Date *
              </label>
              <input
                type="date"
                value={registrationDate}
                onChange={(e) => setRegistrationDate(e.target.value)}
                className="reg-input py-2.5! rounded-lg!"
                required
              />
            </div>
          </div>
        </section>

        {/* Card 2: Location & Registered Address */}
        <section className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Location &amp; Registered Address
              </h3>
              <p className="text-xs text-muted-foreground">
                Registered seat, municipality, county, and street address
              </p>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Registered Office *
              </label>
              <input
                type="text"
                value={registeredOffice}
                onChange={(e) => setRegisteredOffice(e.target.value)}
                placeholder="Stockholm, Stockholms län"
                className="reg-input py-2.5! rounded-lg!"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Municipality
              </label>
              <input
                type="text"
                value={municipality}
                onChange={(e) => setMunicipality(e.target.value)}
                placeholder="Stockholm"
                className="reg-input py-2.5! rounded-lg!"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                County
              </label>
              <input
                type="text"
                value={county}
                onChange={(e) => setCounty(e.target.value)}
                placeholder="Stockholms län"
                className="reg-input py-2.5! rounded-lg!"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Street Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Norrvägen 42"
                className="reg-input py-2.5! rounded-lg!"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Postal Code
              </label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="840 64"
                className="reg-input py-2.5! rounded-lg! font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="KÄLARNE"
                className="reg-input py-2.5! rounded-lg!"
              />
            </div>
          </div>
        </section>

        {/* Card 3: Capital, Authority & Business Activity */}
        <section className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Capital, Signing Authority &amp; Activity
              </h3>
              <p className="text-xs text-muted-foreground">
                Share capital powers the Capital Table on Page 4; signatory power powers Page 2
              </p>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Share Capital
              </label>
              <input
                type="text"
                value={shareCapital}
                onChange={(e) => setShareCapital(e.target.value)}
                placeholder="2,100,000 SEK"
                className="reg-input py-2.5! rounded-lg!"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Fiscal Year
              </label>
              <input
                type="text"
                value={fiscalYear}
                onChange={(e) => setFiscalYear(e.target.value)}
                placeholder="0101 - 1231"
                className="reg-input py-2.5! rounded-lg! font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Industry (SNI Code)
              </label>
              <input
                type="text"
                value={sniCode}
                onChange={(e) => setSniCode(e.target.value)}
                placeholder="62010 - Computer programming"
                className="reg-input py-2.5! rounded-lg!"
              />
            </div>

            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Signatory Power (Firmateckning)
              </label>
              <textarea
                rows={2}
                value={signatoryPower}
                onChange={(e) => setSignatoryPower(e.target.value)}
                placeholder="Firman tecknas var för ensam av..."
                className="reg-input py-2.5! rounded-lg!"
              />
            </div>

            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Business Activity
              </label>
              <textarea
                rows={3}
                value={businessActivity}
                onChange={(e) => setBusinessActivity(e.target.value)}
                placeholder="Describe the company's registered business activities..."
                className="reg-input py-2.5! rounded-lg!"
              />
            </div>

            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                Latest Update Note
              </label>
              <input
                type="text"
                value={latestUpdateNote}
                onChange={(e) => setLatestUpdateNote(e.target.value)}
                placeholder="Summary of most recent registration update"
                className="reg-input py-2.5! rounded-lg!"
              />
            </div>
          </div>
        </section>

        {/* Bottom Action Footer */}
        <div className="bg-card rounded-xl border border-border px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            {editing && onOpenPdf && (
              <button
                type="button"
                onClick={() => onOpenPdf(editing)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg border border-primary/25 bg-primary/5 text-primary hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                PDF &amp; Watermark
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 text-sm font-medium rounded-lg border border-border hover:bg-muted transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="reg-btn-navy text-sm! py-2.5! px-6! rounded-lg! inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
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
  );
}
