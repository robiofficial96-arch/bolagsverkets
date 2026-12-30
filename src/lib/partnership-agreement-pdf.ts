import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";

export interface PartnershipPartnerInput {
  full_name: string;
  passport_number?: string | null;
  residence?: string | null;
  ownership_percent?: number | null;
}

export interface PartnershipAgreementPdfInput {
  companyName: string;
  orgNumber: string;
  shareCapital?: string | null;
  partners?: PartnershipPartnerInput[];
  accountingStandard?: string | null;
  managementAuthorityText?: string | null;
  confidentialityYears?: string | null;
}

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 35;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

const FIXED_REGISTERED_ADDRESS = "Norrvägen 42 840 64 KÄLARNE";
const FIXED_LEGAL_FORM = "Handelsbolag (General Partnership)";
const FIXED_LAWS = [
  "Handelsbolagslagen (1980:1102)",
  "Bokföringslagen (1999:1078)",
  "Skatteförfarandelagen (2011:1244)",
];
const FIXED_SCOPE_BOLD =
  "((Export and import of building materials and timber, real estate brokerage, forestry operations, management of dairy farms.))";
const DEFAULT_ACCOUNTING_STANDARD = "BFNARK1";
const DEFAULT_CONFIDENTIALITY_YEARS = "five (5) years";
const DEFAULT_MANAGEMENT_AUTHORITY =
  "The shareholders shall have full authority, individually, to act on behalf of the Company before all governmental and non-governmental entities, and the right to establish branches or agencies for the Company, or to establish other companies within or outside the Kingdom of Saudi Arabia. The shareholders are authorized to communicate with all relevant entities, including the Ministry of Investment, the Ministry of Commerce, and the Saudi Business Center, and to sign, when necessary, the articles of incorporation and amendments thereto, as well as to reserve the Company's trade name";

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

function parseCapitalAmount(raw?: string | null): number | null {
  if (!raw) return null;
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return null;
  const num = Number(digits);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function formatNumberWithCommas(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

interface TextSegment {
  text: string;
  font: PDFFont;
}

/**
 * Draws wrapped mixed-font (regular/bold) text segments starting at (x, y)
 * and returns the next baseline y coordinate.
 */
function drawWrappedSegments(
  page: PDFPage,
  segments: TextSegment[],
  x: number,
  startY: number,
  maxWidth: number,
  fontSize: number,
  lineHeight: number,
  color: ReturnType<typeof rgb>
): number {
  const tokens: Array<{
    text: string;
    font: PDFFont;
    isSpace: boolean;
    isNewline: boolean;
  }> = [];
  for (const seg of segments) {
    const segLines = seg.text.split(/\r?\n/);
    segLines.forEach((segLine, lineIdx) => {
      if (lineIdx > 0) {
        tokens.push({
          text: "\n",
          font: seg.font,
          isSpace: false,
          isNewline: true,
        });
      }
      const parts = segLine.split(/(\s+)/);
      for (const part of parts) {
        if (!part) continue;
        tokens.push({
          text: part,
          font: seg.font,
          isSpace: /^\s+$/.test(part),
          isNewline: false,
        });
      }
    });
  }

  const lines: Array<Array<{ text: string; font: PDFFont }>> = [];
  let currentLine: Array<{ text: string; font: PDFFont }> = [];
  let currentWidth = 0;

  for (const tok of tokens) {
    if (tok.isNewline) {
      while (
        currentLine.length > 0 &&
        /^\s+$/.test(currentLine[currentLine.length - 1].text)
      ) {
        currentLine.pop();
      }
      lines.push(currentLine);
      currentLine = [];
      currentWidth = 0;
      continue;
    }

    const tokWidth = tok.font.widthOfTextAtSize(tok.text, fontSize);
    if (tok.isSpace && currentLine.length === 0) continue;

    if (
      currentWidth + tokWidth > maxWidth &&
      currentLine.length > 0 &&
      !tok.isSpace
    ) {
      while (
        currentLine.length > 0 &&
        /^\s+$/.test(currentLine[currentLine.length - 1].text)
      ) {
        currentLine.pop();
      }
      lines.push(currentLine);
      currentLine = [{ text: tok.text, font: tok.font }];
      currentWidth = tokWidth;
    } else {
      currentLine.push({ text: tok.text, font: tok.font });
      currentWidth += tokWidth;
    }
  }
  if (currentLine.length > 0) {
    while (
      currentLine.length > 0 &&
      /^\s+$/.test(currentLine[currentLine.length - 1].text)
    ) {
      currentLine.pop();
    }
    if (currentLine.length > 0) lines.push(currentLine);
  }

  let y = startY;
  for (const line of lines) {
    let cursorX = x;
    for (const chunk of line) {
      page.drawText(chunk.text, {
        x: cursorX,
        y,
        size: fontSize,
        font: chunk.font,
        color,
      });
      cursorX += chunk.font.widthOfTextAtSize(chunk.text, fontSize);
    }
    y -= lineHeight;
  }

  return y;
}

function drawDivider(page: PDFPage, y: number) {
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_WIDTH - MARGIN_X, y },
    thickness: 1.1,
    color: rgb(0.68, 0.68, 0.68),
  });
}

