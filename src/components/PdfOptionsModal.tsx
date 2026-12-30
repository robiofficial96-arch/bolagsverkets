"use client";

import { useState } from "react";
import { Eye, FileDown, X } from "lucide-react";
import type { CompanyRecord } from "@/types/registry";

interface PdfOptionsModalProps {
  company: CompanyRecord | null;
  onClose: () => void;
}

export function PdfOptionsModal({ company, onClose }: PdfOptionsModalProps) {
  if (!company) return null;

  return (
    <PdfOptionsDialog
      key={company.id}
      company={company}
      onClose={onClose}
    />
  );
}

function PdfOptionsDialog({
  company,
  onClose,
}: {
  company: CompanyRecord;
  onClose: () => void;
}) {
  const [watermarkText, setWatermarkText] = useState("");
  const [watermarkSize, setWatermarkSize] = useState(60);
  const [watermarkOpacityPct, setWatermarkOpacityPct] = useState(15);
  const [watermarkAngle, setWatermarkAngle] = useState(45);

  const [accountingStandard, setAccountingStandard] = useState("");
  const [confidentialityYears, setConfidentialityYears] = useState("");
  const [managementAuthority, setManagementAuthority] = useState("");

  const buildPdfUrl = (inline: boolean) => {
    const params = new URLSearchParams();
    if (inline) params.set("inline", "1");
    if (watermarkText.trim()) {
      params.set("watermark_text", watermarkText.trim());
      params.set("watermark_size", String(watermarkSize));
      params.set(
        "watermark_opacity",
        String(Math.round(watermarkOpacityPct) / 100)
      );
      params.set("watermark_angle", String(watermarkAngle));
    }
    if (accountingStandard.trim()) {
      params.set("accounting_standard", accountingStandard.trim());
    }
    if (confidentialityYears.trim()) {
      params.set("confidentiality_years", confidentialityYears.trim());
    }
    if (managementAuthority.trim()) {
      params.set("management_authority", managementAuthority.trim());
    }
    const qs = params.toString();
    return `/api/admin/companies/${encodeURIComponent(company.id)}/pdf${qs ? `?${qs}` : ""}`;
  };

  const previewUrl = buildPdfUrl(true);
  const downloadUrl = buildPdfUrl(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
    >
      <div className="bg-card rounded-sm border border-border shadow-lg w-full max-w-lg my-8 overflow-hidden">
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
            className="p-1.5 rounded text-muted-foreground hover:bg-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Watermark controls */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                Watermark Text (optional)
              </label>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                placeholder="Leave blank for no watermark (e.g. CONFIDENTIAL)"
                className="reg-input py-2!"
              />
            </div>

            {watermarkText.trim() && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground mb-1">
                      <label htmlFor="wm-size">Size (pt)</label>
                      <span className="font-mono text-foreground">
                        {watermarkSize} pt
                      </span>
                    </div>
                    <input
                      id="wm-size"
                      type="range"
                      min={16}
                      max={160}
                      step={2}
                      value={watermarkSize}
                      onChange={(e) => setWatermarkSize(Number(e.target.value))}
                      className="w-full accent-primary cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground mb-1">
                      <label htmlFor="wm-opacity">Opacity</label>
                      <span className="font-mono text-foreground">
                        {watermarkOpacityPct}%
                      </span>
                    </div>
                    <input
                      id="wm-opacity"
                      type="range"
                      min={5}
                      max={60}
                      step={1}
                      value={watermarkOpacityPct}
                      onChange={(e) =>
                        setWatermarkOpacityPct(Number(e.target.value))
                      }
                      className="w-full accent-primary cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground mb-1">
                      <label htmlFor="wm-angle">Angle</label>
                      <span className="font-mono text-foreground">
                        {watermarkAngle}&deg;
                      </span>
                    </div>
                    <input
                      id="wm-angle"
                      type="range"
                      min={-90}
                      max={90}
                      step={5}
                      value={watermarkAngle}
                      onChange={(e) =>
                        setWatermarkAngle(Number(e.target.value))
                      }
                      className="w-full accent-primary cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                      Exact Size (12&ndash;180)
                    </label>
                    <input
                      type="number"
                      min={12}
                      max={180}
                      value={watermarkSize}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) {
                          setWatermarkSize(Math.min(180, Math.max(12, val)));
                        }
                      }}
                      className="reg-input py-1.5! font-mono"
                    />
                  </div>
                </div>

                {/* Live Mini Preview */}
                <div className="relative h-28 rounded border border-border bg-white overflow-hidden flex items-center justify-center select-none">
                  <div className="absolute inset-x-4 top-3 space-y-1.5 pointer-events-none">
                    <div className="h-2 w-2/5 rounded bg-muted/80" />
                    <div className="h-1.5 w-4/5 rounded bg-muted/60" />
                    <div className="h-1.5 w-3/4 rounded bg-muted/60" />
                    <div className="h-1.5 w-2/3 rounded bg-muted/60" />
                  </div>
                  <span
                    className="font-bold uppercase tracking-wide whitespace-nowrap pointer-events-none"
                    style={{
                      color: "rgb(107, 107, 107)",
                      opacity: watermarkOpacityPct / 100,
                      fontSize: `${Math.max(10, Math.round(watermarkSize * 0.35))}px`,
                      transform: `rotate(${-watermarkAngle}deg)`,
                    }}
                  >
                    {watermarkText}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Optional Agreement Text Overrides */}
          <details className="rounded border border-border p-3 bg-muted/20">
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
                    className="reg-input py-1.5! text-sm!"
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
                    className="reg-input py-1.5! text-sm!"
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
                  className="reg-input py-1.5! text-sm!"
                />
              </div>
            </div>
          </details>

          <div className="pt-4 border-t border-border flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded border border-border hover:bg-muted cursor-pointer"
            >
              Close
            </button>
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm rounded border border-border hover:bg-muted text-primary font-medium"
            >
              <Eye className="w-4 h-4" />
              Preview
            </a>
            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="reg-btn-navy text-sm! py-2! px-4! inline-flex items-center gap-1.5"
            >
              <FileDown className="w-4 h-4" />
              Download PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
