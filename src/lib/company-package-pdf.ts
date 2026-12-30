import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import {
  generateArendebevisPdf,
  type ArendebevisBoardMemberInput,
} from "./arendebevis-pdf";
import {
  generatePartnershipAgreementPdf,
  type PartnershipPartnerInput,
} from "./partnership-agreement-pdf";

export interface PdfWatermarkOptions {
  text?: string | null;
  imageDataUrl?: string | null;
  size?: number | null;
  opacity?: number | null;
  angle?: number | null;
}

export interface CompanyDocumentPackageInput {
  companyName: string;
  orgNumber: string;
  registrationDate?: string;
  caseNumber?: string;
  documentCreatedDate?: string;
  documentCreatedTime?: string;
  shareCapital?: string | null;
  signatoryPower?: string | null;
  boardMembers?: ArendebevisBoardMemberInput[];
  partners?: PartnershipPartnerInput[];
  accountingStandard?: string | null;
  managementAuthorityText?: string | null;
  confidentialityYears?: string | null;
  watermark?: PdfWatermarkOptions | null;
}

function sanitizeForWinAnsi(value: string): string {
  const normalized = value.replace(/\r?\n/g, " ").trim();
  let out = "";
  for (const ch of normalized) {
    const code = ch.codePointAt(0) ?? 0;
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)) {
      out += ch;
    } else {
      out += "?";
    }
  }
  return out;
}

function parseImageDataUrl(dataUrl: string): {
  kind: "png" | "jpg";
  bytes: Uint8Array;
} | null {
  const match = /^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  const kind = match[1].toLowerCase() === "png" ? "png" : "jpg";
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length === 0) return null;
  return { kind, bytes };
}

/**
 * Generates one combined 7-page PDF in the exact order provided:
 * - Pages 1–2: Ärendebevis & Registreringsbevis (Handelsbolag)
 * - Pages 3–7: Founding Agreement / Partnership Agreement (Sections 1–17)
 * Optionally stamps a centered image/logo or text watermark across all 7 pages.
 */
export async function generateCombinedCompanyPdf(
  input: CompanyDocumentPackageInput
): Promise<Uint8Array> {
  const [arendebevisBytes, agreementBytes] = await Promise.all([
    generateArendebevisPdf({
      companyName: input.companyName,
      orgNumber: input.orgNumber,
      registrationDate: input.registrationDate,
      caseNumber: input.caseNumber,
      documentCreatedDate: input.documentCreatedDate,
      documentCreatedTime: input.documentCreatedTime,
      boardMembers: input.boardMembers,
      signatoryPower: input.signatoryPower,
    }),
    generatePartnershipAgreementPdf({
      companyName: input.companyName,
      orgNumber: input.orgNumber,
      shareCapital: input.shareCapital,
      partners: input.partners,
      accountingStandard: input.accountingStandard,
      managementAuthorityText: input.managementAuthorityText,
      confidentialityYears: input.confidentialityYears,
    }),
  ]);

  const merged = await PDFDocument.create();
  merged.setTitle(
    `${input.companyName || input.orgNumber || "Company"} - Complete Document`
  );
  merged.setCreator("Bolagsverket Registry Portal");

  const doc1 = await PDFDocument.load(arendebevisBytes);
  const doc2 = await PDFDocument.load(agreementBytes);

  const pages1 = await merged.copyPages(doc1, doc1.getPageIndices());
  for (const p of pages1) merged.addPage(p);

  const pages2 = await merged.copyPages(doc2, doc2.getPageIndices());
  for (const p of pages2) merged.addPage(p);

  const rawOpacity = Number(input.watermark?.opacity);
  const wmOpacity = Number.isFinite(rawOpacity)
    ? Math.min(0.85, Math.max(0.03, rawOpacity))
    : 0.15;

  const rawAngle = Number(input.watermark?.angle);
  const wmAngle = Number.isFinite(rawAngle)
    ? Math.min(90, Math.max(-90, rawAngle))
    : 0;

  // 1) Optional uploaded image / logo watermark
  const rawImage = input.watermark?.imageDataUrl?.trim() ?? "";
  if (rawImage) {
    const parsed = parseImageDataUrl(rawImage);
    if (parsed) {
      const embedded =
        parsed.kind === "png"
          ? await merged.embedPng(parsed.bytes)
          : await merged.embedJpg(parsed.bytes);

      const rawSize = Number(input.watermark?.size);
      const targetWidth = Number.isFinite(rawSize)
        ? Math.min(520, Math.max(40, rawSize))
        : 220;
      const scale = targetWidth / Math.max(1, embedded.width);
      const drawWidth = embedded.width * scale;
      const drawHeight = embedded.height * scale;

      const rad = (wmAngle * Math.PI) / 180;
      const dx = drawWidth / 2;
      const dy = drawHeight / 2;

      for (const page of merged.getPages()) {
        const { width, height } = page.getSize();
        const cx = width / 2;
        const cy = height / 2;
        const x = cx - (dx * Math.cos(rad) - dy * Math.sin(rad));
        const y = cy - (dx * Math.sin(rad) + dy * Math.cos(rad));

        page.drawImage(embedded, {
          x,
          y,
          width: drawWidth,
          height: drawHeight,
          opacity: wmOpacity,
          rotate: degrees(wmAngle),
        });
      }
    }
  }

  // 2) Optional text watermark
  const wmText = sanitizeForWinAnsi(input.watermark?.text ?? "");
  if (wmText.length > 0) {
    const rawSize = Number(input.watermark?.size);
    const wmSize = Number.isFinite(rawSize)
      ? Math.min(180, Math.max(12, rawSize))
      : 60;
    const textAngle = Number.isFinite(rawAngle) ? wmAngle : 45;

    const wmFont = await merged.embedFont(StandardFonts.HelveticaBold);
    const textWidth = wmFont.widthOfTextAtSize(wmText, wmSize);
    const textHeight = wmSize * 0.7;
    const rad = (textAngle * Math.PI) / 180;
    const dx = textWidth / 2;
    const dy = textHeight / 2;

    for (const page of merged.getPages()) {
      const { width, height } = page.getSize();
      const cx = width / 2;
      const cy = height / 2;
      const x = cx - (dx * Math.cos(rad) - dy * Math.sin(rad));
      const y = cy - (dx * Math.sin(rad) + dy * Math.cos(rad));

      page.drawText(wmText, {
        x,
        y,
        size: wmSize,
        font: wmFont,
        color: rgb(0.42, 0.42, 0.42),
        opacity: wmOpacity,
        rotate: degrees(textAngle),
      });
    }
  }

  return merged.save();
}
