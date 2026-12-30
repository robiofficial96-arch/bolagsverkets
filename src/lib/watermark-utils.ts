import type { PdfWatermarkSettings } from "@/types/registry";

export const MAX_WATERMARK_DATA_URL_LENGTH = 3_500_000; // ~2.5 MB image max

export const DEFAULT_PDF_WATERMARK_SETTINGS: PdfWatermarkSettings = {
  mode: "image",
  image_data_url: null,
  file_name: "",
  text: "",
  image_width_pt: 240,
  text_size_pt: 60,
  opacity_pct: 18,
  angle: 0,
  skip_first_page: true,
};

function clampInt(
  val: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (val === null || val === undefined || val === "") return fallback;
  const n = Number(val);
  return Number.isFinite(n)
    ? Math.min(max, Math.max(min, Math.round(n)))
    : fallback;
}

export function isValidWatermarkImageDataUrl(val: string): boolean {
  return (
    val.length <= MAX_WATERMARK_DATA_URL_LENGTH &&
    /^data:image\/(png|jpeg|jpg);base64,[A-Za-z0-9+/=]+$/i.test(val)
  );
}

export function normalizePdfWatermarkSettings(
  raw: unknown
): PdfWatermarkSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PDF_WATERMARK_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const mode = obj.mode === "text" ? "text" : "image";
  const rawImage =
    typeof obj.image_data_url === "string" ? obj.image_data_url.trim() : "";
  const image_data_url =
    rawImage && isValidWatermarkImageDataUrl(rawImage) ? rawImage : null;

  return {
    mode,
    image_data_url,
    file_name:
      typeof obj.file_name === "string"
        ? obj.file_name.trim().slice(0, 140)
        : "",
    text: typeof obj.text === "string" ? obj.text.slice(0, 120) : "",
    image_width_pt: clampInt(obj.image_width_pt, 40, 520, 240),
    text_size_pt: clampInt(obj.text_size_pt, 12, 180, 60),
    opacity_pct: clampInt(obj.opacity_pct, 5, 75, 18),
    angle: clampInt(obj.angle, -90, 90, mode === "text" ? 45 : 0),
    skip_first_page:
      obj.skip_first_page === undefined ? true : Boolean(obj.skip_first_page),
  };
}

/**
 * Converts any browser-readable image file (PNG, JPG, WebP, SVG) into a
 * compact PNG or JPEG data URL suitable for pdf-lib embedding.
 */
export async function readFileAsPdfImageDataUrl(file: File): Promise<string> {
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
    const scale = Math.min(
      1,
      maxDim / Math.max(img.width || 1, img.height || 1)
    );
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
