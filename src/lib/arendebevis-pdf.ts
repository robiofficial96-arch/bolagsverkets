import {
  LineCapStyle,
  LineJoinStyle,
  PDFDocument,
  StandardFonts,
  TextRenderingMode,
  degrees,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setLineCap,
  setLineJoin,
  setLineWidth,
  setStrokingRgbColor,
  setTextRenderingMode,
  type PDFFont,
  type PDFPage,
  type PDFPageDrawTextOptions,
} from "pdf-lib";

export interface ArendebevisBoardMemberInput {
  full_name: string;
  role?: string | null;
  residence?: string | null;
  appointed_date?: string | null;
}

export interface ArendebevisPdfInput {
  companyName: string;
  orgNumber: string;
  registrationDate?: string;
  caseNumber?: string;
  documentCreatedDate?: string;
  documentCreatedTime?: string;
  boardMembers?: ArendebevisBoardMemberInput[];
  signatoryPower?: string | null;
}

const FIXED_DOC_DATE = "2026-12-15";
const FIXED_DOC_TIME = "kl.10.38";
const FIXED_CASE_NUMBER = "407305/2019";

const FIXED_PAGE1_HEADING = "Vi har registrerat följande ärende";
const FIXED_PAGE1_INTRO = "Bolagsverket har registrerat detta ärende om";
const FIXED_PAGE1_ITEMS = [
  "Ändring av företrädare/firmateckning",
  "Ändring av objektets postadress",
  "Registrering och ändring av företagets e-postadress",
];

const FIXED_POST_ADDRESS = "Norrvägen42  840 64 KÄLARNE";
const FIXED_COUNTY_MUNICIPALITY = "Jämtlands län, Bräcke kommun";
const FIXED_REGISTRATION_COUNTY = "Jämtlands län";
const FIXED_ACTIVITY_LINES = [
  "Exportera och importera av byggnadsmaterial och trä,",
  "fastighetsförmedling, skogsverksamhet, hantering av mjölkgårdar.",
];
const FIXED_FOOTER = "****Registreringsbeviset är utfärdat av Bolagsverket****";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;

/**
 * WinAnsi (Windows-1252) supports Swedish characters (å ä ö Å Ä Ö é É) as well
 * as standard ASCII/Latin-1 punctuation. Replace any unsupported characters so
 * pdf-lib never throws when encoding unusual names/addresses.
 */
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

