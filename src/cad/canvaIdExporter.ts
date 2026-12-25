import { ID_CARD_HEIGHT_PT, ID_CARD_WIDTH_PT } from './pdfWrapper';
import {
  getMemberNameFontSize,
  ID_CARD_VIEWBOX_HEIGHT,
  ID_CARD_VIEWBOX_WIDTH,
  TeamMemberIdCard,
} from './teamIdsData';

/**
 * Standard Adobe Helvetica-Bold AFM advance widths (1/1000 em units) for
 * printable ASCII + WinAnsi middle dot/multiply so native PDF text centers
 * accurately in Canva, Acrobat, Chrome, and Ghostscript.
 */
const HELVETICA_BOLD_WIDTHS: Record<number, number> = {
  32: 278, 33: 333, 34: 474, 35: 556, 36: 556, 37: 889, 38: 722, 39: 238,
  40: 333, 41: 333, 42: 389, 43: 584, 44: 278, 45: 333, 46: 278, 47: 278,
  48: 556, 49: 556, 50: 556, 51: 556, 52: 556, 53: 556, 54: 556, 55: 556,
  56: 556, 57: 556, 58: 333, 59: 333, 60: 584, 61: 584, 62: 584, 63: 611,
  64: 975, 65: 722, 66: 722, 67: 722, 68: 722, 69: 667, 70: 611, 71: 778,
  72: 722, 73: 278, 74: 556, 75: 722, 76: 611, 77: 833, 78: 722, 79: 778,
  80: 667, 81: 778, 82: 722, 83: 667, 84: 611, 85: 722, 86: 667, 87: 944,
  88: 667, 89: 667, 90: 611, 91: 333, 92: 278, 93: 333, 94: 584, 95: 556,
  96: 333, 97: 556, 98: 611, 99: 556, 100: 611, 101: 556, 102: 333, 103: 611,
  104: 611, 105: 278, 106: 278, 107: 556, 108: 278, 109: 889, 110: 611, 111: 611,
  112: 611, 113: 611, 114: 389, 115: 556, 116: 333, 117: 611, 118: 556, 119: 778,
  120: 556, 121: 556, 122: 500, 123: 389, 124: 280, 125: 389, 126: 584,
  0xb7: 278, 0xd7: 584,
};

export interface PdfImageWithAlpha {
  rgbJpegBytes: Uint8Array;
  alphaMaskBytes: Uint8Array;
  alphaCompressed: boolean;
  width: number;
  height: number;
}

export interface CanvaEditableCardInput {
  card: TeamMemberIdCard;
  portrait: PdfImageWithAlpha;
}

const PT_SCALE = ID_CARD_WIDTH_PT / ID_CARD_VIEWBOX_WIDTH; // exact 0.25

function sx(x: number): string {
  return (x * PT_SCALE).toFixed(2);
}

function sy(y: number): string {
  return ((ID_CARD_VIEWBOX_HEIGHT - y) * PT_SCALE).toFixed(2);
}

function sw(w: number): string {
  return (w * PT_SCALE).toFixed(2);
}

function hexToRgbFrac(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
}

export function encodeWinAnsiBytes(text: string): number[] {
  const codes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const cp = text.charCodeAt(i);
    if (cp === 0x00b7 || cp === 0x2022) {
      codes.push(0xb7);
    } else if (cp === 0x00d7) {
      codes.push(0xd7);
    } else if (cp >= 0x20 && cp <= 0x7e) {
      codes.push(cp);
    } else if (cp === 0x2013 || cp === 0x2014) {
      codes.push(45);
    } else {
      codes.push(32);
    }
  }
  return codes;
}

export function toPdfLiteralString(text: string): Uint8Array {
  const codes = encodeWinAnsiBytes(text);
  const out: number[] = [0x28]; // '('
  for (const b of codes) {
    if (b === 0x28 || b === 0x29 || b === 0x5c) {
      out.push(0x5c, b);
    } else {
      out.push(b);
    }
  }
  out.push(0x29); // ')'
  return new Uint8Array(out);
}

export function measureType1TextWidthPt(
  text: string,
  font: 'helvetica-bold' | 'courier-bold',
  fontSizePt: number,
  letterSpacingPt = 0
): number {
  const codes = encodeWinAnsiBytes(text);
  if (codes.length === 0) return 0;
  let totalEm = 0;
  for (const code of codes) {
    if (font === 'courier-bold') {
      totalEm += 600;
    } else {
      totalEm += HELVETICA_BOLD_WIDTHS[code] ?? 556;
    }
  }
  const spacing = Math.max(0, codes.length - 1) * letterSpacingPt;
  return (totalEm / 1000) * fontSizePt + spacing;
}

function asciiBytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    out[i] = text.charCodeAt(i) & 0xff;
  }
  return out;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let len = 0;
  for (const p of parts) len += p.length;
  const out = new Uint8Array(len);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}

function pdfPolygonPath(pts: [number, number][]): string {
  return (
    pts
      .map(([x, y], idx) => `${sx(x)} ${sy(y)} ${idx === 0 ? 'm' : 'l'}`)
      .join(' ') + ' h '
  );
}

function pdfRoundedRectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): string {
  const rr = Math.min(r, w / 2, h / 2);
  const k = rr * 0.5522847498;
  const x0 = x;
  const x1 = x + w;
  const y0 = y;
  const y1 = y + h;
  return [
    `${sx(x0 + rr)} ${sy(y0)} m`,
    `${sx(x1 - rr)} ${sy(y0)} l`,
    `${sx(x1 - rr + k)} ${sy(y0)} ${sx(x1)} ${sy(y0 + rr - k)} ${sx(x1)} ${sy(y0 + rr)} c`,
    `${sx(x1)} ${sy(y1 - rr)} l`,
    `${sx(x1)} ${sy(y1 - rr + k)} ${sx(x1 - rr + k)} ${sy(y1)} ${sx(x1 - rr)} ${sy(y1)} c`,
    `${sx(x0 + rr)} ${sy(y1)} l`,
    `${sx(x0 + rr - k)} ${sy(y1)} ${sx(x0)} ${sy(y1 - rr + k)} ${sx(x0)} ${sy(y1 - rr)} c`,
    `${sx(x0)} ${sy(y0 + rr)} l`,
    `${sx(x0)} ${sy(y0 + rr - k)} ${sx(x0 + rr - k)} ${sy(y0)} ${sx(x0 + rr)} ${sy(y0)} c`,
    'h',
  ].join(' ');
}

