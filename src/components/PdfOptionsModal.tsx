"use client";

import { useState, type ChangeEvent } from "react";
import { Eye, FileDown, ImagePlus, Trash2, Type, X } from "lucide-react";
import type { CompanyRecord } from "@/types/registry";

interface PdfOptionsModalProps {
  company: CompanyRecord | null;
  onClose: () => void;
}

export function PdfOptionsModal({ company, onClose }: PdfOptionsModalProps) {
  if (!company) return null;

  return (
    <PdfOptionsDialog key={company.id} company={company} onClose={onClose} />
  );
}

/**
 * Converts any browser-readable image file (PNG, JPG, WebP, SVG) into a
 * compact PNG or JPEG data URL suitable for pdf-lib embedding.
 */
async function readFileAsPdfImageDataUrl(file: File): Promise<string> {
  if (file.type === "image/png" || file.type === "image/jpeg") {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Failed to read image file."));
      reader.readAsDataURL(file);
    });
  }

  // Convert WebP/SVG/etc. to PNG via canvas
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () =>
        reject(new Error("Could not decode image. Please use PNG or JPG."));
      img.src = objectUrl;
    });
    const maxDim = 900;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round((img.width || 400) * scale));
    canvas.height = Math.max(1, Math.round((img.height || 400) * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function PdfOptionsDialog({
  company,
  onClose,
}: {
  company: CompanyRecord;
  onClose: () => void;
}) {
  const [watermarkMode, setWatermarkMode] = useState<"image" | "text">("image");

  // Image watermark state
  const [watermarkImage, setWatermarkImage] = useState<string | null>(null);
  const [watermarkFileName, setWatermarkFileName] = useState<string>("");
  const [imageWidthPt, setImageWidthPt] = useState(240);

  // Text watermark state
  const [watermarkText, setWatermarkText] = useState("");
  const [textSizePt, setTextSizePt] = useState(60);

  // Shared watermark appearance
  const [watermarkOpacityPct, setWatermarkOpacityPct] = useState(18);
  const [watermarkAngle, setWatermarkAngle] = useState(0);

  // Optional overrides for pages 5 & 6
  const [accountingStandard, setAccountingStandard] = useState("");
  const [confidentialityYears, setConfidentialityYears] = useState("");
  const [managementAuthority, setManagementAuthority] = useState("");

  const [loadingAction, setLoadingAction] = useState<
    "preview" | "download" | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (file.size > 2 * 1024 * 1024) {
      setError("Image must be smaller than 2 MB.");
      e.target.value = "";
      return;
    }

    try {
      const dataUrl = await readFileAsPdfImageDataUrl(file);
      if (dataUrl.length > 3_500_000) {
        setError("Encoded image is too large. Please upload a smaller PNG/JPG.");
        return;
      }
      setWatermarkImage(dataUrl);
      setWatermarkFileName(file.name);
      setWatermarkAngle(0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load watermark image."
      );
    }
  };

  const handleGenerate = async (inline: boolean) => {
    setError(null);
    setLoadingAction(inline ? "preview" : "download");

    try {
      const payload: Record<string, unknown> = {
        inline,
        accounting_standard: accountingStandard.trim() || null,
        confidentiality_years: confidentialityYears.trim() || null,
        management_authority: managementAuthority.trim() || null,
      };

      if (watermarkMode === "image" && watermarkImage) {
        payload.watermark_image = watermarkImage;
        payload.watermark_size = imageWidthPt;
        payload.watermark_opacity = Math.round(watermarkOpacityPct) / 100;
        payload.watermark_angle = watermarkAngle;
      } else if (watermarkMode === "text" && watermarkText.trim()) {
        payload.watermark_text = watermarkText.trim();
        payload.watermark_size = textSizePt;
        payload.watermark_opacity = Math.round(watermarkOpacityPct) / 100;
        payload.watermark_angle = watermarkAngle;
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

  const hasActiveWatermark =
    (watermarkMode === "image" && Boolean(watermarkImage)) ||
    (watermarkMode === "text" && watermarkText.trim().length > 0);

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

          {/* Watermark Mode Switcher */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Watermark (Optional)
              </span>
              <div className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setWatermarkMode("image");
                    setWatermarkAngle(0);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    watermarkMode === "image"
                      ? "bg-card text-primary shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Logo / Image
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWatermarkMode("text");
                    setWatermarkAngle(45);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    watermarkMode === "text"
                      ? "bg-card text-primary shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  Text
                </button>
              </div>
            </div>

            {watermarkMode === "image" ? (
              <div className="space-y-3">
                {!watermarkImage ? (
                  <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border hover:border-primary/50 bg-muted/20 hover:bg-muted/40 transition-colors p-6 cursor-pointer text-center">
                    <ImagePlus className="w-7 h-7 text-primary/70" />
                    <div className="text-sm font-semibold text-foreground">
                      Upload Watermark Logo / Image
                    </div>
                    <div className="text-xs text-muted-foreground">
                      PNG, JPG, WebP, or SVG &middot; max 2 MB
                    </div>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 px-3.5 py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={watermarkImage}
                        alt="Watermark"
                        className="w-10 h-10 object-contain rounded border border-border bg-white p-0.5 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">
                          {watermarkFileName || "Uploaded watermark"}
                        </div>
                        <label className="text-[11px] font-medium text-primary hover:underline cursor-pointer">
                          Change image
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            onChange={handleImageChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setWatermarkImage(null);
                        setWatermarkFileName("");
                      }}
                      className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 cursor-pointer shrink-0"
                      title="Remove watermark image"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <input
                  type="text"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  placeholder="Leave blank for no watermark (e.g. CONFIDENTIAL)"
                  className="reg-input py-2.5! rounded-lg!"
                />
              </div>
            )}

            {/* Shared Size / Opacity / Angle controls */}
            {hasActiveWatermark && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground mb-1">
                      <label htmlFor="wm-size">
                        {watermarkMode === "image"
                          ? "Image Width (pt)"
                          : "Font Size (pt)"}
                      </label>
                      <span className="font-mono text-foreground">
                        {watermarkMode === "image" ? imageWidthPt : textSizePt}{" "}
                        pt
                      </span>
                    </div>
                    <input
                      id="wm-size"
                      type="range"
                      min={watermarkMode === "image" ? 40 : 16}
                      max={watermarkMode === "image" ? 500 : 160}
                      step={watermarkMode === "image" ? 10 : 2}
                      value={
                        watermarkMode === "image" ? imageWidthPt : textSizePt
                      }
                      onChange={(e) =>
                        watermarkMode === "image"
                          ? setImageWidthPt(Number(e.target.value))
                          : setTextSizePt(Number(e.target.value))
                      }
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
                      max={75}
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
                      {watermarkMode === "image"
                        ? "Exact Width (40–520)"
                        : "Exact Size (12–180)"}
                    </label>
                    <input
                      type="number"
                      min={watermarkMode === "image" ? 40 : 12}
                      max={watermarkMode === "image" ? 520 : 180}
                      value={
                        watermarkMode === "image" ? imageWidthPt : textSizePt
                      }
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isFinite(val)) return;
                        if (watermarkMode === "image") {
                          setImageWidthPt(Math.min(520, Math.max(40, val)));
                        } else {
                          setTextSizePt(Math.min(180, Math.max(12, val)));
                        }
                      }}
                      className="reg-input py-1.5! font-mono rounded-lg!"
                    />
                  </div>
                </div>

                {/* Live Mini Preview */}
                <div className="relative h-36 rounded-lg border border-border bg-white overflow-hidden flex items-center justify-center select-none">
                  {watermarkMode === "image" && watermarkImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={watermarkImage}
                      alt="Watermark preview"
                      className="relative z-0 pointer-events-none object-contain"
                      style={{
                        width: `${Math.max(20, Math.round(imageWidthPt * 0.36))}px`,
                        opacity: watermarkOpacityPct / 100,
                        transform: `rotate(${-watermarkAngle}deg)`,
                      }}
                    />
                  ) : (
                    <span
                      className="relative z-0 font-bold uppercase tracking-wide whitespace-nowrap pointer-events-none"
                      style={{
                        color: "rgb(107, 107, 107)",
                        opacity: watermarkOpacityPct / 100,
                        fontSize: `${Math.max(10, Math.round(textSizePt * 0.35))}px`,
                        transform: `rotate(${-watermarkAngle}deg)`,
                      }}
                    >
                      {watermarkText}
                    </span>
                  )}
                  <div className="absolute inset-x-5 top-4 z-10 space-y-2 pointer-events-none">
                    <div className="h-2 w-2/5 rounded bg-muted" />
                    <div className="h-1.5 w-4/5 rounded bg-muted/90" />
                    <div className="h-1.5 w-3/4 rounded bg-muted/90" />
                    <div className="h-1.5 w-2/3 rounded bg-muted/90" />
                  </div>
                </div>
              </>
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
