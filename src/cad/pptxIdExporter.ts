import PptxGenJS from 'pptxgenjs';
import {
  getMemberNameFontSize,
  ID_CARD_VIEWBOX_HEIGHT,
  ID_CARD_VIEWBOX_WIDTH,
  TeamMemberIdCard,
} from './teamIdsData';

/**
 * 2× print-badge scale preserving the exact 795:1134 (198.75 × 283.5 pt) ratio:
 * 1 SVG unit = 1/144 inch = 0.5 pt -> 5.520833" × 7.875" (397.5 × 567 pt).
 * Keeps every Canva text box cleanly >= 7 pt while maintaining exact aspect ratio.
 */
const SVG_UNITS_PER_INCH = 144;
export const PPTX_LAYOUT_WIDTH_IN = ID_CARD_VIEWBOX_WIDTH / SVG_UNITS_PER_INCH;
export const PPTX_LAYOUT_HEIGHT_IN = ID_CARD_VIEWBOX_HEIGHT / SVG_UNITS_PER_INCH;
export const PPTX_SLIDE_WIDTH_EMU = Math.round(PPTX_LAYOUT_WIDTH_IN * 914400);
export const PPTX_SLIDE_HEIGHT_EMU = Math.round(PPTX_LAYOUT_HEIGHT_IN * 914400);

export interface PptxMediaBundle {
  stemLogoPng: Uint8Array;
  cadGridPng?: Uint8Array;
  headerSignalPng?: Uint8Array;
  footerSignalPng?: Uint8Array;
  sashMotorsPng?: Uint8Array;
}

export interface PptxCardInput {
  card: TeamMemberIdCard;
  portraitPng: Uint8Array;
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...sub);
  }
  if (typeof btoa === 'function') {
    return btoa(binary);
  }
  return Buffer.from(bytes).toString('base64');
}

function pngDataString(bytes: Uint8Array): string {
  return `image/png;base64,${uint8ToBase64(bytes)}`;
}

function toIn(svgUnits: number): number {
  return svgUnits / SVG_UNITS_PER_INCH;
}

function toPt(svgPx: number): number {
  return svgPx * 0.5;
}

function cleanHex(hex: string): string {
  return hex.replace('#', '').toUpperCase();
}

/**
 * Generates an OpenXML (.pptx) presentation using PptxGenJS with full Office/Canva
 * OOXML package parts (DEFLATE ZIP, docProps, presProps, viewProps, slideMasters,
 * standard preset geometries, non-empty objectNames, and PNG image streams).
 */