function pdfCirclePath(cx: number, cy: number, r: number): string {
  const k = r * 0.5522847498;
  return [
    `${sx(cx + r)} ${sy(cy)} m`,
    `${sx(cx + r)} ${sy(cy - k)} ${sx(cx + k)} ${sy(cy - r)} ${sx(cx)} ${sy(cy - r)} c`,
    `${sx(cx - k)} ${sy(cy - r)} ${sx(cx - r)} ${sy(cy - k)} ${sx(cx - r)} ${sy(cy)} c`,
    `${sx(cx - r)} ${sy(cy + k)} ${sx(cx - k)} ${sy(cy + r)} ${sx(cx)} ${sy(cy + r)} c`,
    `${sx(cx + k)} ${sy(cy + r)} ${sx(cx + r)} ${sy(cy + k)} ${sx(cx + r)} ${sy(cy)} c`,
    'h',
  ].join(' ');
}

function pdfMotorOutlineOps(params: {
  cx: number;
  cy: number;
  rotateDeg?: number;
  flipX?: boolean;
  scale?: number;
  strokeHex: string;
  strokeWidthPx?: number;
}): string {
  const {
    cx,
    cy,
    rotateDeg = 0,
    flipX = false,
    scale = 1,
    strokeHex,
    strokeWidthPx = 3.2,
  } = params;
  const rad = (-rotateDeg * Math.PI) / 180; // flip rotation direction for PDF Y-up space
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const flip = flipX ? -1 : 1;

  const mapPt = (lx: number, ly: number): [number, number] => {
    const sxLocal = lx * scale * flip;
    const syLocal = -ly * scale;
    const rx = sxLocal * cos - syLocal * sin;
    const ry = sxLocal * sin + syLocal * cos;
    return [cx * PT_SCALE + rx * PT_SCALE, (ID_CARD_VIEWBOX_HEIGHT - cy) * PT_SCALE + ry * PT_SCALE];
  };

  const p = (lx: number, ly: number) => {
    const [px, py] = mapPt(lx, ly);
    return `${px.toFixed(2)} ${py.toFixed(2)}`;
  };

  const seg = (pts: [number, number][]) =>
    pts.map(([lx, ly], idx) => `${p(lx, ly)} ${idx === 0 ? 'm' : 'l'}`).join(' ') + ' S\n';

  const lines: string[] = [
    `${hexToRgbFrac(strokeHex)} RG`,
    `${(strokeWidthPx * scale * PT_SCALE).toFixed(2)} w 1 J 1 j`,
    // Stator housing (-34,-24) width 60 height 48
    `${p(-34, -24)} m ${p(26, -24)} l ${p(26, 24)} l ${p(-34, 24)} l h S`,
    // Cooling fins
    seg([[-26, -14], [18, -14]]),
    seg([[-26, -5], [18, -5]]),
    seg([[-26, 5], [18, 5]]),
    seg([[-26, 14], [18, 14]]),
    // Top terminal box
    `${p(-15, -38)} m ${p(9, -38)} l ${p(9, -24)} l ${p(-15, -24)} l h S`,
    seg([[-8, -31], [2, -31]]),
    // Fan shroud back dome
    `${p(-34, -22)} m ${p(-48, -22)} ${p(-52, -12)} ${p(-52, 0)} c ${p(-52, 12)} ${p(-48, 22)} ${p(-34, 22)} c S`,
    seg([[-45, -10], [-45, 10]]),
    // Front endbell & shaft
    seg([[26, -20], [36, -14], [36, 14], [26, 20]]),
    `${p(36, -5.5)} m ${p(58, -5.5)} l ${p(58, 5.5)} l ${p(36, 5.5)} l h S`,
    seg([[42, -1.5], [54, -1.5]]),
    // Mounting feet
    seg([[-26, 24], [-32, 33], [-14, 33], [-12, 24]]),
    seg([[8, 24], [6, 33], [24, 33], [18, 24]]),
    // Vibration arcs
    `${p(62, -11)} m ${p(66, -3)} ${p(66, 3)} ${p(62, 11)} c S`,
    `${p(69, -17)} m ${p(75, -5)} ${p(75, 5)} ${p(69, 17)} c S`,
  ];
  return lines.join('\n') + '\n';
}

function pdfRotorWheelOps(params: {
  cx: number;
  cy: number;
  outerRadius: number;
  innerRadius: number;
  blades?: number;
  fillHex: string;
}): string {
  const { cx, cy, outerRadius, innerRadius, blades = 8, fillHex } = params;
  const pts: [number, number][] = [];
  for (let i = 0; i < blades; i++) {
    const a0 = (i * Math.PI * 2) / blades;
    const a1 = a0 + (Math.PI * 2) / (blades * 2.3);
    const a2 = a1 + (Math.PI * 2) / (blades * 4.5);
    const a3 = ((i + 1) * Math.PI * 2) / blades;
    pts.push(
      [cx + Math.cos(a0) * innerRadius, cy + Math.sin(a0) * innerRadius],
      [cx + Math.cos(a0 + 0.08) * outerRadius, cy + Math.sin(a0 + 0.08) * outerRadius],
      [cx + Math.cos(a1) * outerRadius, cy + Math.sin(a1) * outerRadius],
      [cx + Math.cos(a2) * innerRadius, cy + Math.sin(a2) * innerRadius],
      [cx + Math.cos(a3) * innerRadius, cy + Math.sin(a3) * innerRadius]
    );
  }
  const holeR = innerRadius * 0.48;
  return [
    `${hexToRgbFrac(fillHex)} rg`,
    pdfPolygonPath(pts),
    pdfCirclePath(cx, cy, holeR),
    'f*',
    pdfCirclePath(cx, cy, innerRadius * 0.22),
    'f',
  ].join('\n') + '\n';
}