function wrapTextByWidth(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function wrapMultilineText(
  rawText: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const paragraphs = rawText.replace(/\r\n/g, "\n").split("\n");
  const result: string[] = [];
  for (const p of paragraphs) {
    const clean = sanitizeForWinAnsi(p);
    if (!clean) {
      result.push("");
      continue;
    }
    result.push(...wrapTextByWidth(clean, font, fontSize, maxWidth));
  }
  return result.length > 0 ? result : [""];
}

/**
 * Renders Courier text in 100% black with a subtle round outline stroke so
 * standard Type1 Courier matches heavier printed Bolagsverket typography.
 */
function drawBoldMonoText(
  page: PDFPage,
  text: string,
  options: PDFPageDrawTextOptions
) {
  const size = options.size ?? 9;
  const strokeWidth = Math.max(0.2, Math.min(0.32, size * 0.023));
  page.pushOperators(
    pushGraphicsState(),
    setLineWidth(strokeWidth),
    setLineJoin(LineJoinStyle.Round),
    setLineCap(LineCapStyle.Round),
    setStrokingRgbColor(0, 0, 0),
    setTextRenderingMode(TextRenderingMode.FillAndOutline)
  );
  page.drawText(text, { ...options, color: rgb(0, 0, 0) });
  page.pushOperators(popGraphicsState());
}

function drawCommonChrome(
  page: PDFPage,
  pageLabel: string,
  sans: PDFFont
) {
  const ink = rgb(0, 0, 0);
  const mutedInk = rgb(0, 0, 0);
  // Top-left logo matching public/logo.svg (3 navy #003B7A squares + 1 yellow #FFCC00 square)
  const logoNavy = rgb(0, 59 / 255, 122 / 255);
  const logoYellow = rgb(1, 204 / 255, 0);
  const logoScale = 0.72; // ~20pt wide x 20pt tall
  const logoOriginX = 56;
  const logoOriginY = 811.5;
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

  // Brand name & Sundsvall contact block (fixed)
  page.drawText("Bolagsverket", {
    x: 80,
    y: 794,
    size: 19,
    font: sans,
    color: mutedInk,
  });

  const contactX = 80;
  const contactSize = 8;
  page.drawText("851 81 Sundsvall", {
    x: contactX,
    y: 781,
    size: contactSize,
    font: sans,
    color: mutedInk,
  });
  page.drawText("0771-670 670", {
    x: contactX,
    y: 771.5,
    size: contactSize,
    font: sans,
    color: mutedInk,
  });
  page.drawText("bolagsverkets.se", {
    x: contactX,
    y: 762,
    size: contactSize,
    font: sans,
    color: mutedInk,
  });

  // Top-right page counter
  page.drawText(pageLabel, {
    x: 539,
    y: 824,
    size: 7.5,
    font: sans,
    color: ink,
  });

  // Left-margin fold / OMR marks (fixed)
  const markYs = [461, 439, 413];
  for (const my of markYs) {
    page.drawRectangle({
      x: 14,
      y: my,
      width: 26,
      height: 2.8,
      color: rgb(0, 0, 0),
    });
  }

  // Bottom-left vertical template identifier (fixed)
  page.drawText('"p0148_arendebevis"', {
    x: 31,
    y: 22,
    size: 7.5,
    font: sans,
    color: mutedInk,
    rotate: degrees(90),
  });
}

export async function generateArendebevisPdf(
  input: ArendebevisPdfInput
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();

  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdfDoc.embedFont(StandardFonts.Courier);
  const monoBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const ink = rgb(0, 0, 0);

  const companyName = sanitizeForWinAnsi(input.companyName || "");
  const orgNumber = sanitizeForWinAnsi(input.orgNumber || "");
  const registrationDate = sanitizeForWinAnsi(
    input.registrationDate || FIXED_DOC_DATE
  );
  const docDate = sanitizeForWinAnsi(
    input.documentCreatedDate || FIXED_DOC_DATE
  );
  const docTime = sanitizeForWinAnsi(
    input.documentCreatedTime || FIXED_DOC_TIME
  );
  const caseNumber = sanitizeForWinAnsi(input.caseNumber || FIXED_CASE_NUMBER);

  pdfDoc.setTitle(`Ärendebevis - ${companyName || orgNumber || "Company"}`);
  pdfDoc.setCreator("Bolagsverket Registry Portal");

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 1 (2): Ärendebevis
  // ═══════════════════════════════════════════════════════════════════════════
  const page1 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawCommonChrome(page1, "1 (2)", sans);

  // Top-right registration metadata (fixed)
  page1.drawText("Registreringsdatum", {
    x: 328,
    y: 813,
    size: 8.5,
    font: sansBold,
    color: ink,
  });
  page1.drawText("Ärendenummer", {
    x: 420,
    y: 813,
    size: 8.5,
    font: sansBold,
    color: ink,
  });
  page1.drawText(docDate, {
    x: 349,
    y: 797,
    size: 9.5,
    font: sans,
    color: ink,
  });
  page1.drawText(caseNumber, {
    x: 432,
    y: 797,
    size: 9.5,
    font: sans,
    color: ink,
  });

  // Editable company fields (red-boxed in mockup)
  const p1X = 131;
  const maxCompanyLineWidth = PAGE_WIDTH - p1X - 48;
  const p1CompanyLines = wrapTextByWidth(
    `Företagsnamn: ${companyName}`,
    mono,
    9,
    maxCompanyLineWidth
  );

  let p1Y = 631;
  for (const line of p1CompanyLines) {
    drawBoldMonoText(page1, line, {
      x: p1X,
      y: p1Y,
      size: 9,
      font: mono,
      color: ink,
    });
    p1Y -= 11;
  }

  drawBoldMonoText(page1, `Organisationsnummer : ${orgNumber}`, {
    x: p1X,
    y: p1Y - 1,
    size: 9,
    font: mono,
    color: ink,
  });

  // Fixed heading & body
  const headingY = Math.min(566, p1Y - 54);
  drawBoldMonoText(page1, FIXED_PAGE1_HEADING, {
    x: 137,
    y: headingY,
    size: 14.5,
    font: monoBold,
    color: ink,
  });

  const introY = headingY - 46;
  drawBoldMonoText(page1, FIXED_PAGE1_INTRO, {
    x: 137,
    y: introY,
    size: 9,
    font: mono,
    color: ink,
  });

  let bulletY = introY - 19;
  for (const item of FIXED_PAGE1_ITEMS) {
    page1.drawCircle({
      x: 145.5,
      y: bulletY + 1.8,
      size: 1.25,
      color: ink,
    });
    drawBoldMonoText(page1, item, {
      x: 153,
      y: bulletY,
      size: 9,
      font: mono,
      color: ink,
    });
    bulletY -= 14;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 2 (2): Registreringsbevis - Handelsbolag
  // ═══════════════════════════════════════════════════════════════════════════
  const page2 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawCommonChrome(page2, "2 (2)", sans);

  // Top-right metadata block
  const bevisX = 328;
  page2.drawText("Bevis", {
    x: bevisX,
    y: 814,
    size: 8.2,
    font: sansBold,
    color: ink,
  });
  page2.drawText("Beviset", {
    x: bevisX + sansBold.widthOfTextAtSize("Bevis", 8.2),
    y: 814,
    size: 8.2,
    font: sans,
    color: ink,
  });
  page2.drawText(`skapat ${docDate},`, {
    x: bevisX,
    y: 804,
    size: 8.2,
    font: sans,
    color: ink,
  });
  page2.drawText(docTime, {
    x: bevisX,
    y: 794,
    size: 8.2,
    font: sans,
    color: ink,
  });

  page2.drawText("Organisationsnummer", {
    x: 421,
    y: 810,
    size: 9,
    font: sansBold,
    color: ink,
  });
  page2.drawText(orgNumber, {
    x: 444,
    y: 798,
    size: 8.5,
    font: sans,
    color: ink,
  });

  // Page 2 Title (fixed)
  page2.drawText("Registreringsbevis", {
    x: 132,
    y: 643,
    size: 18,
    font: sansBold,
    color: ink,
  });
  page2.drawText("Handelsbolag", {
    x: 136,
    y: 618,
    size: 14,
    font: sansBold,
    color: ink,
  });

  const p2LabelX = 137.5;
  const p2ValueMaxWidth = 350;
  let y = 556;

  // Red box #1: Editable company identity fields
  page2.drawText("Organisationsnummer", {
    x: p2LabelX,
    y,
    size: 9.5,
    font: sansBold,
    color: ink,
  });
  y -= 12;
  drawBoldMonoText(page2, orgNumber, {
    x: p2LabelX,
    y,
    size: 9,
    font: mono,
    color: ink,
  });

  y -= 34;
  page2.drawText("Objektets registreringsdatum", {
    x: p2LabelX,
    y,
    size: 9.5,
    font: sansBold,
    color: ink,
  });
  y -= 21;
  drawBoldMonoText(page2, registrationDate, {
    x: p2LabelX,
    y,
    size: 9,
    font: mono,
    color: ink,
  });

  y -= 19;
  page2.drawText("Företagsnamn", {
    x: p2LabelX,
    y,
    size: 9.5,
    font: sansBold,
    color: ink,
  });
  y -= 12;
  const p2CompanyLines = wrapTextByWidth(
    companyName,
    mono,
    9,
    p2ValueMaxWidth
  );
  for (const line of p2CompanyLines) {
    drawBoldMonoText(page2, line, {
      x: p2LabelX,
      y,
      size: 9,
      font: mono,
      color: ink,
    });
    y -= 11;
  }

  y -= 15;
  page2.drawText("Företagsnamnets registreringsdatum", {
    x: p2LabelX,
    y,
    size: 9.5,
    font: sansBold,
    color: ink,
  });
  y -= 16;
  drawBoldMonoText(page2, registrationDate, {
    x: p2LabelX,
    y,
    size: 9,
    font: mono,
    color: ink,
  });

  // Fixed sections: Postadress, Län och kommun, Registreringslän
  y -= 21;
  page2.drawText("Postadress", {
    x: p2LabelX,
    y,
    size: 9.5,
    font: sansBold,
    color: ink,
  });
  y -= 16;
  drawBoldMonoText(page2, FIXED_POST_ADDRESS, {
    x: p2LabelX,
    y,
    size: 9,
    font: mono,
    color: ink,
  });

  y -= 26;
  page2.drawText("Län och kommun", {
    x: p2LabelX,
    y,
    size: 9.5,
    font: sansBold,
    color: ink,
  });
  y -= 12;
  drawBoldMonoText(page2, FIXED_COUNTY_MUNICIPALITY, {
    x: p2LabelX,
    y,
    size: 9,
    font: mono,
    color: ink,
  });

  y -= 16;
  page2.drawText("Registreringslän", {
    x: p2LabelX,
    y,
    size: 9.5,
    font: sansBold,
    color: ink,
  });
  y -= 12;
  drawBoldMonoText(page2, FIXED_REGISTRATION_COUNTY, {
    x: p2LabelX,
    y,
    size: 9,
    font: mono,
    color: ink,
  });

  // Red box #2: Bolagsmän (editable/dynamic from company's board_members)
  y -= 30;
  page2.drawText("Bolagsmän", {
    x: p2LabelX,
    y,
    size: 9.5,
    font: sansBold,
    color: ink,
  });
  y -= 18;

  const members = input.boardMembers ?? [];
  if (members.length === 0) {
    drawBoldMonoText(page2, "—", {
      x: p2LabelX,
      y,
      size: 9,
      font: mono,
      color: ink,
    });
    y -= 12;
  } else {
    const memberLeftColX = p2LabelX;
    const memberRightColX = p2LabelX + 49;
    const memberMaxWidth = PAGE_WIDTH - memberRightColX - 50;

    for (const member of members) {
      const dateRaw = sanitizeForWinAnsi(member.appointed_date || "");
      const code = dateRaw
        ? dateRaw.replace(/-/g, "").slice(2, 8)
        : "";
      const detailParts = [
        sanitizeForWinAnsi(member.full_name || ""),
        sanitizeForWinAnsi(member.residence || ""),
      ].filter(Boolean);
      const detailText = detailParts.join(", ");

      if (code) {
        drawBoldMonoText(page2, code, {
          x: memberLeftColX,
          y,
          size: 8.5,
          font: mono,
          color: ink,
        });
      }

      const wrapped = wrapTextByWidth(detailText, mono, 8.5, memberMaxWidth);
      for (const line of wrapped) {
        drawBoldMonoText(page2, line, {
          x: code ? memberRightColX : memberLeftColX,
          y,
          size: 8.5,
          font: mono,
          color: ink,
        });
        y -= 11;
      }
      y -= 4;
    }
  }

  // Red box #3: Firmateckning (editable/dynamic from company.signatory_power)
  y = Math.min(y - 34, 204);
  page2.drawText("Firmateckning", {
    x: p2LabelX - 3,
    y,
    size: 9.5,
    font: sansBold,
    color: ink,
  });
  y -= 12;

  const signatoryText =
    input.signatoryPower?.trim() ||
    (members[0]?.full_name
      ? `Firman tecknas var för ensam av\n${members[0].full_name}`
      : "—");

  const sigLines = wrapMultilineText(signatoryText, mono, 8.5, 290);
  for (const line of sigLines) {
    drawBoldMonoText(page2, line, {
      x: p2LabelX - 3,
      y,
      size: 8.5,
      font: mono,
      color: ink,
    });
    y -= 11;
  }

  // Fixed section: Verksamhet
  y = Math.min(y - 36, 121);
  page2.drawText("Verksamhet", {
    x: p2LabelX - 3,
    y,
    size: 9.5,
    font: sansBold,
    color: ink,
  });
  y -= 11;
  for (const line of FIXED_ACTIVITY_LINES) {
    drawBoldMonoText(page2, line, {
      x: p2LabelX - 3,
      y,
      size: 8.5,
      font: mono,
      color: ink,
    });
    y -= 11;
  }

  // Fixed footer centered
  const footerWidth = mono.widthOfTextAtSize(FIXED_FOOTER, 9.5);
  drawBoldMonoText(page2, FIXED_FOOTER, {
    x: (PAGE_WIDTH - footerWidth) / 2 + 28,
    y: 38,
    size: 9.5,
    font: mono,
    color: ink,
  });

  return pdfDoc.save();
}