export async function buildCanvaEditablePptx(
  cards: PptxCardInput[],
  media: PptxMediaBundle
): Promise<Uint8Array> {
  if (cards.length === 0) {
    throw new Error('At least one card is required for PPTX export');
  }

  const pptx = new PptxGenJS();
  pptx.title = 'Team 10334 — M.P.D.S Member ID Cards';
  pptx.subject = 'Motor Predictive Diagnosis System — STEM Egypt Capstone';
  pptx.company = 'Team 10334 · STEM Egypt';
  pptx.author = 'Team 10334';
  pptx.defineLayout({
    name: 'MPDS_ID_BADGE',
    width: PPTX_LAYOUT_WIDTH_IN,
    height: PPTX_LAYOUT_HEIGHT_IN,
  });
  pptx.layout = 'MPDS_ID_BADGE';
  pptx.theme = {
    headFontFace: 'Anton',
    bodyFontFace: 'IBM Plex Mono',
  };

  const stemLogoData = pngDataString(media.stemLogoPng);
  const cadGridData = media.cadGridPng ? pngDataString(media.cadGridPng) : null;
  const sashMotorsData = media.sashMotorsPng
    ? pngDataString(media.sashMotorsPng)
    : null;
  const headerSignalData = media.headerSignalPng
    ? pngDataString(media.headerSignalPng)
    : null;
  const footerSignalData = media.footerSignalPng
    ? pngDataString(media.footerSignalPng)
    : null;

  cards.forEach(({ card, portraitPng }, idx) => {
    const slide = pptx.addSlide();
    const tag = `S${idx + 1}`;

    // 1. Crisp White Card Base
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: toIn(ID_CARD_VIEWBOX_WIDTH),
      h: toIn(ID_CARD_VIEWBOX_HEIGHT),
      fill: { color: 'FFFFFF' },
      line: { type: 'none' },
      objectName: `${tag}_CardBase`,
    });

    // 2. Subtle Light CAD Grid
    if (cadGridData) {
      slide.addImage({
        data: cadGridData,
        x: 0,
        y: toIn(200),
        w: toIn(ID_CARD_VIEWBOX_WIDTH),
        h: toIn(510),
        objectName: `${tag}_CadGrid`,
      });
    }

    // 3. Diagonal Golden Industrial Sash (Standard Rotated Rectangle for Canva compatibility)
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(-12),
      y: toIn(349),
      w: toIn(819),
      h: toIn(298),
      rotate: -5.6,
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_GoldenSash`,
    });

    // Subtle Corner Charcoal Chamfer Triangles
    slide.addShape(pptx.ShapeType.rtTriangle, {
      x: 0,
      y: toIn(216),
      w: toIn(102),
      h: toIn(102),
      flipV: true,
      fill: { color: '0F0F0F' },
      line: { type: 'none' },
      objectName: `${tag}_CornerChamferTL`,
    });
    slide.addShape(pptx.ShapeType.rtTriangle, {
      x: toIn(688),
      y: toIn(588),
      w: toIn(107),
      h: toIn(108),
      flipH: true,
      fill: { color: '0F0F0F' },
      line: { type: 'none' },
      objectName: `${tag}_CornerChamferBR`,
    });

    // 4. Optional Sash AC Motor & Rotor Watermark Layer
    if (card.showMotorAccents && sashMotorsData) {
      slide.addImage({
        data: sashMotorsData,
        x: 0,
        y: toIn(290),
        w: toIn(ID_CARD_VIEWBOX_WIDTH),
        h: toIn(406),
        objectName: `${tag}_MotorWatermarks`,
      });
    }

    // 5. Top Matte Charcoal Engineering Header
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: toIn(ID_CARD_VIEWBOX_WIDTH),
      h: toIn(196),
      fill: { color: '12151B' },
      line: { type: 'none' },
      objectName: `${tag}_HeaderRect`,
    });
    slide.addShape(pptx.ShapeType.rtTriangle, {
      x: 0,
      y: toIn(196),
      w: toIn(ID_CARD_VIEWBOX_WIDTH),
      h: toIn(28),
      flipV: true,
      fill: { color: '12151B' },
      line: { type: 'none' },
      objectName: `${tag}_HeaderSlope`,
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(-8),
      y: toIn(210),
      w: toIn(811),
      h: toIn(12),
      rotate: -2.02,
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_HeaderGoldBevel`,
    });

    if (card.showLanyardSlot) {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: toIn(341.5),
        y: toIn(20),
        w: toIn(112),
        h: toIn(18),
        rectRadius: 0.06,
        fill: { color: 'FFFFFF' },
        line: { color: '475569', width: 1.5 },
        objectName: `${tag}_LanyardSlot`,
      });
    }

    // STEM Egypt Seal Circle + Crest PNG
    slide.addShape(pptx.ShapeType.ellipse, {
      x: toIn(50),
      y: toIn(74),
      w: toIn(108),
      h: toIn(108),
      fill: { color: 'FFFFFF' },
      line: { color: 'FBC125', width: 1.6 },
      objectName: `${tag}_StemLogoRing`,
    });
    slide.addImage({
      data: stemLogoData,
      x: toIn(52),
      y: toIn(76),
      w: toIn(104),
      h: toIn(104),
      objectName: `${tag}_StemEgyptLogo`,
    });

    // Header Motor + Signal Waveform
    if (headerSignalData) {
      slide.addImage({
        data: headerSignalData,
        x: toIn(430),
        y: toIn(72),
        w: toIn(328),
        h: toIn(114),
        objectName: `${tag}_HeaderSignal`,
      });
    }

    // TEAM 10334 Tag + Editable Text
    slide.addShape(pptx.ShapeType.octagon, {
      x: toIn(176),
      y: toIn(64),
      w: toIn(202),
      h: toIn(42),
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_TeamTagPlate`,
    });
    slide.addText(card.teamNumber, {
      x: toIn(176),
      y: toIn(64),
      w: toIn(202),
      h: toIn(42),
      fontFace: 'Anton',
      fontSize: toPt(26),
      color: cleanHex('0F0F0F'),
      align: 'center',
      valign: 'middle',
      margin: 0,
      charSpacing: 0.9,
      objectName: `${tag}_TeamNumberText`,
    });
    slide.addText('STEM EGYPT', {
      x: toIn(396),
      y: toIn(70),
      w: toIn(210),
      h: toIn(30),
      fontFace: 'IBM Plex Mono',
      fontSize: toPt(16),
      bold: true,
      color: cleanHex('E2E8F0'),
      align: 'left',
      valign: 'middle',
      margin: 0,
      charSpacing: 0.9,
      objectName: `${tag}_StemEgyptLabel`,
    });
    slide.addText(card.projectAcronym, {
      x: toIn(176),
      y: toIn(114),
      w: toIn(270),
      h: toIn(66),
      fontFace: 'Anton',
      fontSize: toPt(66),
      color: 'FFFFFF',
      align: 'left',
      valign: 'middle',
      margin: 0,
      charSpacing: 1.8,
      objectName: `${tag}_ProjectAcronymText`,
    });

    // 6. Center Precision Portrait Medallion (stacked solid circles for crisp Canva rings)
    slide.addShape(pptx.ShapeType.ellipse, {
      x: toIn(183.5),
      y: toIn(242),
      w: toIn(428),
      h: toIn(428),
      fill: { color: '0F0F0F' },
      line: { color: 'FFFFFF', width: 2.0 },
      objectName: `${tag}_PortraitOuterBezel`,
    });
    slide.addShape(pptx.ShapeType.ellipse, {
      x: toIn(196.5),
      y: toIn(255),
      w: toIn(402),
      h: toIn(402),
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_PortraitGoldRing`,
    });
    slide.addShape(pptx.ShapeType.ellipse, {
      x: toIn(201.5),
      y: toIn(260),
      w: toIn(392),
      h: toIn(392),
      fill: { color: '0F0F0F' },
      line: { type: 'none' },
      objectName: `${tag}_PortraitInnerBezel`,
    });
    slide.addShape(pptx.ShapeType.ellipse, {
      x: toIn(206.5),
      y: toIn(265),
      w: toIn(382),
      h: toIn(382),
      fill: { color: 'FFFFFF' },
      line: { type: 'none' },
      objectName: `${tag}_PortraitWhiteBacking`,
    });

    // Cardinal Alignment Ticks
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(395.5),
      y: toIn(238),
      w: toIn(4),
      h: toIn(18),
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_TickTop`,
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(395.5),
      y: toIn(656),
      w: toIn(4),
      h: toIn(18),
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_TickBottom`,
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(179.5),
      y: toIn(454),
      w: toIn(18),
      h: toIn(4),
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_TickLeft`,
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(597.5),
      y: toIn(454),
      w: toIn(18),
      h: toIn(4),
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_TickRight`,
    });

    // Circular Member Portrait PNG
    slide.addImage({
      data: pngDataString(portraitPng),
      x: toIn(209.5),
      y: toIn(268),
      w: toIn(376),
      h: toIn(376),
      objectName: `${tag}_MemberPortrait`,
    });

    // 7. Bottom Matte Charcoal Nameplate
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: toIn(696),
      w: toIn(ID_CARD_VIEWBOX_WIDTH),
      h: toIn(438),
      fill: { color: '12151B' },
      line: { type: 'none' },
      objectName: `${tag}_BottomNameplate`,
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: toIn(696),
      w: toIn(ID_CARD_VIEWBOX_WIDTH),
      h: toIn(10),
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_NameplateTopGoldBar`,
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: toIn(1122),
      w: toIn(ID_CARD_VIEWBOX_WIDTH),
      h: toIn(12),
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_NameplateBottomGoldBar`,
    });

    // Role Label
    slide.addText(card.roleLabel, {
      x: toIn(32),
      y: toIn(730),
      w: toIn(731),
      h: toIn(34),
      fontFace: 'IBM Plex Mono',
      fontSize: toPt(18),
      bold: true,
      color: 'FBC125',
      align: 'center',
      valign: 'middle',
      margin: 0,
      charSpacing: 1.1,
      objectName: `${tag}_RoleLabelText`,
    });

    // Member Full Name
    const namePt = Math.min(
      38,
      Math.max(24, toPt(getMemberNameFontSize(card.fullName)))
    );
    slide.addText(card.fullName, {
      x: toIn(20),
      y: toIn(774),
      w: toIn(755),
      h: toIn(78),
      fontFace: 'Anton',
      fontSize: namePt,
      color: 'FFFFFF',
      align: 'center',
      valign: 'middle',
      margin: 0,
      charSpacing: 1.0,
      objectName: `${tag}_MemberNameText`,
    });

    // Divider Rules & Center Diamond
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(112),
      y: toIn(867),
      w: toIn(253),
      h: toIn(2),
      fill: { color: '334155' },
      line: { type: 'none' },
      objectName: `${tag}_DividerLeft`,
    });
    slide.addShape(pptx.ShapeType.diamond, {
      x: toIn(389.5),
      y: toIn(860),
      w: toIn(16),
      h: toIn(16),
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_DividerDiamond`,
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(430),
      y: toIn(867),
      w: toIn(253),
      h: toIn(2),
      fill: { color: '334155' },
      line: { type: 'none' },
      objectName: `${tag}_DividerRight`,
    });

    // Chamfered Student ID Plate + Editable Student ID Text
    slide.addShape(pptx.ShapeType.octagon, {
      x: toIn(172),
      y: toIn(894),
      w: toIn(451),
      h: toIn(80),
      fill: { color: '161A22' },
      line: { color: 'FBC125', width: 1.7 },
      objectName: `${tag}_StudentIdPlate`,
    });
    slide.addText(`ID · ${card.studentId}`, {
      x: toIn(176),
      y: toIn(902),
      w: toIn(443),
      h: toIn(64),
      fontFace: 'IBM Plex Mono',
      fontSize: toPt(38),
      bold: true,
      color: 'FBC125',
      align: 'center',
      valign: 'middle',
      margin: 0,
      charSpacing: 1.5,
      objectName: `${tag}_StudentIdText`,
    });

    // Lower Diagnostic Strip
    if (footerSignalData) {
      slide.addImage({
        data: footerSignalData,
        x: toIn(92),
        y: toIn(992),
        w: toIn(500),
        h: toIn(68),
        objectName: `${tag}_FooterSignal`,
      });
    }

    // 10334 Pill Tag
    slide.addShape(pptx.ShapeType.roundRect, {
      x: toIn(602),
      y: toIn(1008),
      w: toIn(104),
      h: toIn(36),
      rectRadius: 0.04,
      fill: { color: 'FBC125' },
      line: { type: 'none' },
      objectName: `${tag}_Badge10334`,
    });
    slide.addText('10334', {
      x: toIn(602),
      y: toIn(1008),
      w: toIn(104),
      h: toIn(36),
      fontFace: 'IBM Plex Mono',
      fontSize: toPt(16),
      bold: true,
      color: '0F0F0F',
      align: 'center',
      valign: 'middle',
      margin: 0,
      charSpacing: 0.7,
      objectName: `${tag}_Badge10334Text`,
    });

    // Footer Divider & Caption
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(68),
      y: toIn(1063),
      w: toIn(659),
      h: toIn(1.5),
      fill: { color: '262C38' },
      line: { type: 'none' },
      objectName: `${tag}_FooterRule`,
    });
    slide.addText(card.footerLabel, {
      x: toIn(28),
      y: toIn(1072),
      w: toIn(739),
      h: toIn(36),
      fontFace: 'IBM Plex Mono',
      fontSize: toPt(14.5),
      bold: true,
      color: '94A3B8',
      align: 'center',
      valign: 'middle',
      margin: 0,
      charSpacing: 0.6,
      objectName: `${tag}_FooterCaptionText`,
    });
  });

  const out = await pptx.write({ outputType: 'uint8array' });
  return out instanceof Uint8Array ? out : new Uint8Array(out as ArrayBuffer);
}