function drawHeader(page: PDFPage, sans: PDFFont) {
  const mutedInk = rgb(0, 0, 0);
  const logoNavy = rgb(0, 59 / 255, 122 / 255);
  const logoYellow = rgb(1, 204 / 255, 0);

  // Top-left logo matching public/logo.svg (3 navy #003B7A squares + 1 yellow #FFCC00 square)
  const logoScale = 1.25; // ~35pt wide x 35pt tall
  const logoOriginX = 41;
  const logoOriginY = 776;
  const roundedSquare =
    "M 1.5 0 H 9 A 1.5 1.5 0 0 1 10.5 1.5 V 9 A 1.5 1.5 0 0 1 9 10.5 H 1.5 A 1.5 1.5 0 0 1 0 9 V 1.5 A 1.5 1.5 0 0 1 1.5 0 Z";
  const tiles: Array<{ dx: number; dy: number; color: ReturnType<typeof rgb> }> = [
    { dx: 2, dy: 2, color: logoNavy },
    { dx: 15.5, dy: 2, color: logoNavy },
    { dx: 2, dy: 15.5, color: logoNavy },
    { dx: 15.5, dy: 15.5, color: logoYellow },
  ];
  for (const tile of tiles) {
    page.drawSvgPath(roundedSquare, {
      x: logoOriginX + tile.dx * logoScale,
      y: logoOriginY - tile.dy * logoScale,
      scale: logoScale,
      color: tile.color,
    });
  }

  page.drawText("Bolagsverket", {
    x: 84,
    y: 747,
    size: 30,
    font: sans,
    color: mutedInk,
  });
  page.drawText("Swedish Companies Registration Office", {
    x: 86,
    y: 726,
    size: 11.5,
    font: sans,
    color: mutedInk,
  });
}

