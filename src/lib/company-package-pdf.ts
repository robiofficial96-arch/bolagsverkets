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
  skipFirstPage?: boolean | null;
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

function parseClampedNumber(
  value: number | null | undefined,
  min: number,
  max: number,
  fallback: number
): number {
  if (value === null || value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function centeredRotatedOrigin(
  pageWidth: number,
  pageHeight: number,
  boxWidth: number,
  boxHeight: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  const dx = boxWidth / 2;
  const dy = boxHeight / 2;
  return {
    x: pageWidth / 2 - (dx * Math.cos(rad) - dy * Math.sin(rad)),
    y: pageHeight / 2 - (dx * Math.sin(rad) + dy * Math.cos(rad)),
  };
}

/**
 * Generates one combined 7-page PDF in the exact order provided:
 * - Pages 1–2: Ärendebevis & Registreringsbevis (Handelsbolag)
 * - Pages 3–7: Founding Agreement / Partnership Agreement (Sections 1–17)
 * Optionally stamps a centered image/logo or text watermark behind the page
 * content across all 7 pages.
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

  const rawImage = input.watermark?.imageDataUrl?.trim() ?? "";
  const parsedImage = rawImage ? parseImageDataUrl(rawImage) : null;
  const wmText = sanitizeForWinAnsi(input.watermark?.text ?? "");

  if (!parsedImage && wmText.length === 0) {
    const pages1 = await merged.copyPages(doc1, doc1.getPageIndices());
    for (const p of pages1) merged.addPage(p);

    const pages2 = await merged.copyPages(doc2, doc2.getPageIndices());
    for (const p of pages2) merged.addPage(p);

    return merged.save();
  }

  const wmOpacity = parseClampedNumber(
    input.watermark?.opacity,
    0.03,
    0.85,
    0.15
  );

  const embeddedImage = parsedImage
    ? parsedImage.kind === "png"
      ? await merged.embedPng(parsedImage.bytes)
      : await merged.embedJpg(parsedImage.bytes)
    : null;

  const imgTargetWidth = parseClampedNumber(
    input.watermark?.size,
    40,
    520,
    220
  );
  const imgScale = embeddedImage
    ? imgTargetWidth / Math.max(1, embeddedImage.width)
    : 1;
  const imgDrawWidth = embeddedImage ? embeddedImage.width * imgScale : 0;
  const imgDrawHeight = embeddedImage ? embeddedImage.height * imgScale : 0;
  const imgAngle = parseClampedNumber(input.watermark?.angle, -90, 90, 0);

  const wmFont =
    wmText.length > 0
      ? await merged.embedFont(StandardFonts.HelveticaBold)
      : null;
  const wmSize = parseClampedNumber(input.watermark?.size, 12, 180, 60);
  const textAngle = parseClampedNumber(input.watermark?.angle, -90, 90, 45);
  const textWidth = wmFont ? wmFont.widthOfTextAtSize(wmText, wmSize) : 0;
  const textHeight = wmSize * 0.7;

  const skipFirstPage = input.watermark?.skipFirstPage !== false;
  const embeddedPages = [
    ...(await merged.embedPages(doc1.getPages())),
    ...(await merged.embedPages(doc2.getPages())),
  ];

  for (const [pageIdx, embeddedPage] of embeddedPages.entries()) {
    const { width, height } = embeddedPage.size();
    const page = merged.addPage([width, height]);
    const shouldDrawWatermark = !(skipFirstPage && pageIdx === 0);

    // Draw the watermark before the embedded page so document text renders crisp on top.
    if (shouldDrawWatermark && embeddedImage) {
      const { x, y } = centeredRotatedOrigin(
        width,
        height,
        imgDrawWidth,
        imgDrawHeight,
        imgAngle
      );
      page.drawImage(embeddedImage, {
        x,
        y,
        width: imgDrawWidth,
        height: imgDrawHeight,
        opacity: wmOpacity,
        rotate: degrees(imgAngle),
      });
    }

    if (shouldDrawWatermark && wmFont && wmText.length > 0) {
      const { x, y } = centeredRotatedOrigin(
        width,
        height,
        textWidth,
        textHeight,
        textAngle
      );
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

    page.drawPage(embeddedPage, { x: 0, y: 0, width, height });
  }

  return merged.save();
}
