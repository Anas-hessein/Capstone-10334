import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Image as ImageIcon,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import anasHessenCutoutImg from '../assets/images/anas_hessen_cutout.png';
import moeEgyptLogoImg from '../assets/images/moe_egypt_logo.png';
import mpdsBrochureUnitImg from '../assets/images/mpds_brochure_unit.png';
import stemEgyptLogoImg from '../assets/images/stem_egypt_logo.png';
import {
  DEFAULT_LOGBOOK_COVER_CONTENT,
  LOGBOOK_VIEWBOX_HEIGHT,
  LOGBOOK_VIEWBOX_WIDTH,
  LogbookCoverContent,
} from '../cad/logbookCoverData';
import { buildSinglePageA4PortraitPdf } from '../cad/pdfWrapper';
import {
  renderSvgToCanvas,
  serializeSvgForExport,
  triggerBinaryDownload,
} from '../cad/svgExportUtils';

interface LogbookCoverModalProps {
  open: boolean;
  onClose: () => void;
}

const EXPORT_WIDTH = 2480;
const EXPORT_HEIGHT = 3508;

function MotorOutlineGraphic({
  cx,
  cy,
  rotateDeg = 0,
  flipX = false,
  scale = 1,
  stroke = '#0F0F0F',
  opacity = 1,
}: {
  cx: number;
  cy: number;
  rotateDeg?: number;
  flipX?: boolean;
  scale?: number;
  stroke?: string;
  opacity?: number;
}) {
  const sx = flipX ? -scale : scale;
  return (
    <g
      transform={`translate(${cx}, ${cy}) rotate(${rotateDeg}) scale(${sx}, ${scale})`}
      fill="none"
      stroke={stroke}
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    >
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
    </g>
  );
}

function MotorRotorWheelGraphic({
  cx,
  cy,
  outerRadius,
  innerRadius,
  blades = 8,
  color = '#0F0F0F',
  opacity = 1,
}: {
  cx: number;
  cy: number;
  outerRadius: number;
  innerRadius: number;
  blades?: number;
  color?: string;
  opacity?: number;
}) {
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
    `M ${(cx + holeR).toFixed(1)} ${cy.toFixed(1)} ` +
      `A ${holeR.toFixed(1)} ${holeR.toFixed(1)} 0 1 0 ${(cx - holeR).toFixed(1)} ${cy.toFixed(1)} ` +
      `A ${holeR.toFixed(1)} ${holeR.toFixed(1)} 0 1 0 ${(cx + holeR).toFixed(1)} ${cy.toFixed(1)} Z`
  );
  return (
    <g opacity={opacity} fill={color}>
      <path d={parts.join(' ')} fillRule="evenodd" />
      <circle cx={cx} cy={cy} r={innerRadius * 0.22} />
    </g>
  );
}