export async function generatePartnershipAgreementPdf(
  input: PartnershipAgreementPdfInput
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();

  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const serif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

  const ink = rgb(0, 0, 0);

  const companyName = sanitizeForWinAnsi(input.companyName || "");
  const orgNumber = sanitizeForWinAnsi(input.orgNumber || "");
  const partners = input.partners ?? [];
  const rawCapital = sanitizeForWinAnsi(input.shareCapital || "");
  const numericCapital = parseCapitalAmount(rawCapital);
  const totalCapitalLabel = numericCapital
    ? `${formatNumberWithCommas(numericCapital)} SEK`
    : rawCapital || "—";
  const totalCapitalNumber = numericCapital
    ? formatNumberWithCommas(numericCapital)
    : rawCapital || "—";

  pdfDoc.setTitle(
    `Founding Agreement - ${companyName || orgNumber || "Company"}`
  );
  pdfDoc.setCreator("Bolagsverket Registry Portal");

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 1 (626.jpg)
  // ═══════════════════════════════════════════════════════════════════════════
  const page1 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawHeader(page1, sans);

  let y = 702;
  page1.drawText("FOUNDING AGREEMENT / PARTNERSHIP AGREEMENT", {
    x: MARGIN_X,
    y,
    size: 19,
    font: serifBold,
    color: ink,
  });

  y -= 16;
  page1.drawText("Limited liability company", {
    x: MARGIN_X,
    y,
    size: 11.5,
    font: serifBold,
    color: ink,
  });

  // Editable company header block (red box #1)
  y -= 15;
  y = drawWrappedSegments(
    page1,
    [{ text: `${companyName} (General Partnership)`, font: serifBold }],
    MARGIN_X,
    y,
    CONTENT_WIDTH,
    11.5,
    14.5,
    ink
  );
  page1.drawText(`Organisation Number: ${orgNumber}`, {
    x: MARGIN_X,
    y,
    size: 11.5,
    font: serifBold,
    color: ink,
  });

  y -= 39;
  drawDivider(page1, y);

  // 1. Introduction
  y -= 34;
  page1.drawText("1. Introduction", {
    x: MARGIN_X,
    y,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y -= 15;
  y = drawWrappedSegments(
    page1,
    [
      {
        text: 'This Founding Agreement ("Agreement") sets out the complete legal, financial, and operational framework\ngoverning ',
        font: serif,
      },
      { text: companyName, font: serifBold },
      { text: " (Organization Number: ", font: serif },
      { text: orgNumber, font: serifBold },
      { text: "), duly registered in Sweden.", font: serif },
    ],
    MARGIN_X,
    y,
    CONTENT_WIDTH,
    11,
    14,
    ink
  );

  y -= 12;
  y = drawWrappedSegments(
    page1,
    [
      {
        text: "This Agreement supersedes all prior oral or written agreements or understandings between the Partners.",
        font: serif,
      },
    ],
    MARGIN_X,
    y,
    CONTENT_WIDTH,
    11,
    14,
    ink
  );

  y -= 12;
  y = drawWrappedSegments(
    page1,
    [
      {
        text: "The Partnership is established and governed in accordance with Swedish law, including ",
        font: serif,
      },
      { text: "Handelsbolagslagen (1980:1102).", font: serifBold },
    ],
    MARGIN_X,
    y,
    CONTENT_WIDTH,
    11,
    14,
    ink
  );

  y -= 28;
  drawDivider(page1, y);

  // 2. Partners (Bolagsmän)
  y -= 34;
  page1.drawText("2. Partners (Bolagsmän)", {
    x: MARGIN_X,
    y,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y -= 28;
  page1.drawText("The Partnership has the following owner:", {
    x: MARGIN_X,
    y,
    size: 11,
    font: serif,
    color: ink,
  });

  y -= 24;
  if (partners.length === 0) {
    page1.drawText("Partner 1: —", {
      x: MARGIN_X,
      y,
      size: 11,
      font: serifBold,
      color: ink,
    });
    y -= 18;
  } else {
    partners.forEach((partner, idx) => {
      const fullName = sanitizeForWinAnsi(partner.full_name || "");
      const passport = sanitizeForWinAnsi(partner.passport_number || "");
      const residence = sanitizeForWinAnsi(partner.residence || "");

      page1.drawText(`Partner ${idx + 1}:`, {
        x: MARGIN_X,
        y,
        size: 11,
        font: serifBold,
        color: ink,
      });
      y -= 14;

      page1.drawText(fullName || "—", {
        x: MARGIN_X,
        y,
        size: 11,
        font: serifBold,
        color: ink,
      });
      y -= 14;

      if (passport) {
        page1.drawText(`passport number :${passport}`, {
          x: MARGIN_X,
          y,
          size: 11,
          font: serifBold,
          color: ink,
        });
        y -= 14;
      }

      if (residence) {
        y = drawWrappedSegments(
          page1,
          [
            { text: "Address: ", font: serifBold },
            { text: residence, font: serif },
          ],
          MARGIN_X,
          y,
          CONTENT_WIDTH,
          11,
          14,
          ink
        );
      }

      y -= 10;
    });
  }

  y -= 8;
  y = drawWrappedSegments(
    page1,
    [
      {
        text: "The Partners agree that ownership and economic rights are distributed as stated in this Agreement.",
        font: serif,
      },
    ],
    MARGIN_X,
    y,
    CONTENT_WIDTH,
    11,
    14,
    ink
  );

  y -= 30;
  drawDivider(page1, y);

  // 3. Legal Structure & Registration
  y -= 34;
  page1.drawText("3. Legal Structure & Registration", {
    x: MARGIN_X,
    y,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y -= 24;
  page1.drawCircle({ x: MARGIN_X + 3, y: y + 3.2, size: 1.8, color: ink });
  page1.drawText("Company Name:", {
    x: MARGIN_X + 10,
    y,
    size: 11,
    font: serifBold,
    color: ink,
  });
  const nameStartX =
    MARGIN_X + 10 + serifBold.widthOfTextAtSize("Company Name:", 11) + 12;
  y = drawWrappedSegments(
    page1,
    [{ text: companyName, font: serif }],
    nameStartX,
    y,
    PAGE_WIDTH - MARGIN_X - nameStartX,
    11,
    14,
    ink
  );

  page1.drawCircle({ x: MARGIN_X + 3, y: y + 3.2, size: 1.8, color: ink });
  page1.drawText("Organisation Number:", {
    x: MARGIN_X + 10,
    y,
    size: 11,
    font: serifBold,
    color: ink,
  });
  const orgStartX =
    MARGIN_X +
    10 +
    serifBold.widthOfTextAtSize("Organisation Number:", 11) +
    10;
  page1.drawText(orgNumber, {
    x: orgStartX,
    y,
    size: 11,
    font: serif,
    color: ink,
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 2 (565.jpg)
  // ═══════════════════════════════════════════════════════════════════════════
  const page2 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawHeader(page2, sans);

  let y2 = 702;
  // Continuation of Section 3 (fixed)
  page2.drawCircle({ x: MARGIN_X + 1, y: y2 + 3.2, size: 1.8, color: ink });
  y2 = drawWrappedSegments(
    page2,
    [
      { text: "Registered Address: ", font: serifBold },
      { text: FIXED_REGISTERED_ADDRESS, font: serif },
    ],
    MARGIN_X + 8,
    y2,
    CONTENT_WIDTH - 8,
    11.5,
    15,
    ink
  );

  y2 -= 6;
  page2.drawCircle({ x: MARGIN_X + 1, y: y2 + 3.2, size: 1.8, color: ink });
  y2 = drawWrappedSegments(
    page2,
    [
      { text: "Legal Form: ", font: serifBold },
      { text: FIXED_LEGAL_FORM, font: serif },
    ],
    MARGIN_X + 8,
    y2,
    CONTENT_WIDTH - 8,
    11.5,
    15,
    ink
  );

  y2 -= 5;
  page2.drawText("This Agreement is governed by:", {
    x: MARGIN_X + 8,
    y: y2,
    size: 11.5,
    font: serif,
    color: ink,
  });
  y2 -= 15;

  for (const law of FIXED_LAWS) {
    page2.drawCircle({ x: MARGIN_X + 24, y: y2 + 3.2, size: 1.5, color: ink });
    page2.drawText(law, {
      x: MARGIN_X + 30,
      y: y2,
      size: 11,
      font: serif,
      color: ink,
    });
    y2 -= 13.5;
  }

  y2 -= 20;
  drawDivider(page2, y2);

  // 4. Scope of Business (fixed)
  y2 -= 36;
  page2.drawText("4. Scope of Business", {
    x: MARGIN_X,
    y: y2,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y2 -= 24;
  page2.drawText(
    "The Partnership conducts the following activities as registered with Bolagsverket:",
    {
      x: MARGIN_X,
      y: y2,
      size: 11,
      font: serif,
      color: ink,
    }
  );

  y2 -= 22;
  y2 = drawWrappedSegments(
    page2,
    [{ text: FIXED_SCOPE_BOLD, font: serifBold }],
    MARGIN_X,
    y2,
    CONTENT_WIDTH,
    11,
    15,
    ink
  );

  y2 -= 14;
  page2.drawText(
    "The Partnership may engage in related activities necessary to support its operations.",
    {
      x: MARGIN_X,
      y: y2,
      size: 11,
      font: serif,
      color: ink,
    }
  );

  y2 -= 34;
  drawDivider(page2, y2);

  // 5. Capital Structure
  y2 -= 34;
  page2.drawText("5. Capital Structure", {
    x: MARGIN_X,
    y: y2,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  // Editable Total Paid-in Capital (red box #1)
  y2 -= 26;
  page2.drawCircle({ x: MARGIN_X + 20, y: y2 + 3.2, size: 1.5, color: ink });
  page2.drawText(`Total Paid-in Capital: ${totalCapitalLabel}`, {
    x: MARGIN_X + 36,
    y: y2,
    size: 11,
    font: serifBold,
    color: ink,
  });

  y2 -= 28;
  y2 = drawWrappedSegments(
    page2,
    [
      {
        text: "The capital is fully contributed by the Partners and shall be used exclusively for legitimate Partnership business activities.",
        font: serif,
      },
    ],
    MARGIN_X,
    y2,
    CONTENT_WIDTH,
    11,
    14,
    ink
  );

  y2 -= 30;
  drawDivider(page2, y2);

  // 6. Capital Table
  y2 -= 34;
  page2.drawText("6. Capital Table", {
    x: MARGIN_X,
    y: y2,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y2 -= 29;
  const colPartnerX = MARGIN_X + 26;
  const colOwnerX = 272;
  const colCapX = 372;

  page2.drawText("Partner", {
    x: colPartnerX + 56,
    y: y2,
    size: 11,
    font: serifBold,
    color: ink,
  });
  page2.drawText("Ownership", {
    x: colOwnerX,
    y: y2,
    size: 11,
    font: serifBold,
    color: ink,
  });
  page2.drawText("Capital Contribution (SEK)", {
    x: colCapX,
    y: y2,
    size: 11,
    font: serifBold,
    color: ink,
  });

  // Editable Capital Table rows (red box #2)
  y2 -= 20;
  const tableRows =
    partners.length > 0
      ? partners
      : [{ full_name: "—", ownership_percent: 100 }];

  const defaultPercent =
    tableRows.length > 0 ? Math.round((100 / tableRows.length) * 100) / 100 : 100;

  let totalPct = 0;
  for (const row of tableRows) {
    const name = sanitizeForWinAnsi(row.full_name || "—");
    const pct =
      typeof row.ownership_percent === "number" &&
      Number.isFinite(row.ownership_percent)
        ? row.ownership_percent
        : defaultPercent;
    totalPct += pct;

    const contrib = numericCapital
      ? formatNumberWithCommas(numericCapital * (pct / 100))
      : rawCapital || "—";

    const wrappedNameY = drawWrappedSegments(
      page2,
      [{ text: name, font: serif }],
      colPartnerX,
      y2,
      colOwnerX - colPartnerX - 10,
      11,
      13.5,
      ink
    );
    page2.drawText(`${pct}%`, {
      x: colOwnerX + 9,
      y: y2,
      size: 11,
      font: serif,
      color: ink,
    });
    page2.drawText(contrib, {
      x: colCapX + 46,
      y: y2,
      size: 11,
      font: serif,
      color: ink,
    });

    y2 = Math.min(wrappedNameY, y2 - 14) - 4;
  }

  // Total row
  y2 -= 18;
  page2.drawText("Total", {
    x: colPartnerX + 46,
    y: y2,
    size: 11,
    font: serifBold,
    color: ink,
  });
  page2.drawText(`${Math.round(totalPct * 100) / 100}%`, {
    x: colOwnerX + 14,
    y: y2,
    size: 11,
    font: serifBold,
    color: ink,
  });
  page2.drawText(totalCapitalNumber, {
    x: colCapX + 44,
    y: y2,
    size: 11,
    font: serifBold,
    color: ink,
  });

  y2 -= 18;
  drawDivider(page2, y2);

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 3 (651651.jpg)
  // ═══════════════════════════════════════════════════════════════════════════
  const page3 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawHeader(page3, sans);

  const accountingStandard = sanitizeForWinAnsi(
    input.accountingStandard || DEFAULT_ACCOUNTING_STANDARD
  );
  const managementAuthority = sanitizeForWinAnsi(
    input.managementAuthorityText || DEFAULT_MANAGEMENT_AUTHORITY
  );

  let y3 = 671;
  // 7. Banking & Financial Controls
  page3.drawText("7. Banking & Financial Controls", {
    x: MARGIN_X,
    y: y3,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y3 -= 27;
  const bankingItems: Array<TextSegment[]> = [
    [
      {
        text: "All Partnership funds shall be held in bank accounts registered in the Partnership's name.",
        font: serif,
      },
    ],
    [{ text: "Personal use of Partnership funds is strictly prohibited.", font: serif }],
    [
      {
        text: "Annual financial statements shall be prepared in accordance with Swedish GAAP ",
        font: serif,
      },
      { text: `(${accountingStandard})`, font: serifBold },
    ],
    [
      {
        text: "The Partners are jointly responsible for bookkeeping, tax filings, and statutory compliance.",
        font: serif,
      },
    ],
  ];

  for (const segs of bankingItems) {
    page3.drawCircle({ x: MARGIN_X + 20, y: y3 + 3.2, size: 1.4, color: ink });
    y3 = drawWrappedSegments(
      page3,
      segs,
      MARGIN_X + 36,
      y3,
      CONTENT_WIDTH - 36,
      11,
      13.5,
      ink
    );
  }

  y3 -= 24;
  drawDivider(page3, y3);

  // 8. Rights & Obligations of the Partners (fixed)
  y3 -= 36;
  page3.drawText("8. Rights & Obligations of the Partners", {
    x: MARGIN_X,
    y: y3,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y3 -= 34;
  page3.drawText("Each Partner shall:", {
    x: MARGIN_X,
    y: y3,
    size: 11,
    font: serif,
    color: ink,
  });

  y3 -= 18;
  const obligations = [
    "Act with loyalty, diligence, and good faith",
    "Protect the Partnership's assets and reputation",
    "Ensure compliance with all applicable legal, accounting, and tax obligations",
  ];
  for (const item of obligations) {
    page3.drawCircle({ x: MARGIN_X + 20, y: y3 + 3.2, size: 1.4, color: ink });
    y3 = drawWrappedSegments(
      page3,
      [{ text: item, font: serif }],
      MARGIN_X + 36,
      y3,
      CONTENT_WIDTH - 36,
      11,
      13.5,
      ink
    );
  }

  y3 -= 26;
  drawDivider(page3, y3);

  // 9. Management & Signing Authority (editable red box)
  y3 -= 36;
  page3.drawText("9. Management & Signing Authority", {
    x: MARGIN_X,
    y: y3,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y3 -= 15;
  y3 = drawWrappedSegments(
    page3,
    [{ text: managementAuthority, font: serif }],
    MARGIN_X,
    y3,
    CONTENT_WIDTH,
    11,
    13.5,
    ink
  );

  // 10. Profit & Loss Allocation (fixed)
  y3 -= 24;
  page3.drawText("10. Profit & Loss Allocation", {
    x: MARGIN_X,
    y: y3,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y3 -= 26;
  page3.drawCircle({ x: MARGIN_X + 20, y: y3 + 3.2, size: 1.4, color: ink });
  y3 = drawWrappedSegments(
    page3,
    [
      {
        text: "Profits and losses shall be allocated only on the owner's behalf",
        font: serif,
      },
    ],
    MARGIN_X + 36,
    y3,
    CONTENT_WIDTH - 36,
    11,
    14,
    ink
  );

  y3 -= 12;
  page3.drawCircle({ x: MARGIN_X + 20, y: y3 + 3.2, size: 1.4, color: ink });
  y3 = drawWrappedSegments(
    page3,
    [
      {
        text: "Profit distributions must not jeopardize liquidity or tax obligations.",
        font: serif,
      },
    ],
    MARGIN_X + 36,
    y3,
    CONTENT_WIDTH - 36,
    11,
    14,
    ink
  );

  y3 -= 40;
  drawDivider(page3, y3);

  // 11. Liability (fixed)
  y3 -= 36;
  page3.drawText("11. Liability", {
    x: MARGIN_X,
    y: y3,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y3 -= 17;
  page3.drawText("personalandunlimitedjointliability", {
    x: MARGIN_X,
    y: y3,
    size: 11,
    font: serifBold,
    color: ink,
  });

  y3 -= 13;
  drawWrappedSegments(
    page3,
    [
      {
        text: "The Owner acknowledge for the obligations of the Partnership in accordance with Swedish law applicable to Handelsbolag",
        font: serif,
      },
    ],
    MARGIN_X,
    y3,
    CONTENT_WIDTH,
    11,
    15,
    ink
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 4 (+45+9845684.jpg)
  // ═══════════════════════════════════════════════════════════════════════════
  const page4 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawHeader(page4, sans);

  const confidentialityYears = sanitizeForWinAnsi(
    input.confidentialityYears || DEFAULT_CONFIDENTIALITY_YEARS
  );

  let y4 = 711;
  drawDivider(page4, y4);

  // 12. Confidentiality
  y4 -= 32;
  page4.drawText("12. Confidentiality", {
    x: MARGIN_X,
    y: y4,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y4 -= 15;
  y4 = drawWrappedSegments(
    page4,
    [
      {
        text: "All non-public and proprietary information relating to the Partnership shall remain confidential during the term of the Partnership and for ",
        font: serif,
      },
      { text: confidentialityYears, font: serifBold },
      { text: " following dissolution.", font: serif },
    ],
    MARGIN_X,
    y4,
    CONTENT_WIDTH,
    11,
    14,
    ink
  );

  y4 -= 26;
  drawDivider(page4, y4);

  // 13. Transfer of Ownership (fixed)
  y4 -= 34;
  page4.drawText("13. Transfer of Ownership", {
    x: MARGIN_X,
    y: y4,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y4 -= 34;
  page4.drawText("Ownership interests may not be transferred without:", {
    x: MARGIN_X,
    y: y4,
    size: 11,
    font: serif,
    color: ink,
  });

  y4 -= 16;
  const transferItems = [
    "Written consent of the owner",
    "Proper documentation",
    "Registration with Bolagsverket",
  ];
  for (const item of transferItems) {
    page4.drawCircle({ x: MARGIN_X + 20, y: y4 + 3.2, size: 1.4, color: ink });
    page4.drawText(item, {
      x: MARGIN_X + 27,
      y: y4,
      size: 11,
      font: serif,
      color: ink,
    });
    y4 -= 13.5;
  }

  y4 -= 16;
  page4.drawText("Any unauthorized transfer shall be null and void.", {
    x: MARGIN_X,
    y: y4,
    size: 11,
    font: serif,
    color: ink,
  });

  y4 -= 32;
  drawDivider(page4, y4);

  // 14. Dissolution (fixed)
  y4 -= 34;
  page4.drawText("14. Dissolution", {
    x: MARGIN_X,
    y: y4,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y4 -= 34;
  page4.drawText("The Partnership may be dissolved by:", {
    x: MARGIN_X,
    y: y4,
    size: 11,
    font: serif,
    color: ink,
  });

  y4 -= 16;
  const dissolutionItems = [
    "Mutual written agreement of the Partners",
    "Circumstances provided under Swedish law",
  ];
  for (const item of dissolutionItems) {
    page4.drawCircle({ x: MARGIN_X + 20, y: y4 + 3.2, size: 1.4, color: ink });
    page4.drawText(item, {
      x: MARGIN_X + 27,
      y: y4,
      size: 11,
      font: serif,
      color: ink,
    });
    y4 -= 13.5;
  }

  y4 -= 16;
  y4 = drawWrappedSegments(
    page4,
    [
      {
        text: "Upon dissolution, assets and liabilities shall be settled and distributed in accordance with ownership percentages.",
        font: serif,
      },
    ],
    MARGIN_X,
    y4,
    CONTENT_WIDTH,
    11,
    14,
    ink
  );

  y4 -= 26;
  drawDivider(page4, y4);

  // 15. Governing Law (fixed)
  y4 -= 34;
  page4.drawText("15. Governing Law", {
    x: MARGIN_X,
    y: y4,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y4 -= 34;
  y4 = drawWrappedSegments(
    page4,
    [
      {
        text: "This Agreement shall be governed exclusively by the ",
        font: serif,
      },
      { text: "laws of Sweden.", font: serifBold },
    ],
    MARGIN_X,
    y4,
    CONTENT_WIDTH,
    11,
    14,
    ink
  );

  y4 -= 14;
  drawDivider(page4, y4);

  // 16. Final Provisions (fixed)
  y4 -= 24;
  page4.drawText("16. Final Provisions", {
    x: MARGIN_X,
    y: y4,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y4 -= 16;
  drawWrappedSegments(
    page4,
    [
      {
        text: "This document constitutes the entire Founding Agreement of the Partnership. Any amendments must be made in writing and signed by all Partners.",
        font: serif,
      },
    ],
    MARGIN_X,
    y4,
    CONTENT_WIDTH,
    11,
    14,
    ink
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 5 (416846.jpg) - 17. Signatures
  // ═══════════════════════════════════════════════════════════════════════════
  const page5 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawHeader(page5, sans);

  let y5 = 701;
  page5.drawText("17. Signatures", {
    x: MARGIN_X,
    y: y5,
    size: 16.5,
    font: serifBold,
    color: ink,
  });

  y5 -= 27;
  const sigPartners =
    partners.length > 0
      ? partners
      : [{ full_name: "", passport_number: "" }];

  for (const partner of sigPartners) {
    const fullName = sanitizeForWinAnsi(partner.full_name || "");
    const passport = sanitizeForWinAnsi(partner.passport_number || "");

    const namePrefix = "Name : ";
    page5.drawText(namePrefix, {
      x: MARGIN_X,
      y: y5,
      size: 11,
      font: serifBold,
      color: ink,
    });
    page5.drawText(fullName, {
      x: MARGIN_X + serifBold.widthOfTextAtSize(namePrefix, 11),
      y: y5,
      size: 11,
      font: serif,
      color: ink,
    });
    y5 -= 26;

    const passPrefix = "passport number : ";
    page5.drawText(passPrefix, {
      x: MARGIN_X,
      y: y5,
      size: 11,
      font: serifBold,
      color: ink,
    });
    page5.drawText(passport, {
      x: MARGIN_X + serifBold.widthOfTextAtSize(passPrefix, 11),
      y: y5,
      size: 11,
      font: serif,
      color: ink,
    });
    y5 -= 26;

    page5.drawText("Signature", {
      x: MARGIN_X,
      y: y5,
      size: 11,
      font: serifBold,
      color: ink,
    });
    page5.drawText(":", {
      x: MARGIN_X + 58,
      y: y5,
      size: 11,
      font: serifBold,
      color: ink,
    });
    page5.drawLine({
      start: { x: MARGIN_X + 63, y: y5 - 1 },
      end: { x: MARGIN_X + 219, y: y5 - 1 },
      thickness: 0.7,
      color: ink,
    });
    y5 -= 25;

    page5.drawText("Date:", {
      x: MARGIN_X,
      y: y5,
      size: 11,
      font: serifBold,
      color: ink,
    });
    page5.drawLine({
      start: { x: MARGIN_X + 41, y: y5 - 1 },
      end: { x: MARGIN_X + 221, y: y5 - 1 },
      thickness: 0.7,
      color: ink,
    });
    y5 -= 44;
  }

  return pdfDoc.save();
}