function buildTextStreamSegment(params: {
  fontRef: 'F1' | 'F3';
  fontSizePt: number;
  colorHex: string;
  text: string;
  centerXSvg?: number;
  leftXSvg?: number;
  baselineYSvg: number;
  letterSpacingPt?: number;
}): Uint8Array {
  const {
    fontRef,
    fontSizePt,
    colorHex,
    text,
    centerXSvg,
    leftXSvg,
    baselineYSvg,
    letterSpacingPt = 0,
  } = params;
  const fontKind = fontRef === 'F1' ? 'helvetica-bold' : 'courier-bold';
  const widthPt = measureType1TextWidthPt(text, fontKind, fontSizePt, letterSpacingPt);
  const startXPt =
    centerXSvg !== undefined
      ? centerXSvg * PT_SCALE - widthPt / 2
      : (leftXSvg ?? 0) * PT_SCALE;
  const baselineYPt = (ID_CARD_VIEWBOX_HEIGHT - baselineYSvg) * PT_SCALE;

  const head = asciiBytes(
    `BT\n/${fontRef} ${fontSizePt.toFixed(2)} Tf\n${letterSpacingPt.toFixed(2)} Tc\n${hexToRgbFrac(colorHex)} rg\n1 0 0 1 ${startXPt.toFixed(2)} ${baselineYPt.toFixed(2)} Tm\n`
  );
  const literal = toPdfLiteralString(text);
  const tail = asciiBytes(' Tj\n0 Tc\nET\n');
  return concatBytes([head, literal, tail]);
}