function SolidMotorBadgeIcon({
  cx,
  cy,
  scale = 0.48,
  color = '#0F0F0F',
}: {
  cx: number;
  cy: number;
  scale?: number;
  color?: string;
}) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`} fill={color}>
      <rect x="-34" y="-23" width="60" height="46" rx="6" />
      <rect x="-14" y="-36" width="22" height="14" rx="2.5" />
      <path d="M -34 -20 C -47 -20, -51 -11, -51 0 C -51 11, -47 20, -34 20 Z" />
      <path d="M 26 -18 L 36 -12 L 36 12 L 26 18 Z" />
      <rect x="36" y="-5" width="21" height="10" rx="2" />
      <path d="M -25 23 L -31 32 L -13 32 L -11 23 Z" />
      <path d="M 9 23 L 7 32 L 25 32 L 19 23 Z" />
      <path d="M 62 -10 Q 68 0 62 10" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M 69 -16 Q 77 0 69 16" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
    </g>
  );
}

export const LogbookCoverModal: React.FC<LogbookCoverModalProps> = ({
  open,
  onClose,
}) => {
  const [content, setContent] = useState<LogbookCoverContent>(
    DEFAULT_LOGBOOK_COVER_CONTENT
  );
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [exportingKind, setExportingKind] = useState<'pdf' | 'png' | 'svg' | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (document.fonts?.ready) {
      void document.fonts.ready;
    }
  }, [open]);

  if (!open) return null;

  const safeFileSlug =
    `${content.studentName}_${content.teamNumber}_${content.projectAcronym}`
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Team_10334_Logbook_Cover';

  const handleDownloadSvg = async () => {
    if (!svgRef.current) return;
    setExportingKind('svg');
    try {
      const svgText = await serializeSvgForExport(svgRef.current);
      const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      triggerBinaryDownload(blob, `${safeFileSlug}_Logbook_Cover.svg`);
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadPng = async () => {
    if (!svgRef.current) return;
    setExportingKind('png');
    try {
      const canvas = await renderSvgToCanvas(
        svgRef.current,
        EXPORT_WIDTH,
        EXPORT_HEIGHT,
        '#ffffff'
      );
      if (!canvas) return;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) return;
      triggerBinaryDownload(blob, `${safeFileSlug}_Logbook_Cover_300dpi.png`);
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!svgRef.current) return;
    setExportingKind('pdf');
    try {
      const canvas = await renderSvgToCanvas(
        svgRef.current,
        EXPORT_WIDTH,
        EXPORT_HEIGHT,
        '#ffffff'
      );
      if (!canvas) return;
      const jpegBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.94)
      );
      if (!jpegBlob) return;
      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const pdfBytes = buildSinglePageA4PortraitPdf(
        jpegBytes,
        EXPORT_WIDTH,
        EXPORT_HEIGHT
      );
      const pdfBuffer = pdfBytes.buffer.slice(
        pdfBytes.byteOffset,
        pdfBytes.byteOffset + pdfBytes.byteLength
      ) as ArrayBuffer;
      const pdfBlob = new Blob([pdfBuffer], { type: 'application/pdf' });
      triggerBinaryDownload(pdfBlob, `${safeFileSlug}_Logbook_Cover.pdf`);
    } finally {
      setExportingKind(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Team 10334 M.P.D.S Engineering Logbook Cover"
    >
      <div className="relative flex flex-col w-full max-w-6xl max-h-[94vh] rounded-2xl border border-white/12 bg-[#161920] shadow-2xl overflow-hidden">
        {/* Modal Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5 bg-[#12151b] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white truncate">
                Team 10334 · M.P.D.S Engineering Logbook Cover
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                A4 Portrait (595.5 × 842.25 pt) · {content.studentName} ({content.studentNo})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEditorOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                editorOpen
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-white/12 bg-[#1b1f28] text-slate-200 hover:bg-white/10'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {editorOpen ? 'Hide Text Editor' : 'Edit Cover Text'}
            </button>

            <button
              type="button"
              disabled={exportingKind !== null}
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1b1f28] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              .SVG
            </button>

            <button
              type="button"
              disabled={exportingKind !== null}
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1b1f28] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              .PNG
            </button>

            <button
              type="button"
              disabled={exportingKind !== null}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              {exportingKind === 'pdf' ? 'Generating PDF…' : 'Download Cover .PDF'}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Logbook Cover dialog"
              className="rounded-lg border border-white/12 bg-[#1b1f28] p-1.5 text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: Live Portrait Preview + Optional Sidebar Editor */}
        <div className="flex flex-1 min-h-0 overflow-hidden bg-[#0e1015]">
          <div className="flex-1 overflow-auto p-4 md:p-6 flex justify-center items-start">
            <div
              className="w-full max-w-[600px] shadow-[0_20px_60px_rgba(0,0,0,0.65)] rounded-sm overflow-hidden border border-white/10 bg-white"
              style={{ aspectRatio: `${LOGBOOK_VIEWBOX_WIDTH} / ${LOGBOOK_VIEWBOX_HEIGHT}` }}
            >
              <svg
                ref={svgRef}
                xmlns="http://www.w3.org/2000/svg"
                viewBox={`0 0 ${LOGBOOK_VIEWBOX_WIDTH} ${LOGBOOK_VIEWBOX_HEIGHT}`}
                className="w-full h-full block select-none"
              >
                <defs>
                  <linearGradient id="mpdsGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FDD14A" />
                    <stop offset="52%" stopColor="#FBC125" />
                    <stop offset="100%" stopColor="#E9A80E" />
                  </linearGradient>

                  <linearGradient id="mpdsDarkGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#17191F" />
                    <stop offset="100%" stopColor="#0C0D10" />
                  </linearGradient>

                  <pattern
                    id="cadBlueprintGrid"
                    width="40"
                    height="40"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="1"
                      opacity="0.55"
                    />
                  </pattern>

                  <pattern
                    id="darkCadGrid"
                    width="36"
                    height="36"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 36 0 L 0 0 0 36"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="0.9"
                      opacity="0.06"
                    />
                  </pattern>

                  <clipPath id="portraitAnasClip">
                    <rect x="370" y="592" width="500" height="786" />
                  </clipPath>

                  <clipPath id="coverPageClip">
                    <rect
                      x="0"
                      y="0"
                      width={LOGBOOK_VIEWBOX_WIDTH}
                      height={LOGBOOK_VIEWBOX_HEIGHT}
                    />
                  </clipPath>
                </defs>

                <g clipPath="url(#coverPageClip)">
                  {/* Crisp Drafting White Base */}
                  <rect
                    x="0"
                    y="0"
                    width={LOGBOOK_VIEWBOX_WIDTH}
                    height={LOGBOOK_VIEWBOX_HEIGHT}
                    fill="#FFFFFF"
                  />
                  <rect
                    x="0"
                    y="0"
                    width={LOGBOOK_VIEWBOX_WIDTH}
                    height={650}
                    fill="url(#cadBlueprintGrid)"
                  />

                  {/* Diagonal Golden Industrial Body Field */}
                  <polygon
                    points={`0,670 ${LOGBOOK_VIEWBOX_WIDTH},548 ${LOGBOOK_VIEWBOX_WIDTH},1378 0,1378`}
                    fill="url(#mpdsGoldGrad)"
                  />
                  {/* Upper Diagonal Charcoal Accent Trim */}
                  <polygon
                    points={`0,648 ${LOGBOOK_VIEWBOX_WIDTH},526 ${LOGBOOK_VIEWBOX_WIDTH},548 0,670`}
                    fill="#0F0F0F"
                  />
                  {/* Subtle Diagonal Hazard Accent Stripes Left/Right */}
                  <g fill="#0F0F0F" opacity="0.10">
                    <polygon points="0,780 180,695 220,695 0,802" />
                    <polygon points="0,828 210,728 242,728 0,846" />
                    <polygon points="1030,662 1240,564 1240,584 1066,662" />
                    <polygon points="1078,662 1240,586 1240,606 1114,662" />
                  </g>

                  {/* Optional Industrial AC Motor Outlines & Rotor Accents */}
                  {content.showSideMotorGraphics && (
                    <g pointerEvents="none">
                      <MotorRotorWheelGraphic
                        cx={1208}
                        cy={718}
                        outerRadius={112}
                        innerRadius={72}
                        blades={9}
                        color="#0F0F0F"
                        opacity={0.14}
                      />
                      <MotorRotorWheelGraphic
                        cx={36}
                        cy={845}
                        outerRadius={88}
                        innerRadius={56}
                        blades={8}
                        color="#0F0F0F"
                        opacity={0.13}
                      />
                      <MotorOutlineGraphic
                        cx={196}
                        cy={792}
                        rotateDeg={-8}
                        scale={1.55}
                        stroke="#0F0F0F"
                        opacity={0.22}
                      />
                      <MotorOutlineGraphic
                        cx={1044}
                        cy={814}
                        rotateDeg={7}
                        flipX
                        scale={1.55}
                        stroke="#0F0F0F"
                        opacity={0.22}
                      />
                    </g>
                  )}

                  {/* Technical Corner Registration Marks & Scale Ticks */}
                  <g stroke="#0F0F0F" strokeWidth="2.5" opacity="0.28">
                    <line x1="28" y1="242" x2="72" y2="242" />
                    <line x1="1168" y1="242" x2="1212" y2="242" />
                    <line x1="28" y1="688" x2="28" y2="758" />
                    <line x1="1212" y1="688" x2="1212" y2="758" />
                  </g>

                  {/* =========================================================
                      TOP INSTITUTIONAL HEADER (STEM Egypt + MOE Seals + Team)
                     ========================================================= */}
                  {/* Top Dark Engineering Header Trim */}
                  <rect x="0" y="0" width={LOGBOOK_VIEWBOX_WIDTH} height="14" fill="#0F0F0F" />
                  <rect x="0" y="14" width={LOGBOOK_VIEWBOX_WIDTH} height="6" fill="#FBC125" />

                  {/* STEM Egypt Seal on crisp white medallion */}
                  <circle
                    cx="144"
                    cy="132"
                    r="94"
                    fill="#FFFFFF"
                    stroke="#0F0F0F"
                    strokeWidth="3"
                  />
                  <image
                    href={stemEgyptLogoImg}
                    x="56"
                    y="44"
                    width="176"
                    height="176"
                    preserveAspectRatio="xMidYMid meet"
                  />

                  {/* Ministry of Education Seal on crisp white medallion */}
                  <circle
                    cx="1096"
                    cy="132"
                    r="94"
                    fill="#FFFFFF"
                    stroke="#0F0F0F"
                    strokeWidth="3"
                  />
                  <image
                    href={moeEgyptLogoImg}
                    x="1008"
                    y="44"
                    width="176"
                    height="176"
                    preserveAspectRatio="xMidYMid meet"
                  />

                  {/* Center Institutional Team Plate */}
                  <path
                    d="M 444 60 L 796 60 L 814 78 L 814 134 L 796 152 L 444 152 L 426 134 L 426 78 Z"
                    fill="#0F0F0F"
                  />
                  <path
                    d="M 450 66 L 790 66 L 806 82 L 806 130 L 790 146 L 450 146 L 434 130 L 434 82 Z"
                    fill="none"
                    stroke="#FBC125"
                    strokeWidth="2"
                    opacity="0.7"
                  />
                  <text
                    x="620"
                    y="124"
                    textAnchor="middle"
                    fill="#FBC125"
                    fontFamily="'Anton', Impact, sans-serif"
                    fontSize="50"
                    letterSpacing="4"
                  >
                    {content.teamNumber}
                  </text>

                  <text
                    x="620"
                    y="190"
                    textAnchor="middle"
                    fill="#1E293B"
                    fontFamily="'IBM Plex Mono', monospace"
                    fontSize="19"
                    fontWeight="600"
                    letterSpacing="2.4"
                  >
                    {content.institutionSubtitle}
                  </text>

                  {/* Thin Horizontal Divider Under Institutional Lockup */}
                  <line x1="274" y1="216" x2="574" y2="216" stroke="#CBD5E1" strokeWidth="2" />
                  <polygon points="620,208 628,216 620,224 612,216" fill="#0F0F0F" />
                  <line x1="666" y1="216" x2="966" y2="216" stroke="#CBD5E1" strokeWidth="2" />

                  {/* =========================================================
                      BLACK CHAMFERED HERO TITLE PLATE (M.P.D.S)
                     ========================================================= */}
                  <path
                    d="M 88 250 L 1184 250 L 1184 522 L 1152 554 L 56 554 L 56 282 Z"
                    fill="url(#mpdsDarkGrad)"
                  />
                  <path
                    d="M 88 250 L 1184 250 L 1184 522 L 1152 554 L 56 554 L 56 282 Z"
                    fill="url(#darkCadGrid)"
                  />
                  <path
                    d="M 96 260 L 1174 260 L 1174 516 L 1146 544 L 66 544 L 66 288 Z"
                    fill="none"
                    stroke="#FBC125"
                    strokeWidth="2.5"
                    opacity="0.78"
                  />

                  {/* Subtle FFT Vibration Signal Waveform Across Bottom of Hero Plate */}
                  <polyline
                    points="88,494 210,494 232,482 248,504 264,468 278,516 294,454 310,506 328,486 356,494 884,494 904,484 920,505 936,462 952,516 968,468 984,502 1004,494 1152,494"
                    fill="none"
                    stroke="#FBC125"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.32"
                  />

                  {/* Subtle Motor Wireframes Flanking Hero Title */}
                  <MotorOutlineGraphic
                    cx={168}
                    cy={382}
                    rotateDeg={0}
                    scale={1.08}
                    stroke="#FBC125"
                    opacity={0.18}
                  />
                  <MotorOutlineGraphic
                    cx={1072}
                    cy={382}
                    rotateDeg={0}
                    flipX
                    scale={1.08}
                    stroke="#FBC125"
                    opacity={0.18}
                  />

                  {/* Main Hero Display Title */}
                  <text
                    x="620"
                    y="418"
                    textAnchor="middle"
                    fill="#FBC125"
                    fontFamily="'Anton', Impact, sans-serif"
                    fontSize="158"
                    letterSpacing="14"
                  >
                    {content.projectAcronym}
                  </text>

                  <text
                    x="620"
                    y="472"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="'Poppins', sans-serif"
                    fontSize="26"
                    fontWeight="700"
                    letterSpacing="4.5"
                  >
                    {content.projectFullName}
                  </text>

                  <text
                    x="620"
                    y="520"
                    textAnchor="middle"
                    fill="#E2E8F0"
                    fontFamily="'IBM Plex Mono', monospace"
                    fontSize="17"
                    fontWeight="500"
                    letterSpacing="1.6"
                  >
                    {content.systemHighlights}
                  </text>

                  {/* =========================================================
                      CENTER ARCHITECTURAL PORTRAIT PORTAL + FLANKING CARDS
                     ========================================================= */}
                  {/* White Chamfered Portrait Arch Frame */}
                  <path
                    d="M 418 594 L 822 594 L 856 628 L 856 1378 L 384 1378 L 384 628 Z"
                    fill="#FFFFFF"
                    stroke="#0F0F0F"
                    strokeWidth="6"
                  />
                  <path
                    d="M 426 606 L 814 606 L 844 636 L 844 1372 L 396 1372 L 396 636 Z"
                    fill="url(#cadBlueprintGrid)"
                    stroke="#FBC125"
                    strokeWidth="3"
                  />
                  {/* Subtle Top Accent Bar Inside Portrait Frame */}
                  <rect x="530" y="606" width="180" height="8" fill="#0F0F0F" />

                  {/* Left Card: Diagnostic Scope (Dark Matte Plate) */}
                  <g>
                    <rect
                      x="44"
                      y="936"
                      width="314"
                      height="390"
                      rx="18"
                      fill="#0F0F0F"
                      stroke="#FFFFFF"
                      strokeWidth="3"
                    />
                    <path
                      d="M 44 954 Q 44 936 62 936 L 340 936 Q 358 936 358 954 L 358 994 L 44 994 Z"
                      fill="#1D2028"
                    />
                    <line x1="44" y1="994" x2="358" y2="994" stroke="#FBC125" strokeWidth="2.5" />
                    <text
                      x="68"
                      y="973"
                      fill="#FBC125"
                      fontFamily="'Poppins', sans-serif"
                      fontSize="17"
                      fontWeight="700"
                      letterSpacing="1.6"
                    >
                      {content.leftCardLabel}
                    </text>

                    {content.leftCardItems.slice(0, 4).map((item, idx) => {
                      const rowY = 1044 + idx * 54;
                      return (
                        <g key={idx}>
                          <rect
                            x="68"
                            y={rowY - 12}
                            width="10"
                            height="10"
                            rx="2"
                            fill="#FBC125"
                          />
                          <text
                            x="90"
                            y={rowY - 2}
                            fill="#F1F5F9"
                            fontFamily="'Poppins', sans-serif"
                            fontSize="15"
                            fontWeight="500"
                          >
                            {item.slice(0, 32)}
                          </text>
                          {idx < 3 && (
                            <line
                              x1="68"
                              y1={rowY + 22}
                              x2="334"
                              y2={rowY + 22}
                              stroke="#2A2F3B"
                              strokeWidth="1.2"
                            />
                          )}
                        </g>
                      );
                    })}

                    {/* Mini AC Motor + Signal Trace at Card Bottom */}
                    <rect
                      x="64"
                      y="1256"
                      width="274"
                      height="50"
                      rx="10"
                      fill="#181B22"
                      stroke="#2E3442"
                      strokeWidth="1.2"
                    />
                    <MotorOutlineGraphic
                      cx={104}
                      cy={1281}
                      scale={0.36}
                      stroke="#FBC125"
                      opacity={0.95}
                    />
                    <polyline
                      points="154,1282 184,1282 194,1270 202,1294 210,1264 218,1298 228,1274 238,1282 262,1282 272,1272 280,1292 288,1268 296,1294 306,1282 324,1282"
                      fill="none"
                      stroke="#FBC125"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>

                  {/* Right Card: 3D Printed M.P.D.S Enclosure Unit */}
                  {content.showMpdsUnitBadge && (
                    <g>
                      <rect
                        x="882"
                        y="936"
                        width="314"
                        height="390"
                        rx="18"
                        fill="#0F0F0F"
                        stroke="#FFFFFF"
                        strokeWidth="3"
                      />
                      <path
                        d="M 882 954 Q 882 936 900 936 L 1178 936 Q 1196 936 1196 954 L 1196 994 L 882 994 Z"
                        fill="#1D2028"
                      />
                      <line x1="882" y1="994" x2="1196" y2="994" stroke="#FBC125" strokeWidth="2.5" />
                      <text
                        x="1039"
                        y="973"
                        textAnchor="middle"
                        fill="#FBC125"
                        fontFamily="'Poppins', sans-serif"
                        fontSize="17"
                        fontWeight="700"
                        letterSpacing="2"
                      >
                        {content.unitCardTitle}
                      </text>

                      <circle cx="1039" cy="1136" r="108" fill="#1A1E26" />
                      <image
                        href={mpdsBrochureUnitImg}
                        x="917"
                        y="1014"
                        width="244"
                        height="244"
                        preserveAspectRatio="xMidYMid meet"
                      />

                      <text
                        x="1039"
                        y="1295"
                        textAnchor="middle"
                        fill="#E2E8F0"
                        fontFamily="'IBM Plex Mono', monospace"
                        fontSize="16"
                        fontWeight="600"
                        letterSpacing="1.2"
                      >
                        {content.unitCardSpecs}
                      </text>
                    </g>
                  )}

                  {/* Anas Hessen Cutout Anchored Cleanly Behind Bottom Bar */}
                  <g clipPath="url(#portraitAnasClip)">
                    <image
                      href={anasHessenCutoutImg}
                      x="420"
                      y="626"
                      width="400"
                      height="768"
                      preserveAspectRatio="xMidYMid meet"
                    />
                  </g>

                  {/* =========================================================
                      BOTTOM INDUSTRIAL NAMEPLATE & LOGBOOK STAMP
                     ========================================================= */}
                  <rect
                    x="0"
                    y="1372"
                    width={LOGBOOK_VIEWBOX_WIDTH}
                    height="382"
                    fill="url(#mpdsDarkGrad)"
                  />
                  {/* Golden Precision Divider Stripe */}
                  <rect x="0" y="1372" width={LOGBOOK_VIEWBOX_WIDTH} height="12" fill="#FBC125" />
                  <rect x="0" y="1384" width={LOGBOOK_VIEWBOX_WIDTH} height="3" fill="#FFFFFF" opacity="0.22" />

                  {/* Left Author Identity Block */}
                  <text
                    x="68"
                    y="1450"
                    fill="#94A3B8"
                    fontFamily="'IBM Plex Mono', monospace"
                    fontSize="18"
                    fontWeight="600"
                    letterSpacing="3.4"
                  >
                    {content.studentRoleLabel}
                  </text>

                  <text
                    x="68"
                    y="1540"
                    fill="#FFFFFF"
                    fontFamily="'Anton', Impact, sans-serif"
                    fontSize="82"
                    letterSpacing="3"
                  >
                    {content.studentName}
                  </text>

                  <line x1="68" y1="1564" x2="680" y2="1564" stroke="#2D3340" strokeWidth="2" />

                  <text
                    x="68"
                    y="1612"
                    fill="#FBC125"
                    fontFamily="'IBM Plex Mono', monospace"
                    fontSize="30"
                    fontWeight="600"
                    letterSpacing="2.4"
                  >
                    {content.studentNo}
                  </text>

                  {/* Right Chamfered Golden LOGBOOK Stamp Plate */}
                  <path
                    d="M 822 1424 L 1180 1424 L 1180 1604 L 1152 1632 L 794 1632 L 794 1452 Z"
                    fill="url(#mpdsGoldGrad)"
                  />
                  <path
                    d="M 828 1434 L 1170 1434 L 1170 1598 L 1146 1622 L 804 1622 L 804 1458 Z"
                    fill="none"
                    stroke="#0F0F0F"
                    strokeWidth="2.5"
                    opacity="0.85"
                  />

                  <SolidMotorBadgeIcon cx={987} cy={1466} scale={0.44} color="#0F0F0F" />

                  <text
                    x="987"
                    y="1562"
                    textAnchor="middle"
                    fill="#0F0F0F"
                    fontFamily="'Anton', Impact, sans-serif"
                    fontSize="74"
                    letterSpacing="6"
                  >
                    {content.logbookHeading}
                  </text>

                  <text
                    x="987"
                    y="1604"
                    textAnchor="middle"
                    fill="#0F0F0F"
                    fontFamily="'IBM Plex Mono', monospace"
                    fontSize="17"
                    fontWeight="700"
                    letterSpacing="2.8"
                  >
                    {content.logbookSublabel}
                  </text>

                  {/* Footer Technical Caption Rule */}
                  <line x1="68" y1="1674" x2="1172" y2="1674" stroke="#282D38" strokeWidth="2" />
                  <text
                    x="620"
                    y="1712"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontFamily="'IBM Plex Mono', monospace"
                    fontSize="16"
                    fontWeight="500"
                    letterSpacing="2.1"
                  >
                    {content.footerCaption}
                  </text>
                </g>
              </svg>
            </div>
          </div>

          {/* Collapsible Text & Visual Options Editor Drawer */}
          {editorOpen && (
            <aside className="w-80 border-l border-white/10 bg-[#12151b] p-4 overflow-y-auto shrink-0 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Cover Text &amp; Layout
                </h3>
                <button
                  type="button"
                  onClick={() => setContent(DEFAULT_LOGBOOK_COVER_CONTENT)}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Team Number</span>
                  <input
                    type="text"
                    value={content.teamNumber}
                    onChange={(e) =>
                      setContent((prev) => ({ ...prev, teamNumber: e.target.value }))
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Header Subtitle</span>
                  <input
                    type="text"
                    value={content.institutionSubtitle}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        institutionSubtitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Project Acronym</span>
                  <input
                    type="text"
                    value={content.projectAcronym}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        projectAcronym: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Project Full Name</span>
                  <input
                    type="text"
                    value={content.projectFullName}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        projectFullName: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">System Highlights</span>
                  <input
                    type="text"
                    value={content.systemHighlights}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        systemHighlights: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <div className="border-t border-white/10 pt-2.5 space-y-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Student Name</span>
                    <input
                      type="text"
                      value={content.studentName}
                      onChange={(e) =>
                        setContent((prev) => ({
                          ...prev,
                          studentName: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Student Number</span>
                    <input
                      type="text"
                      value={content.studentNo}
                      onChange={(e) =>
                        setContent((prev) => ({
                          ...prev,
                          studentNo: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Document Heading</span>
                    <input
                      type="text"
                      value={content.logbookHeading}
                      onChange={(e) =>
                        setContent((prev) => ({
                          ...prev,
                          logbookHeading: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </label>
                </div>

                <div className="border-t border-white/10 pt-2.5 space-y-2">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-[11px] text-slate-300">
                      Show M.P.D.S 3D Unit Card
                    </span>
                    <input
                      type="checkbox"
                      checked={content.showMpdsUnitBadge}
                      onChange={(e) =>
                        setContent((prev) => ({
                          ...prev,
                          showMpdsUnitBadge: e.target.checked,
                        }))
                      }
                      className="accent-amber-500"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-[11px] text-slate-300">
                      Show Motor &amp; Rotor Accents
                    </span>
                    <input
                      type="checkbox"
                      checked={content.showSideMotorGraphics}
                      onChange={(e) =>
                        setContent((prev) => ({
                          ...prev,
                          showSideMotorGraphics: e.target.checked,
                        }))
                      }
                      className="accent-amber-500"
                    />
                  </label>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};
