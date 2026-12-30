"use client";

import type { ChangeEvent } from "react";
import { ImagePlus, Trash2, Type } from "lucide-react";
import {
  MAX_WATERMARK_DATA_URL_LENGTH,
  readFileAsPdfImageDataUrl,
} from "@/lib/watermark-utils";
import type { PdfWatermarkSettings } from "@/types/registry";

interface WatermarkEditorProps {
  value: PdfWatermarkSettings;
  onChange: (next: PdfWatermarkSettings) => void;
  onImageChangePersisted?: (next: PdfWatermarkSettings) => void;
  onError?: (message: string | null) => void;
  title?: string;
}

export function WatermarkEditor({
  value,
  onChange,
  onImageChangePersisted,
  onError,
  title = "Watermark (Optional)",
}: WatermarkEditorProps) {
  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onError?.(null);

    if (file.size > 2 * 1024 * 1024) {
      onError?.("Image must be smaller than 2 MB.");
      e.target.value = "";
      return;
    }

    try {
      const dataUrl = await readFileAsPdfImageDataUrl(file);
      if (dataUrl.length > MAX_WATERMARK_DATA_URL_LENGTH) {
        onError?.(
          "Encoded image is too large. Please upload a smaller PNG/JPG."
        );
        return;
      }
      const next: PdfWatermarkSettings = {
        ...value,
        mode: "image",
        image_data_url: dataUrl,
        file_name: file.name,
        angle: 0,
      };
      onChange(next);
      onImageChangePersisted?.(next);
    } catch (err) {
      onError?.(
        err instanceof Error ? err.message : "Failed to load watermark image."
      );
    } finally {
      e.target.value = "";
    }
  };

  const hasActiveWatermark =
    (value.mode === "image" && Boolean(value.image_data_url)) ||
    (value.mode === "text" && value.text.trim().length > 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {title}
        </span>
        <div className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5">
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                mode: "image",
                angle: value.mode === "text" && !value.image_data_url ? 0 : value.angle,
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              value.mode === "image"
                ? "bg-card text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ImagePlus className="w-3.5 h-3.5" />
            Logo / Image
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                mode: "text",
                angle: value.mode === "image" && !value.text.trim() ? 45 : value.angle,
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              value.mode === "text"
                ? "bg-card text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            Text
          </button>
        </div>
      </div>

      {value.mode === "image" ? (
        <div className="space-y-3">
          {!value.image_data_url ? (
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
                  src={value.image_data_url}
                  alt="Watermark"
                  className="w-10 h-10 object-contain rounded border border-border bg-white p-0.5 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground truncate">
                    {value.file_name || "Saved watermark"}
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
                  const next: PdfWatermarkSettings = {
                    ...value,
                    image_data_url: null,
                    file_name: "",
                  };
                  onChange(next);
                  onImageChangePersisted?.(next);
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
            value={value.text}
            onChange={(e) => onChange({ ...value, text: e.target.value })}
            placeholder="Leave blank for no watermark (e.g. CONFIDENTIAL)"
            className="reg-input py-2.5! rounded-lg!"
          />
        </div>
      )}

      {hasActiveWatermark && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground mb-1">
                <label>
                  {value.mode === "image"
                    ? "Image Width (pt)"
                    : "Font Size (pt)"}
                </label>
                <span className="font-mono text-foreground">
                  {value.mode === "image"
                    ? value.image_width_pt
                    : value.text_size_pt}{" "}
                  pt
                </span>
              </div>
              <input
                type="range"
                min={value.mode === "image" ? 40 : 16}
                max={value.mode === "image" ? 500 : 160}
                step={value.mode === "image" ? 10 : 2}
                value={
                  value.mode === "image"
                    ? value.image_width_pt
                    : value.text_size_pt
                }
                onChange={(e) => {
                  const n = Number(e.target.value);
                  onChange(
                    value.mode === "image"
                      ? { ...value, image_width_pt: n }
                      : { ...value, text_size_pt: n }
                  );
                }}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground mb-1">
                <label>Opacity</label>
                <span className="font-mono text-foreground">
                  {value.opacity_pct}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={75}
                step={1}
                value={value.opacity_pct}
                onChange={(e) =>
                  onChange({ ...value, opacity_pct: Number(e.target.value) })
                }
                className="w-full accent-primary cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground mb-1">
                <label>Angle</label>
                <span className="font-mono text-foreground">
                  {value.angle}&deg;
                </span>
              </div>
              <input
                type="range"
                min={-90}
                max={90}
                step={5}
                value={value.angle}
                onChange={(e) =>
                  onChange({ ...value, angle: Number(e.target.value) })
                }
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">
                {value.mode === "image"
                  ? "Exact Width (40–520)"
                  : "Exact Size (12–180)"}
              </label>
              <input
                type="number"
                min={value.mode === "image" ? 40 : 12}
                max={value.mode === "image" ? 520 : 180}
                value={
                  value.mode === "image"
                    ? value.image_width_pt
                    : value.text_size_pt
                }
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isFinite(val)) return;
                  if (value.mode === "image") {
                    onChange({
                      ...value,
                      image_width_pt: Math.min(520, Math.max(40, val)),
                    });
                  } else {
                    onChange({
                      ...value,
                      text_size_pt: Math.min(180, Math.max(12, val)),
                    });
                  }
                }}
                className="reg-input py-1.5! font-mono rounded-lg!"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={value.skip_first_page}
              onChange={(e) =>
                onChange({ ...value, skip_first_page: e.target.checked })
              }
              className="w-4 h-4 rounded border-border accent-primary cursor-pointer"
            />
            <span>
              <strong className="font-semibold">
                Skip watermark on 1st page (Ärendebevis)
              </strong>{" "}
              <span className="text-muted-foreground">
                &mdash; apply only to pages 2&ndash;7
              </span>
            </span>
          </label>

          {/* Live Mini Preview */}
          <div className="relative h-36 rounded-lg border border-border bg-white overflow-hidden flex items-center justify-center select-none">
            {value.mode === "image" && value.image_data_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={value.image_data_url}
                alt="Watermark preview"
                className="relative z-0 pointer-events-none object-contain"
                style={{
                  width: `${Math.max(20, Math.round(value.image_width_pt * 0.36))}px`,
                  opacity: value.opacity_pct / 100,
                  transform: `rotate(${-value.angle}deg)`,
                }}
              />
            ) : (
              <span
                className="relative z-0 font-bold uppercase tracking-wide whitespace-nowrap pointer-events-none"
                style={{
                  color: "rgb(107, 107, 107)",
                  opacity: value.opacity_pct / 100,
                  fontSize: `${Math.max(10, Math.round(value.text_size_pt * 0.35))}px`,
                  transform: `rotate(${-value.angle}deg)`,
                }}
              >
                {value.text}
              </span>
            )}
            <div className="absolute inset-x-5 top-4 z-10 space-y-2 pointer-events-none">
              <div className="h-2 w-2/5 rounded bg-muted" />
              <div className="h-1.5 w-4/5 rounded bg-muted/90" />
              <div className="h-1.5 w-3/4 rounded bg-muted/90" />
              <div className="h-1.5 w-2/3 rounded bg-muted/90" />
            </div>
            <span className="absolute bottom-1.5 right-2.5 z-10 text-[10px] font-medium text-muted-foreground/80">
              {value.skip_first_page ? "Pages 2–7 preview" : "All pages preview"}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