function buildCardContentStream(
  card: TeamMemberIdCard,
  logoXObjName: string,
  portraitXObjName: string
): Uint8Array {
  const chunks: Uint8Array[] = [];
  const push = (str: string) => chunks.push(asciiBytes(str));

  // 1. Crisp White Card Base
  push(`1 1 1 rg 0 0 ${ID_CARD_WIDTH_PT} ${ID_CARD_HEIGHT_PT} re f\n`);

  // 2. Subtle Light CAD Grid on Middle Field
  push(`0.886 0.910 0.941 RG 0.35 w\n`);
  for (let gx = 32; gx < ID_CARD_VIEWBOX_WIDTH; gx += 32) {
    push(`${sx(gx)} ${sy(200)} m ${sx(gx)} ${sy(710)} l S\n`);
  }
  for (let gy = 224; gy <= 688; gy += 32) {
    push(`${sx(0)} ${sy(gy)} m ${sx(ID_CARD_VIEWBOX_WIDTH)} ${sy(gy)} l S\n`);
  }

  // 3. Diagonal Golden Industrial Sash
  push(`${hexToRgbFrac('#FBC125')} rg\n`);
  push(
    pdfPolygonPath([
      [0, 388],
      [ID_CARD_VIEWBOX_WIDTH, 310],
      [ID_CARD_VIEWBOX_WIDTH, 608],
      [0, 686],
    ]) + 'f\n'
  );

  // 4. Subtle Darker Gold Diagonal Hazard Accent Stripes
  push(`${hexToRgbFrac('#E3AE1E')} rg\n`);
  push(pdfPolygonPath([[0, 446], [155, 374], [190, 374], [0, 464]]) + 'f\n');
  push(pdfPolygonPath([[620, 624], [795, 542], [795, 560], [656, 624]]) + 'f\n');

  // 5. Charcoal Corner Chamfer Triangles
  push(`${hexToRgbFrac('#0F0F0F')} rg\n`);
  push(pdfPolygonPath([[0, 224], [102, 216], [0, 318]]) + 'f\n');
  push(pdfPolygonPath([[795, 588], [795, 696], [688, 696]]) + 'f\n');

  // 6. Optional AC Motor & Rotor Accents (Individual Vector Shapes)
  if (card.showMotorAccents) {
    push(
      pdfRotorWheelOps({
        cx: 776,
        cy: 420,
        outerRadius: 88,
        innerRadius: 56,
        blades: 9,
        fillHex: '#DAA41B',
      })
    );
    push(
      pdfRotorWheelOps({
        cx: 24,
        cy: 542,
        outerRadius: 76,
        innerRadius: 48,
        blades: 8,
        fillHex: '#DFAA1C',
      })
    );
    push(
      pdfMotorOutlineOps({
        cx: 112,
        cy: 452,
        rotateDeg: -10,
        scale: 1.08,
        strokeHex: '#B68713',
      })
    );
    push(
      pdfMotorOutlineOps({
        cx: 684,
        cy: 488,
        rotateDeg: 9,
        flipX: true,
        scale: 1.08,
        strokeHex: '#B68713',
      })
    );
  }

  // 7. Top Matte Charcoal Engineering Header
  push(`${hexToRgbFrac('#12151B')} rg\n`);
  push(
    pdfPolygonPath([
      [0, 0],
      [ID_CARD_VIEWBOX_WIDTH, 0],
      [ID_CARD_VIEWBOX_WIDTH, 196],
      [0, 224],
    ]) + 'f\n'
  );
  // Subtle Dark Grid inside Header
  push(`0.145 0.165 0.212 RG 0.3 w\n`);
  for (let gx = 28; gx < ID_CARD_VIEWBOX_WIDTH; gx += 28) {
    const maxY = 224 - (gx / ID_CARD_VIEWBOX_WIDTH) * 28;
    push(`${sx(gx)} ${sy(0)} m ${sx(gx)} ${sy(maxY)} l S\n`);
  }
  for (let gy = 28; gy <= 196; gy += 28) {
    push(`${sx(0)} ${sy(gy)} m ${sx(ID_CARD_VIEWBOX_WIDTH)} ${sy(gy)} l S\n`);
  }

  // Top Header Golden Bevel Edge Strip
  push(`${hexToRgbFrac('#FBC125')} rg\n`);
  push(
    pdfPolygonPath([
      [0, 224],
      [ID_CARD_VIEWBOX_WIDTH, 196],
      [ID_CARD_VIEWBOX_WIDTH, 208],
      [0, 236],
    ]) + 'f\n'
  );

  // Lanyard Slot Cutout Detail
  if (card.showLanyardSlot) {
    push(`1 1 1 rg ${pdfRoundedRectPath(341.5, 20, 112, 18, 9)} f\n`);
    push(`${hexToRgbFrac('#475569')} RG 0.7 w ${pdfRoundedRectPath(341.5, 20, 112, 18, 9)} S\n`);
    push(`${hexToRgbFrac('#FBC125')} RG 0.4 w ${pdfRoundedRectPath(344.5, 23, 106, 12, 6)} S\n`);
  }

  // Top-Left STEM Egypt White Medallion & Embedded Crest Image
  push(`1 1 1 rg ${pdfCirclePath(104, 128, 54)} f\n`);
  push(`${hexToRgbFrac('#FBC125')} RG 0.8 w ${pdfCirclePath(104, 128, 54)} S\n`);
  push(
    `q ${sw(104)} 0 0 ${sw(104)} ${sx(52)} ${sy(180)} cm /${logoXObjName} Do Q\n`
  );

  // TEAM 10334 Chamfered Gold Tag
  push(`${hexToRgbFrac('#FBC125')} rg\n`);
  push(
    pdfPolygonPath([
      [186, 64],
      [368, 64],
      [378, 74],
      [378, 96],
      [368, 106],
      [186, 106],
      [176, 96],
      [176, 74],
    ]) + 'f\n'
  );
  chunks.push(
    buildTextStreamSegment({
      fontRef: 'F1',
      fontSizePt: 7.4,
      colorHex: '#0F0F0F',
      text: card.teamNumber,
      centerXSvg: 277,
      baselineYSvg: 93,
      letterSpacingPt: 0.45,
    })
  );
  chunks.push(
    buildTextStreamSegment({
      fontRef: 'F3',
      fontSizePt: 4.5,
      colorHex: '#E2E8F0',
      text: 'STEM EGYPT',
      leftXSvg: 398,
      baselineYSvg: 92,
      letterSpacingPt: 0.55,
    })
  );
  chunks.push(
    buildTextStreamSegment({
      fontRef: 'F1',
      fontSizePt: 15.8,
      colorHex: '#FFFFFF',
      text: card.projectAcronym,
      leftXSvg: 178,
      baselineYSvg: 168,
      letterSpacingPt: 0.8,
    })
  );

  // Header Outlined Motor + Golden Signal Waveform
  push(
    pdfMotorOutlineOps({
      cx: 676,
      cy: 126,
      scale: 0.72,
      strokeHex: '#D8A61F',
    })
  );
  push(`${hexToRgbFrac('#D8A61F')} RG 0.65 w 1 J 1 j\n`);
  const hdrWave: [number, number][] = [
    [468, 162], [514, 162], [526, 148], [538, 174], [550, 140],
    [562, 178], [574, 148], [586, 168], [600, 162], [746, 162],
  ];
  push(
    hdrWave
      .map(([x, y], i) => `${sx(x)} ${sy(y)} ${i === 0 ? 'm' : 'l'}`)
      .join(' ') + ' S\n'
  );

  // 8. Center Precision Portrait Medallion + Embedded Portrait Image
  push(`${hexToRgbFrac('#0F0F0F')} rg ${pdfCirclePath(397.5, 456, 214)} f\n`);
  push(`1 1 1 RG 1.0 w ${pdfCirclePath(397.5, 456, 214)} S\n`);
  push(`${hexToRgbFrac('#FBC125')} RG 1.75 w ${pdfCirclePath(397.5, 456, 201)} S\n`);
  push(`1 1 1 rg ${pdfCirclePath(397.5, 456, 191)} f\n`);

  // Cardinal Calibration Ticks
  push(`${hexToRgbFrac('#FBC125')} RG 0.9 w 1 J\n`);
  push(`${sx(397.5)} ${sy(238)} m ${sx(397.5)} ${sy(256)} l S\n`);
  push(`${sx(397.5)} ${sy(656)} m ${sx(397.5)} ${sy(674)} l S\n`);
  push(`${sx(179.5)} ${sy(456)} m ${sx(197.5)} ${sy(456)} l S\n`);
  push(`${sx(597.5)} ${sy(456)} m ${sx(615.5)} ${sy(456)} l S\n`);

  // Embedded Circular Transparent Member Portrait
  push(
    `q ${sw(376)} 0 0 ${sw(376)} ${sx(209.5)} ${sy(644)} cm /${portraitXObjName} Do Q\n`
  );

  // 9. Bottom Matte Charcoal Nameplate
  push(`${hexToRgbFrac('#12151B')} rg 0 0 ${sx(ID_CARD_VIEWBOX_WIDTH)} ${sy(696)} re f\n`);
  push(`0.145 0.165 0.212 RG 0.3 w\n`);
  for (let gx = 28; gx < ID_CARD_VIEWBOX_WIDTH; gx += 28) {
    push(`${sx(gx)} ${sy(696)} m ${sx(gx)} ${sy(1134)} l S\n`);
  }
  for (let gy = 724; gy <= 1106; gy += 28) {
    push(`${sx(0)} ${sy(gy)} m ${sx(ID_CARD_VIEWBOX_WIDTH)} ${sy(gy)} l S\n`);
  }

  // Top & Bottom Gold Bars on Nameplate
  push(`${hexToRgbFrac('#FBC125')} rg ${sx(0)} ${sy(706)} ${sw(ID_CARD_VIEWBOX_WIDTH)} ${sw(10)} re f\n`);
  push(`${hexToRgbFrac('#FBC125')} rg ${sx(0)} ${sy(1134)} ${sw(ID_CARD_VIEWBOX_WIDTH)} ${sw(12)} re f\n`);

  // Role Eyebrow Text
  chunks.push(
    buildTextStreamSegment({
      fontRef: 'F3',
      fontSizePt: 4.8,
      colorHex: '#FBC125',
      text: card.roleLabel,
      centerXSvg: 397.5,
      baselineYSvg: 756,
      letterSpacingPt: 0.65,
    })
  );

  // Member Full Name (native Helvetica-Bold clamped cleanly inside margins)
  const rawFontPx = getMemberNameFontSize(card.fullName);
  let namePt = Math.min(19.5, Math.max(12.0, rawFontPx * PT_SCALE * 1.04));
  const nameSpacingPt = 0.25;
  const maxNameWidthPt = 160;
  const measuredNamePt = measureType1TextWidthPt(
    card.fullName,
    'helvetica-bold',
    namePt,
    nameSpacingPt
  );
  if (measuredNamePt > maxNameWidthPt) {
    namePt = Math.max(11.0, namePt * (maxNameWidthPt / measuredNamePt));
  }
  chunks.push(
    buildTextStreamSegment({
      fontRef: 'F1',
      fontSizePt: namePt,
      colorHex: '#FFFFFF',
      text: card.fullName,
      centerXSvg: 397.5,
      baselineYSvg: 838,
      letterSpacingPt: nameSpacingPt,
    })
  );

  // Precision Divider Line & Diamond
  push(`${hexToRgbFrac('#334155')} RG 0.55 w\n`);
  push(`${sx(112)} ${sy(868)} m ${sx(365)} ${sy(868)} l S\n`);
  push(`${sx(430)} ${sy(868)} m ${sx(683)} ${sy(868)} l S\n`);
  push(`${hexToRgbFrac('#FBC125')} rg\n`);
  push(
    pdfPolygonPath([
      [397.5, 860],
      [405.5, 868],
      [397.5, 876],
      [389.5, 868],
    ]) + 'f\n'
  );

  // Chamfered Student ID Plate
  const idPlatePath = pdfPolygonPath([
    [190, 894],
    [605, 894],
    [623, 912],
    [623, 956],
    [605, 974],
    [190, 974],
    [172, 956],
    [172, 912],
  ]);
  push(`${hexToRgbFrac('#161A22')} rg ${idPlatePath} f\n`);
  push(`${hexToRgbFrac('#FBC125')} RG 0.8 w ${idPlatePath} S\n`);

  chunks.push(
    buildTextStreamSegment({
      fontRef: 'F3',
      fontSizePt: 10.2,
      colorHex: '#FBC125',
      text: `ID · ${card.studentId}`,
      centerXSvg: 397.5,
      baselineYSvg: 947,
      letterSpacingPt: 0.9,
    })
  );

  // Lower Diagnostic Strip
  push(
    pdfMotorOutlineOps({
      cx: 154,
      cy: 1028,
      scale: 0.44,
      strokeHex: '#E5B01F',
    })
  );
  push(`${hexToRgbFrac('#B88F20')} RG 0.65 w 1 J 1 j\n`);
  const footWave: [number, number][] = [
    [212, 1028], [292, 1028], [308, 1014], [322, 1042], [336, 1008],
    [350, 1048], [364, 1016], [378, 1034], [394, 1028], [584, 1028],
  ];
  push(
    footWave
      .map(([x, y], i) => `${sx(x)} ${sy(y)} ${i === 0 ? 'm' : 'l'}`)
      .join(' ') + ' S\n'
  );

  push(`${hexToRgbFrac('#FBC125')} rg ${pdfRoundedRectPath(602, 1008, 104, 36, 6)} f\n`);
  chunks.push(
    buildTextStreamSegment({
      fontRef: 'F3',
      fontSizePt: 4.5,
      colorHex: '#0F0F0F',
      text: '10334',
      centerXSvg: 654,
      baselineYSvg: 1032,
      letterSpacingPt: 0.4,
    })
  );

  // Bottom Technical Footer
  push(`${hexToRgbFrac('#262C38')} RG 0.45 w ${sx(68)} ${sy(1064)} m ${sx(727)} ${sy(1064)} l S\n`);
  chunks.push(
    buildTextStreamSegment({
      fontRef: 'F3',
      fontSizePt: 3.9,
      colorHex: '#94A3B8',
      text: card.footerLabel,
      centerXSvg: 397.5,
      baselineYSvg: 1095,
      letterSpacingPt: 0.3,
    })
  );

  return concatBytes(chunks);
}

