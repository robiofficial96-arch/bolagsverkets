"use client";

import { useState } from "react";
import { Check, Eye, FileDown, X } from "lucide-react";
import type { CompanyRecord, PdfWatermarkSettings } from "@/types/registry";
import { WatermarkEditor } from "./WatermarkEditor";

interface PdfOptionsModalProps {
  company: CompanyRecord | null;
  initialWatermark: PdfWatermarkSettings;
  onWatermarkSaved: (wm: PdfWatermarkSettings) => void;
  onClose: () => void;
}

export function PdfOptionsModal({
  company,
  initialWatermark,
  onWatermarkSaved,
  onClose,
}: PdfOptionsModalProps) {
  if (!company) return null;

  return (
    <PdfOptionsDialog
      key={company.id}
      company={company}
      initialWatermark={initialWatermark}
      onWatermarkSaved={onWatermarkSaved}
      onClose={onClose}
    />
  );
}

function PdfOptionsDialog({
  company,
  initialWatermark,
  onWatermarkSaved,
  onClose,
}: {
  company: CompanyRecord;
  initialWatermark: PdfWatermarkSettings;
  onWatermarkSaved: (wm: PdfWatermarkSettings) => void;
  onClose: () => void;
}) {
  const [watermark, setWatermark] = useState<PdfWatermarkSettings>(() => ({
    ...initialWatermark,
  }));
  const [saveAsDefault, setSaveAsDefault] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  // Optional overrides for pages 5 & 6
  const [accountingStandard, setAccountingStandard] = useState("");
  const [confidentialityYears, setConfidentialityYears] = useState("");
  const [managementAuthority, setManagementAuthority] = useState("");

  const [loadingAction, setLoadingAction] = useState<
    "preview" | "download" | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const persistWatermarkToSettings = async (nextWm: PdfWatermarkSettings) => {
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          watermark_only: true,
          pdf_watermark: nextWm,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.pdfWatermark) {
          onWatermarkSaved(data.pdfWatermark as PdfWatermarkSettings);
          setSavedNotice(true);
          setTimeout(() => setSavedNotice(false), 2200);
        }
      }
    } catch {
      // Non-fatal: PDF generation still proceeds even if background save fails.
    }
  };

  const handleGenerate = async (inline: boolean) => {
    setError(null);
    setLoadingAction(inline ? "preview" : "download");

    try {
      if (
        saveAsDefault &&
        JSON.stringify(watermark) !== JSON.stringify(initialWatermark)
      ) {
        await persistWatermarkToSettings(watermark);
      }

      const payload: Record<string, unknown> = {
        inline,
        accounting_standard: accountingStandard.trim() || null,
        confidentiality_years: confidentialityYears.trim() || null,
        management_authority: managementAuthority.trim() || null,
        skip_first_page: watermark.skip_first_page,
      };

      if (watermark.mode === "image" && watermark.image_data_url) {
        payload.watermark_image = watermark.image_data_url;
        payload.watermark_size = watermark.image_width_pt;
        payload.watermark_opacity = Math.round(watermark.opacity_pct) / 100;
        payload.watermark_angle = watermark.angle;
      } else if (watermark.mode === "text" && watermark.text.trim()) {
        payload.watermark_text = watermark.text.trim();
        payload.watermark_size = watermark.text_size_pt;
        payload.watermark_opacity = Math.round(watermark.opacity_pct) / 100;
        payload.watermark_angle = watermark.angle;
      }

      const res = await fetch(
        `/api/admin/companies/${encodeURIComponent(company.id)}/pdf`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setError(errData.error ?? "Failed to generate PDF.");
        setLoadingAction(null);
        return;
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);

      if (inline) {
        window.open(blobUrl, "_blank", "noopener,noreferrer");
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
      } else {
        const safeOrg = company.org_number.replace(/[^A-Za-z0-9_-]/g, "_");
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = `bolagsverket-${safeOrg}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);
      }
    } catch {
      setError("Network error while generating PDF.");
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
    >
      <div className="bg-card rounded-xl border border-border shadow-xl w-full max-w-lg my-8 overflow-hidden">
        <div className="h-1.5 bg-primary" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-bold text-primary">
              Download PDF (7 pages)
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {company.name} &middot;{" "}
              <span className="font-mono">{company.org_number}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
              {error}
            </div>
          )}

          <WatermarkEditor
            value={watermark}
            onChange={setWatermark}
            onImageChangePersisted={(next) => {
              if (saveAsDefault) {
                void persistWatermarkToSettings(next);
              }
            }}
            onError={setError}
          />

          <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2">
            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={saveAsDefault}
                onChange={(e) => setSaveAsDefault(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-border accent-primary cursor-pointer"
              />
              <span>Keep watermark saved in Settings for future PDFs</span>
            </label>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 shrink-0">
                <Check className="w-3 h-3" />
                Saved
              </span>
            )}
          </div>

          {/* Optional Agreement Text Overrides */}
          <details className="rounded-lg border border-border p-3 bg-muted/20">
            <summary className="text-xs font-semibold uppercase text-muted-foreground cursor-pointer select-none">
              Optional Agreement Overrides (Pages 5 &amp; 6)
            </summary>
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Accounting Standard (Sec. 7)
                  </label>
                  <input
                    type="text"
                    value={accountingStandard}
                    onChange={(e) => setAccountingStandard(e.target.value)}
                    placeholder="BFNARK1"
                    className="reg-input py-1.5! text-sm! rounded-lg!"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Confidentiality (Sec. 12)
                  </label>
                  <input
                    type="text"
                    value={confidentialityYears}
                    onChange={(e) => setConfidentialityYears(e.target.value)}
                    placeholder="five (5) years"
                    className="reg-input py-1.5! text-sm! rounded-lg!"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Management &amp; Signing Authority (Sec. 9)
                </label>
                <textarea
                  rows={3}
                  value={managementAuthority}
                  onChange={(e) => setManagementAuthority(e.target.value)}
                  placeholder="Leave blank to use the default template text..."
                  className="reg-input py-1.5! text-sm! rounded-lg!"
                />
              </div>
            </div>
          </details>

          <div className="pt-4 border-t border-border flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-lg border border-border hover:bg-muted cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => handleGenerate(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg border border-border hover:bg-muted text-primary font-medium cursor-pointer disabled:opacity-60"
            >
              <Eye className="w-4 h-4" />
              {loadingAction === "preview" ? "Opening..." : "Preview"}
            </button>
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => handleGenerate(false)}
              className="reg-btn-navy text-sm! py-2! px-4! rounded-lg! inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <FileDown className="w-4 h-4" />
              {loadingAction === "download" ? "Generating..." : "Download PDF"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
