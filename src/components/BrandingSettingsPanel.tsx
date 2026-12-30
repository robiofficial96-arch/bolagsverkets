"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { RotateCcw, Save, Stamp, Upload } from "lucide-react";
import { siteConfig } from "@/config/site";
import { DEFAULT_PDF_WATERMARK_SETTINGS } from "@/lib/watermark-utils";
import type { PdfWatermarkSettings, PortalSettings } from "@/types/registry";
import { WatermarkEditor } from "./WatermarkEditor";

interface BrandingSettingsPanelProps {
  initialSettings: PortalSettings;
  initialPdfWatermark: PdfWatermarkSettings;
  onUpdated: (settings: PortalSettings, pdfWatermark: PdfWatermarkSettings) => void;
}

const ACCEPTED_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/svg+xml",
  "image/x-icon",
]);

export function BrandingSettingsPanel({
  initialSettings,
  initialPdfWatermark,
  onUpdated,
}: BrandingSettingsPanelProps) {
  const [brandName, setBrandName] = useState(initialSettings.brand_name);
  const [subtitleEn, setSubtitleEn] = useState(initialSettings.subtitle_en);
  const [subtitleSv, setSubtitleSv] = useState(initialSettings.subtitle_sv);
  const [headerLogoUrl, setHeaderLogoUrl] = useState(
    initialSettings.header_logo_url ?? siteConfig.logoSrc
  );
  const [footerLogoUrl, setFooterLogoUrl] = useState(
    initialSettings.footer_logo_url ?? siteConfig.footerLogoSrc
  );
  const [contactPhone, setContactPhone] = useState(
    initialSettings.contact_phone
  );
  const [contactEmail, setContactEmail] = useState(
    initialSettings.contact_email
  );
  const [contactAddress, setContactAddress] = useState(
    initialSettings.contact_address
  );
  const [contactCity, setContactCity] = useState(initialSettings.contact_city);
  const [pdfWatermark, setPdfWatermark] = useState<PdfWatermarkSettings>(
    initialPdfWatermark
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = (
    target: "header" | "footer",
    event: ChangeEvent<HTMLInputElement>
  ) => {
    setError(null);
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_MIMES.has(file.type)) {
      setError("Please upload PNG, SVG, JPG, WebP, or ICO.");
      return;
    }
    if (file.size > 500 * 1024) {
      setError("Logo image must be under 500 KB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const val = typeof reader.result === "string" ? reader.result : "";
      if (!val) return;
      if (target === "header") setHeaderLogoUrl(val);
      else setFooterLogoUrl(val);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand_name: brandName,
          subtitle_en: subtitleEn,
          subtitle_sv: subtitleSv,
          header_logo_url: headerLogoUrl,
          footer_logo_url: footerLogoUrl,
          contact_phone: contactPhone,
          contact_email: contactEmail,
          contact_address: contactAddress,
          contact_city: contactCity,
          pdf_watermark: pdfWatermark,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update settings.");
        setSaving(false);
        return;
      }
      onUpdated(
        data.settings as PortalSettings,
        (data.pdfWatermark as PdfWatermarkSettings) ?? pdfWatermark
      );
      setSaving(false);
    } catch {
      setError("Network error while saving settings.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 rounded bg-destructive/10 border border-destructive/30 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Brand & Subtitles */}
      <div className="bg-card rounded-sm border border-border p-6 space-y-4">
        <h3 className="text-base font-bold text-primary">
          Brand Name, Subtitles &amp; Footer Contact
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Brand Name
            </label>
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="reg-input py-2!"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Subtitle (English)
            </label>
            <input
              type="text"
              value={subtitleEn}
              onChange={(e) => setSubtitleEn(e.target.value)}
              className="reg-input py-2!"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Subtitle (Svenska)
            </label>
            <input
              type="text"
              value={subtitleSv}
              onChange={(e) => setSubtitleSv(e.target.value)}
              className="reg-input py-2!"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Phone
            </label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="reg-input py-2!"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Email
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="reg-input py-2!"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Address
            </label>
            <input
              type="text"
              value={contactAddress}
              onChange={(e) => setContactAddress(e.target.value)}
              className="reg-input py-2!"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
              Postal &amp; City
            </label>
            <input
              type="text"
              value={contactCity}
              onChange={(e) => setContactCity(e.target.value)}
              className="reg-input py-2!"
            />
          </div>
        </div>
      </div>

      {/* Header & Footer Logos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-sm border border-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-primary">Header Logo</h3>
            <button
              type="button"
              onClick={() => setHeaderLogoUrl(siteConfig.logoSrc)}
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-border hover:bg-muted cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Default
            </button>
          </div>

          <div className="p-3 rounded border border-border bg-card flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={headerLogoUrl || siteConfig.logoSrc}
              alt="Header Preview"
              width={28}
              height={28}
              className="w-7 h-7 object-contain"
            />
            <div>
              <div className="font-bold text-primary text-sm">{brandName}</div>
              <div className="text-xs text-muted-foreground">{subtitleEn}</div>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded border border-border bg-muted hover:bg-muted/80 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Upload Header Logo
            <input
              type="file"
              accept=".png,.svg,.jpg,.jpeg,.webp,.ico"
              onChange={(e) => handleFileUpload("header", e)}
              className="sr-only"
            />
          </label>

          <input
            type="text"
            value={headerLogoUrl.startsWith("data:") ? "" : headerLogoUrl}
            onChange={(e) => setHeaderLogoUrl(e.target.value)}
            placeholder={
              headerLogoUrl.startsWith("data:")
                ? "Uploaded image stored (paste URL to replace)"
                : "https://... or /logo.svg"
            }
            className="reg-input py-2! text-xs!"
          />
        </div>

        <div className="bg-card rounded-sm border border-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-primary">Footer Logo</h3>
            <button
              type="button"
              onClick={() => setFooterLogoUrl(siteConfig.footerLogoSrc)}
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-border hover:bg-muted cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Default
            </button>
          </div>

          <div className="p-3 rounded bg-primary text-primary-foreground flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={footerLogoUrl || siteConfig.footerLogoSrc}
              alt="Footer Preview"
              width={28}
              height={28}
              className="w-7 h-7 object-contain"
            />
            <span className="font-bold text-sm">{brandName}</span>
          </div>

          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded border border-border bg-muted hover:bg-muted/80 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Upload Footer Logo
            <input
              type="file"
              accept=".png,.svg,.jpg,.jpeg,.webp,.ico"
              onChange={(e) => handleFileUpload("footer", e)}
              className="sr-only"
            />
          </label>

          <input
            type="text"
            value={footerLogoUrl.startsWith("data:") ? "" : footerLogoUrl}
            onChange={(e) => setFooterLogoUrl(e.target.value)}
            placeholder={
              footerLogoUrl.startsWith("data:")
                ? "Uploaded image stored (paste URL to replace)"
                : "https://... or /footer-logo.svg"
            }
            className="reg-input py-2! text-xs!"
          />
        </div>
      </div>

      {/* PDF Default Watermark */}
      <div className="bg-card rounded-sm border border-border p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Stamp className="w-4 h-4 text-primary" />
            <div>
              <h3 className="text-base font-bold text-primary">
                PDF Default Watermark
              </h3>
              <p className="text-xs text-muted-foreground">
                Saved permanently across sessions and pre-loaded whenever you
                generate a company&apos;s 7-page PDF.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPdfWatermark({ ...DEFAULT_PDF_WATERMARK_SETTINGS })}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-border hover:bg-muted cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Watermark
          </button>
        </div>

        <WatermarkEditor
          value={pdfWatermark}
          onChange={setPdfWatermark}
          onError={setError}
          title="Saved Watermark Configuration"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="reg-btn-yellow text-sm! py-2.5! px-6!"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Settings & Watermark"}
        </button>
      </div>
    </form>
  );
}