/**
 * Generates a genuine multi-page PDF with real PDF vector geometry, standard
 * editable WinAnsi Type1 text operators, and separate /SMask transparent images
 * so Canva converts every card into editable shapes, text boxes, and photos.
 */
export function buildEditableCanvaIdsPdf(
  cards: CanvaEditableCardInput[],
  stemLogo: PdfImageWithAlpha
): Uint8Array {
  if (cards.length === 0) {
    throw new Error('At least one card is required for PDF export');
  }

  const header = new Uint8Array([
    0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a,
    0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a,
  ]);

  // Fixed shared object numbers:
  // 1: Catalog, 2: Pages, 3: Helvetica-Bold, 4: Courier-Bold
  // 5: STEM Logo SMask, 6: STEM Logo Image
  const pageObjNums = cards.map((_, idx) => 7 + idx * 4);
  const kidRefs = pageObjNums.map((n) => `${n} 0 R`).join(' ');

  const objects: { num: number; bytes: Uint8Array }[] = [];

  objects.push({
    num: 1,
    bytes: asciiBytes('1 0 obj\n<</Type /Catalog /Pages 2 0 R>>\nendobj\n'),
  });
  objects.push({
    num: 2,
    bytes: asciiBytes(
      `2 0 obj\n<</Type /Pages /Count ${cards.length} /Kids [${kidRefs}]>>\nendobj\n`
    ),
  });
  objects.push({
    num: 3,
    bytes: asciiBytes(
      '3 0 obj\n<</Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding>>\nendobj\n'
    ),
  });
  objects.push({
    num: 4,
    bytes: asciiBytes(
      '4 0 obj\n<</Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding>>\nendobj\n'
    ),
  });

  // Shared STEM Logo SMask (5) and RGB Image (6)
  const logoMaskFilter = stemLogo.alphaCompressed ? '/Filter /FlateDecode ' : '';
  objects.push({
    num: 5,
    bytes: concatBytes([
      asciiBytes(
        `5 0 obj\n<</Type /XObject /Subtype /Image /Width ${stemLogo.width} /Height ${stemLogo.height} /ColorSpace /DeviceGray /BitsPerComponent 8 ${logoMaskFilter}/Length ${stemLogo.alphaMaskBytes.length}>>\nstream\n`
      ),
      stemLogo.alphaMaskBytes,
      asciiBytes('\nendstream\nendobj\n'),
    ]),
  });
  objects.push({
    num: 6,
    bytes: concatBytes([
      asciiBytes(
        `6 0 obj\n<</Type /XObject /Subtype /Image /Width ${stemLogo.width} /Height ${stemLogo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /SMask 5 0 R /Length ${stemLogo.rgbJpegBytes.length}>>\nstream\n`
      ),
      stemLogo.rgbJpegBytes,
      asciiBytes('\nendstream\nendobj\n'),
    ]),
  });

  // Per-card objects: Page, Content, Portrait SMask, Portrait Image
  cards.forEach((entry, idx) => {
    const pageNum = 7 + idx * 4;
    const contentNum = pageNum + 1;
    const maskNum = pageNum + 2;
    const imgNum = pageNum + 3;
    const portraitName = `ImP${idx + 1}`;

    const streamBytes = buildCardContentStream(entry.card, 'ImLogo', portraitName);

    objects.push({
      num: pageNum,
      bytes: asciiBytes(
        `${pageNum} 0 obj\n<</Type /Page /Parent 2 0 R /MediaBox [0 0 ${ID_CARD_WIDTH_PT} ${ID_CARD_HEIGHT_PT}] /Resources <</Font <</F1 3 0 R /F3 4 0 R>> /XObject <</ImLogo 6 0 R /${portraitName} ${imgNum} 0 R>>>> /Contents ${contentNum} 0 R>>\nendobj\n`
      ),
    });

    objects.push({
      num: contentNum,
      bytes: concatBytes([
        asciiBytes(`${contentNum} 0 obj\n<</Length ${streamBytes.length}>>\nstream\n`),
        streamBytes,
        asciiBytes('\nendstream\nendobj\n'),
      ]),
    });

    const pMaskFilter = entry.portrait.alphaCompressed ? '/Filter /FlateDecode ' : '';
    objects.push({
      num: maskNum,
      bytes: concatBytes([
        asciiBytes(
          `${maskNum} 0 obj\n<</Type /XObject /Subtype /Image /Width ${entry.portrait.width} /Height ${entry.portrait.height} /ColorSpace /DeviceGray /BitsPerComponent 8 ${pMaskFilter}/Length ${entry.portrait.alphaMaskBytes.length}>>\nstream\n`
        ),
        entry.portrait.alphaMaskBytes,
        asciiBytes('\nendstream\nendobj\n'),
      ]),
    });

    objects.push({
      num: imgNum,
      bytes: concatBytes([
        asciiBytes(
          `${imgNum} 0 obj\n<</Type /XObject /Subtype /Image /Width ${entry.portrait.width} /Height ${entry.portrait.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /SMask ${maskNum} 0 R /Length ${entry.portrait.rgbJpegBytes.length}>>\nstream\n`
        ),
        entry.portrait.rgbJpegBytes,
        asciiBytes('\nendstream\nendobj\n'),
      ]),
    });
  });

  const chunks: Uint8Array[] = [header];
  const offsets: number[] = new Array(objects.length + 1).fill(0);
  let cursor = header.length;

  for (const obj of objects) {
    offsets[obj.num] = cursor;
    chunks.push(obj.bytes);
    cursor += obj.bytes.length;
  }

  const xrefOffset = cursor;
  let xref = `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<</Size ${offsets.length} /Root 1 0 R>>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(asciiBytes(xref));

  return concatBytes(chunks);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function svgMotorAccentMarkup(params: {
  cx: number;
  cy: number;
  rotateDeg?: number;
  flipX?: boolean;
  scale?: number;
  stroke: string;
  opacity?: number;
}): string {
  const { cx, cy, rotateDeg = 0, flipX = false, scale = 1, stroke, opacity = 1 } = params;
  const sxScale = flipX ? -scale : scale;
  return `<g transform="translate(${cx}, ${cy}) rotate(${rotateDeg}) scale(${sxScale}, ${scale})" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}">
    <rect x="-34" y="-24" width="60" height="48" rx="6" />
    <line x1="-26" y1="-14" x2="18" y2="-14" />
    <line x1="-26" y1="-5" x2="18" y2="-5" />
    <line x1="-26" y1="5" x2="18" y2="5" />
    <line x1="-26" y1="14" x2="18" y2="14" />
    <rect x="-15" y="-38" width="24" height="14" rx="2.5" />
    <line x1="-8" y1="-31" x2="2" y2="-31" />
    <path d="M -34 -22 C -48 -22, -52 -12, -52 0 C -52 12, -48 22, -34 22" />
    <line x1="-45" y1="-10" x2="-45" y2="10" />
    <path d="M 26 -20 L 36 -14 L 36 14 L 26 20" />
    <rect x="36" y="-5.5" width="22" height="11" rx="2" />
    <line x1="42" y1="-1.5" x2="54" y2="-1.5" />
    <path d="M -26 24 L -32 33 L -14 33 L -12 24" />
    <path d="M 8 24 L 6 33 L 24 33 L 18 24" />
    <path d="M 62 -11 Q 68 0 62 11" />
    <path d="M 69 -17 Q 77 0 69 17" />
  </g>`;
}

function svgRotorMarkup(params: {
  cx: number;
  cy: number;
  outerRadius: number;
  innerRadius: number;
  blades?: number;
  color: string;
  opacity: number;
}): string {
  const { cx, cy, outerRadius, innerRadius, blades = 8, color, opacity } = params;
  const parts: string[] = [];
  for (let i = 0; i < blades; i++) {
    const a0 = (i * Math.PI * 2) / blades;
    const a1 = a0 + (Math.PI * 2) / (blades * 2.3);
    const a2 = a1 + (Math.PI * 2) / (blades * 4.5);
    const a3 = ((i + 1) * Math.PI * 2) / blades;
    const pts = [
      [cx + Math.cos(a0) * innerRadius, cy + Math.sin(a0) * innerRadius],
      [cx + Math.cos(a0 + 0.08) * outerRadius, cy + Math.sin(a0 + 0.08) * outerRadius],
      [cx + Math.cos(a1) * outerRadius, cy + Math.sin(a1) * outerRadius],
      [cx + Math.cos(a2) * innerRadius, cy + Math.sin(a2) * innerRadius],
      [cx + Math.cos(a3) * innerRadius, cy + Math.sin(a3) * innerRadius],
    ];
    parts.push(`${i === 0 ? 'M' : 'L'} ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`);
    for (let k = 1; k < pts.length; k++) {
      parts.push(`L ${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}`);
    }
  }
  parts.push('Z');
  const holeR = innerRadius * 0.48;
  parts.push(
    `M ${(cx + holeR).toFixed(1)} ${cy.toFixed(1)} A ${holeR.toFixed(1)} ${holeR.toFixed(1)} 0 1 0 ${(cx - holeR).toFixed(1)} ${cy.toFixed(1)} A ${holeR.toFixed(1)} ${holeR.toFixed(1)} 0 1 0 ${(cx + holeR).toFixed(1)} ${cy.toFixed(1)} Z`
  );
  return `<g opacity="${opacity}" fill="${color}">
    <path d="${parts.join(' ')}" fill-rule="evenodd" />
    <circle cx="${cx}" cy="${cy}" r="${(innerRadius * 0.22).toFixed(1)}" />
  </g>`;
}

/**
 * Generates a clean Canva-ready SVG with flat CAD lines (no <pattern>),
 * no oversized @font-face style tags, no outer <clipPath>, and pre-cropped
 * circular portrait PNG so every element imports directly into Canva as editable layers.
 */
export function buildCanvaReadyIdSvg(params: {
  card: TeamMemberIdCard;
  portraitDataUri: string;
  stemLogoDataUri: string;
}): string {
  const { card, portraitDataUri, stemLogoDataUri } = params;
  const nameFontSize = getMemberNameFontSize(card.fullName);

  const lightGridLines: string[] = [];
  for (let gx = 32; gx < ID_CARD_VIEWBOX_WIDTH; gx += 32) {
    lightGridLines.push(`<line x1="${gx}" y1="200" x2="${gx}" y2="710" />`);
  }
  for (let gy = 224; gy <= 688; gy += 32) {
    lightGridLines.push(`<line x1="0" y1="${gy}" x2="${ID_CARD_VIEWBOX_WIDTH}" y2="${gy}" />`);
  }

  const motorLayer = card.showMotorAccents
    ? `<g id="motor-accents">
        ${svgRotorMarkup({ cx: 776, cy: 420, outerRadius: 88, innerRadius: 56, blades: 9, color: '#0F0F0F', opacity: 0.14 })}
        ${svgRotorMarkup({ cx: 24, cy: 542, outerRadius: 76, innerRadius: 48, blades: 8, color: '#0F0F0F', opacity: 0.12 })}
        ${svgMotorAccentMarkup({ cx: 112, cy: 452, rotateDeg: -10, scale: 1.08, stroke: '#0F0F0F', opacity: 0.21 })}
        ${svgMotorAccentMarkup({ cx: 684, cy: 488, rotateDeg: 9, flipX: true, scale: 1.08, stroke: '#0F0F0F', opacity: 0.21 })}
      </g>`
    : '';

  const lanyardLayer = card.showLanyardSlot
    ? `<g id="lanyard-slot">
        <rect x="341.5" y="20" width="112" height="18" rx="9" fill="#FFFFFF" stroke="#475569" stroke-width="2.5" />
        <rect x="344.5" y="23" width="106" height="12" rx="6" fill="none" stroke="#FBC125" stroke-width="1.2" opacity="0.7" />
      </g>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${ID_CARD_VIEWBOX_WIDTH}" height="${ID_CARD_VIEWBOX_HEIGHT}" viewBox="0 0 ${ID_CARD_VIEWBOX_WIDTH} ${ID_CARD_VIEWBOX_HEIGHT}">
  <rect id="card-base" x="0" y="0" width="${ID_CARD_VIEWBOX_WIDTH}" height="${ID_CARD_VIEWBOX_HEIGHT}" fill="#FFFFFF" />
  <g id="cad-grid" stroke="#CBD5E1" stroke-width="0.9" opacity="0.52">
    ${lightGridLines.join('\n    ')}
  </g>
  <g id="background-sash">
    <polygon points="0,388 ${ID_CARD_VIEWBOX_WIDTH},310 ${ID_CARD_VIEWBOX_WIDTH},608 0,686" fill="#FBC125" />
    <polygon points="0,446 155,374 190,374 0,464" fill="#E3AE1E" />
    <polygon points="620,624 795,542 795,560 656,624" fill="#E3AE1E" />
    <polygon points="0,224 102,216 0,318" fill="#0F0F0F" />
    <polygon points="795,588 795,696 688,696" fill="#0F0F0F" />
  </g>
  ${motorLayer}
  <g id="header-plate">
    <polygon points="0,0 ${ID_CARD_VIEWBOX_WIDTH},0 ${ID_CARD_VIEWBOX_WIDTH},196 0,224" fill="#12151B" />
    <polygon points="0,224 ${ID_CARD_VIEWBOX_WIDTH},196 ${ID_CARD_VIEWBOX_WIDTH},208 0,236" fill="#FBC125" />
    ${lanyardLayer}
    <circle cx="104" cy="128" r="54" fill="#FFFFFF" stroke="#FBC125" stroke-width="3" />
    <image href="${escapeXml(stemLogoDataUri)}" x="52" y="76" width="104" height="104" preserveAspectRatio="xMidYMid meet" />
    <path d="M 186 64 L 368 64 L 378 74 L 378 96 L 368 106 L 186 106 L 176 96 L 176 74 Z" fill="#FBC125" />
    <text x="277" y="93" text-anchor="middle" fill="#0F0F0F" font-family="Anton, Impact, sans-serif" font-size="26" letter-spacing="2.4">${escapeXml(card.teamNumber)}</text>
    <text x="398" y="93" fill="#E2E8F0" font-family="IBM Plex Mono, Courier New, monospace" font-size="16" font-weight="600" letter-spacing="2.2">STEM EGYPT</text>
    <text x="178" y="168" fill="#FFFFFF" font-family="Anton, Impact, sans-serif" font-size="66" letter-spacing="6">${escapeXml(card.projectAcronym)}</text>
    ${svgMotorAccentMarkup({ cx: 676, cy: 126, scale: 0.72, stroke: '#FBC125', opacity: 0.72 })}
    <polyline points="468,162 514,162 526,148 538,174 550,140 562,178 574,148 586,168 600,162 746,162" fill="none" stroke="#FBC125" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.78" />
  </g>
  <g id="portrait-medallion">
    <circle cx="397.5" cy="456" r="214" fill="#0F0F0F" stroke="#FFFFFF" stroke-width="4" />
    <circle cx="397.5" cy="456" r="201" fill="none" stroke="#FBC125" stroke-width="7" />
    <circle cx="397.5" cy="456" r="191" fill="#FFFFFF" />
    <line x1="397.5" y1="238" x2="397.5" y2="256" stroke="#FBC125" stroke-width="3.5" stroke-linecap="round" />
    <line x1="397.5" y1="656" x2="397.5" y2="674" stroke="#FBC125" stroke-width="3.5" stroke-linecap="round" />
    <line x1="179.5" y1="456" x2="197.5" y2="456" stroke="#FBC125" stroke-width="3.5" stroke-linecap="round" />
    <line x1="597.5" y1="456" x2="615.5" y2="456" stroke="#FBC125" stroke-width="3.5" stroke-linecap="round" />
    <image href="${escapeXml(portraitDataUri)}" x="209.5" y="268" width="376" height="376" preserveAspectRatio="xMidYMid slice" />
  </g>
  <g id="bottom-nameplate">
    <rect x="0" y="696" width="${ID_CARD_VIEWBOX_WIDTH}" height="438" fill="#12151B" />
    <rect x="0" y="696" width="${ID_CARD_VIEWBOX_WIDTH}" height="10" fill="#FBC125" />
    <text x="397.5" y="756" text-anchor="middle" fill="#FBC125" font-family="IBM Plex Mono, Courier New, monospace" font-size="18" font-weight="600" letter-spacing="3">${escapeXml(card.roleLabel)}</text>
    <text x="397.5" y="838" text-anchor="middle" fill="#FFFFFF" font-family="Anton, Impact, sans-serif" font-size="${nameFontSize}" letter-spacing="3">${escapeXml(card.fullName)}</text>
    <line x1="112" y1="868" x2="365" y2="868" stroke="#334155" stroke-width="2" />
    <polygon points="397.5,860 405.5,868 397.5,876 389.5,868" fill="#FBC125" />
    <line x1="430" y1="868" x2="683" y2="868" stroke="#334155" stroke-width="2" />
    <path d="M 190 894 L 605 894 L 623 912 L 623 956 L 605 974 L 190 974 L 172 956 L 172 912 Z" fill="#161A22" stroke="#FBC125" stroke-width="3" />
    <text x="397.5" y="948" text-anchor="middle" fill="#FBC125" font-family="IBM Plex Mono, Courier New, monospace" font-size="38" font-weight="700" letter-spacing="4">${escapeXml(`ID · ${card.studentId}`)}</text>
    ${svgMotorAccentMarkup({ cx: 154, cy: 1028, scale: 0.44, stroke: '#FBC125', opacity: 0.85 })}
    <polyline points="212,1028 292,1028 308,1014 322,1042 336,1008 350,1048 364,1016 378,1034 394,1028 584,1028" fill="none" stroke="#FBC125" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.65" />
    <rect x="602" y="1008" width="104" height="36" rx="6" fill="#FBC125" />
    <text x="654" y="1032" text-anchor="middle" fill="#0F0F0F" font-family="IBM Plex Mono, Courier New, monospace" font-size="16" font-weight="700" letter-spacing="1.6">10334</text>
    <line x1="68" y1="1064" x2="727" y2="1064" stroke="#262C38" stroke-width="1.5" />
    <text x="397.5" y="1095" text-anchor="middle" fill="#94A3B8" font-family="IBM Plex Mono, Courier New, monospace" font-size="14.5" font-weight="500" letter-spacing="1.4">${escapeXml(card.footerLabel)}</text>
    <rect x="0" y="1122" width="${ID_CARD_VIEWBOX_WIDTH}" height="12" fill="#FBC125" />
  </g>
</svg>`;
}
