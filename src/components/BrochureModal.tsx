import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileText,
  Image as ImageIcon,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import mpdsBrochureUnitImg from '../assets/images/mpds_brochure_unit.png';
import team10334CutoutImg from '../assets/images/team_10334_cutout.png';
import { BrochureContent, DEFAULT_BROCHURE_CONTENT } from '../cad/brochureData';
import { buildSinglePageA4LandscapePdf } from '../cad/pdfWrapper';

interface BrochureModalProps {
  open: boolean;
  onClose: () => void;
}

const BROCHURE_WIDTH = 1754;
const BROCHURE_HEIGHT = 1240;
const EXPORT_WIDTH = 3508;
const EXPORT_HEIGHT = 2480;

function wrapIntoTwoLines(text: string, maxChars: number): [string, string | null] {
  const clean = text.trim();
  if (clean.length <= maxChars) return [clean, null];
  const breakIdx = clean.lastIndexOf(' ', maxChars);
  const splitAt = breakIdx > Math.floor(maxChars * 0.4) ? breakIdx : maxChars;
  return [clean.slice(0, splitAt).trim(), clean.slice(splitAt).trim() || null];
}

async function buildInlinedFontStyleCss(): Promise<string> {
  const fontUrls = new Set<string>();
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const href = sheet.href;
      if (href && href.includes('fonts.googleapis.com')) {
        fontUrls.add(href);
      }
    } catch {
      // Cross-origin access skipped
    }
  }
  if (fontUrls.size === 0) return '';

  const cssBlocks = await Promise.all(
    Array.from(fontUrls).map(async (cssUrl) => {
      try {
        const res = await fetch(cssUrl);
        if (!res.ok) return '';
        let css = await res.text();
        const urlMatches = Array.from(css.matchAll(/url\((https:\/\/[^)]+)\)/g));
        const uniqueAssetUrls = Array.from(new Set(urlMatches.map((m) => m[1])));
        const dataMap = new Map<string, string>();
        await Promise.all(
          uniqueAssetUrls.map(async (assetUrl) => {
            try {
              const fontRes = await fetch(assetUrl);
              if (!fontRes.ok) return;
              const blob = await fontRes.blob();
              const dataUri = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(String(reader.result));
                reader.onerror = reject;
                reader.readAsDataURL(blob);
              });
              dataMap.set(assetUrl, dataUri);
            } catch {
              // Ignore failed single font subset
            }
          })
        );
        for (const [remoteUrl, dataUri] of dataMap.entries()) {
          css = css.split(remoteUrl).join(dataUri);
        }
        return css;
      } catch {
        return '';
      }
    })
  );

  return cssBlocks.filter(Boolean).join('\n');
}

async function serializeBrochureSvg(svgEl: SVGSVGElement): Promise<string> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  // Strip preview-only fold guides before exporting
  clone.querySelectorAll('[data-export-ignore="true"]').forEach((node) => node.remove());

  const [embeddedFontCss] = await Promise.all([
    buildInlinedFontStyleCss(),
    Promise.all(
      Array.from(clone.querySelectorAll('image')).map(async (imgNode) => {
        const href =
          imgNode.getAttribute('href') ||
          imgNode.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
        if (!href || href.startsWith('data:')) return;
        try {
          const res = await fetch(href);
          const blob = await res.blob();
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          imgNode.setAttribute('href', dataUrl);
        } catch {
          // Keep original href on fallback
        }
      })
    ),
  ]);

  if (embeddedFontCss) {
    const defs =
      clone.querySelector('defs') ??
      clone.insertBefore(
        document.createElementNS('http://www.w3.org/2000/svg', 'defs'),
        clone.firstChild
      );
    const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    styleEl.textContent = embeddedFontCss;
    defs.insertBefore(styleEl, defs.firstChild);
  }

  return new XMLSerializer().serializeToString(clone);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const BrochureModal: React.FC<BrochureModalProps> = ({ open, onClose }) => {
  const [content, setContent] = useState<BrochureContent>(DEFAULT_BROCHURE_CONTENT);
  const [showFoldGuides, setShowFoldGuides] = useState<boolean>(false);
  const [editOpen, setEditOpen] = useState<boolean>(false);
  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const updateField = <K extends keyof BrochureContent>(key: K, value: string) => {
    setContent((prev) => ({ ...prev, [key]: value }));
  };

  const renderBrochureCanvas = async (): Promise<HTMLCanvasElement | null> => {
    if (!svgRef.current) return null;
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const svgText = await serializeBrochureSvg(svgRef.current);
    const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = EXPORT_WIDTH;
      canvas.height = EXPORT_HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const handleDownloadPng = async () => {
    setExporting('png');
    try {
      const canvas = await renderBrochureCanvas();
      if (!canvas) return;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob) {
        triggerDownload(blob, 'M.P.D.S_Team_10334_Brochure_Filled.png');
      }
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    setExporting('pdf');
    try {
      const canvas = await renderBrochureCanvas();
      if (!canvas) return;
      const jpegBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.96)
      );
      if (!jpegBlob) return;
      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const pdfBytes = buildSinglePageA4LandscapePdf(
        jpegBytes,
        EXPORT_WIDTH,
        EXPORT_HEIGHT
      );
      const pdfBuffer = pdfBytes.buffer.slice(
        pdfBytes.byteOffset,
        pdfBytes.byteOffset + pdfBytes.byteLength
      ) as ArrayBuffer;
      triggerDownload(
        new Blob([pdfBuffer], { type: 'application/pdf' }),
        'M.P.D.S_Team_10334_Brochure_Filled.pdf'
      );
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadSvg = async () => {
    if (!svgRef.current) return;
    const svgText = await serializeBrochureSvg(svgRef.current);
    triggerDownload(
      new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }),
      'M.P.D.S_Team_10334_Brochure_Filled.svg'
    );
  };

  const row1Lines = wrapIntoTwoLines(content.contactRow1Value, 32);
  const row2Lines = wrapIntoTwoLines(content.contactRow2Value, 32);
  const row3Lines = wrapIntoTwoLines(content.contactRow3Value, 32);
  const row4Lines = wrapIntoTwoLines(content.contactRow4Value, 32);

  const contactRows = [
    {
      cy: 560,
      circleFill: '#F7BC1D',
      iconFill: '#1C1B19',
      label: content.contactRow1Label,
      lines: row1Lines,
      kind: 'users' as const,
    },
    {
      cy: 720,
      circleFill: '#1C1B19',
      iconFill: '#FFFFFF',
      label: content.contactRow2Label,
      lines: row2Lines,
      kind: 'mail' as const,
    },
    {
      cy: 880,
      circleFill: '#F7BC1D',
      iconFill: '#1C1B19',
      label: content.contactRow3Label,
      lines: row3Lines,
      kind: 'globe' as const,
    },
    {
      cy: 1040,
      circleFill: '#1C1B19',
      iconFill: '#FFFFFF',
      label: content.contactRow4Label,
      lines: row4Lines,
      kind: 'pin' as const,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="brochure-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-xl border border-white/15 bg-[#161920] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[#161920]/95 px-5 py-3 backdrop-blur">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="h-4.5 w-4.5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 id="brochure-modal-title" className="text-base font-semibold text-white truncate">
                Team 10334 — M.P.D.S Tri-Fold Brochure
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                A4 Landscape (297 × 210 mm) · View only
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowFoldGuides((prev) => !prev)}
              aria-pressed={showFoldGuides}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                showFoldGuides
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-white/15 bg-[#1c2029] text-slate-300 hover:text-white'
              }`}
            >
              Fold Guides
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close brochure viewer"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Optional Collapsible Inline Text Customizer */}
          {editOpen && (
            <section
              aria-label="Brochure text fields"
              className="rounded-xl border border-white/12 bg-[#11141b] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Customize Brochure Details Before Printing / Downloading
                </h3>
                <button
                  type="button"
                  onClick={() => setContent(DEFAULT_BROCHURE_CONTENT)}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Defaults
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400 block">Left Card Row 1 Label / Value</span>
                  <input
                    type="text"
                    value={content.contactRow1Label}
                    onChange={(e) => updateField('contactRow1Label', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                  <input
                    type="text"
                    value={content.contactRow1Value}
                    onChange={(e) => updateField('contactRow1Value', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Left Card Row 2 (Email / Phone)</span>
                  <input
                    type="text"
                    value={content.contactRow2Label}
                    onChange={(e) => updateField('contactRow2Label', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                  <input
                    type="text"
                    value={content.contactRow2Value}
                    onChange={(e) => updateField('contactRow2Value', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Left Card Row 3 (Platform / Site)</span>
                  <input
                    type="text"
                    value={content.contactRow3Label}
                    onChange={(e) => updateField('contactRow3Label', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                  <input
                    type="text"
                    value={content.contactRow3Value}
                    onChange={(e) => updateField('contactRow3Value', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Left Card Row 4 (Location)</span>
                  <input
                    type="text"
                    value={content.contactRow4Label}
                    onChange={(e) => updateField('contactRow4Label', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                  <input
                    type="text"
                    value={content.contactRow4Value}
                    onChange={(e) => updateField('contactRow4Value', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Timeline Pill (Center)</span>
                  <input
                    type="text"
                    value={content.timelinePillText}
                    onChange={(e) => updateField('timelinePillText', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Cover Eyebrow</span>
                  <input
                    type="text"
                    value={content.coverEyebrow}
                    onChange={(e) => updateField('coverEyebrow', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Cover Tagline</span>
                  <input
                    type="text"
                    value={content.coverTagline}
                    onChange={(e) => updateField('coverTagline', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Bottom Specs Line 1</span>
                  <input
                    type="text"
                    value={content.footerLine1}
                    onChange={(e) => updateField('footerLine1', e.target.value)}
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                </label>
              </div>
            </section>
          )}

          {/* Tri-Fold Brochure Vector Canvas (Exact A4 Landscape 1754x1240) */}
          <div className="rounded-xl border border-white/15 bg-white overflow-hidden shadow-2xl">
            <svg
              ref={svgRef}
              xmlns="http://www.w3.org/2000/svg"
              viewBox={`0 0 ${BROCHURE_WIDTH} ${BROCHURE_HEIGHT}`}
              className="w-full h-auto block select-none"
            >
              <defs>
                {/* Soft bottom fade mask on Team 10334 group cutout so torsos blend smoothly into the pill */}
                <linearGradient id="teamFadeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="82%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <mask id="teamBottomFadeMask" maskContentUnits="objectBoundingBox">
                  <rect x="0" y="0" width="1" height="1" fill="url(#teamFadeGrad)" />
                </mask>
                <filter id="unitDropShadow" x="-8%" y="-8%" width="116%" height="120%">
                  <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#0f172a" floodOpacity="0.14" />
                </filter>
              </defs>

              {/* ============================================================ */}
              {/* PANEL 1 (LEFT): REACH OUR TEAM — Yellow + Beveled Light Card */}
              {/* ============================================================ */}
              <rect x="0" y="0" width="585" height="1240" fill="#F7BC1D" />

              <text
                x="292.5"
                y="152"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="106"
                fontFamily="'Anton', Impact, 'Arial Narrow', sans-serif"
                letterSpacing="1"
              >
                REACH
              </text>
              <text
                x="292.5"
                y="262"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="106"
                fontFamily="'Anton', Impact, 'Arial Narrow', sans-serif"
                letterSpacing="1"
              >
                OUR TEAM
              </text>
              <text
                x="292.5"
                y="316"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="22"
                fontWeight="500"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.reachSubtitleLine1}
              </text>
              <text
                x="292.5"
                y="348"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="22"
                fontWeight="500"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.reachSubtitleLine2}
              </text>

              {/* Chamfered Light Gray Contact Card */}
              <path
                d="M 42 526 L 154 414 L 431 414 L 543 526 L 543 1240 L 42 1240 Z"
                fill="#F2F2F2"
              />

              {contactRows.map((row, idx) => (
                <g key={row.kind}>
                  <circle cx="126" cy={row.cy} r="32" fill={row.circleFill} />

                  {/* Crisp Embedded Vector Icons */}
                  {row.kind === 'users' && (
                    <g fill="none" stroke={row.iconFill} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="126" cy={row.cy - 6} r="6.5" />
                      <path d="M 114 574 C 114 567, 138 567, 138 574" />
                    </g>
                  )}
                  {row.kind === 'mail' && (
                    <g fill="none" stroke={row.iconFill} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="113" y={row.cy - 10} width="26" height="20" rx="2.5" />
                      <polyline points={`113,${row.cy - 9} 126,${row.cy + 2} 139,${row.cy - 9}`} />
                    </g>
                  )}
                  {row.kind === 'globe' && (
                    <g fill="none" stroke={row.iconFill} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="126" cy={row.cy} r="13" />
                      <ellipse cx="126" cy={row.cy} rx="6" ry="13" />
                      <line x1="113" y1={row.cy} x2="139" y2={row.cy} />
                    </g>
                  )}
                  {row.kind === 'pin' && (
                    <g fill="none" stroke={row.iconFill} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d={`M 126 ${row.cy + 14} C 126 ${row.cy + 14}, 114 ${row.cy + 3}, 114 ${row.cy - 4} A 12 12 0 1 1 138 ${row.cy - 4} C 138 ${row.cy + 3}, 126 ${row.cy + 14}, 126 ${row.cy + 14} Z`} />
                      <circle cx="126" cy={row.cy - 4} r="4" />
                    </g>
                  )}

                  <text
                    x="182"
                    y={row.cy - 12}
                    fill="#1C1B19"
                    fontSize="20.5"
                    fontWeight="700"
                    fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
                  >
                    {row.label}
                  </text>
                  <text
                    x="182"
                    y={row.cy + 15}
                    fill="#334155"
                    fontSize="16"
                    fontWeight="500"
                    fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
                  >
                    {row.lines[0]}
                  </text>
                  {row.lines[1] && (
                    <text
                      x="182"
                      y={row.cy + 37}
                      fill="#334155"
                      fontSize="16"
                      fontWeight="500"
                      fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
                    >
                      {row.lines[1]}
                    </text>
                  )}

                  {idx < contactRows.length - 1 && (
                    <line
                      x1="96"
                      y1={row.cy + 80}
                      x2="492"
                      y2={row.cy + 80}
                      stroke="#BFBFBF"
                      strokeWidth="1.8"
                    />
                  )}
                </g>
              ))}

              {/* 3 Yellow Slanted Striping Accents (Bottom Right of Card) */}
              <polygon points="370,1178 400,1178 412,1204 382,1204" fill="#F7BC1D" />
              <polygon points="414,1178 444,1178 456,1204 426,1204" fill="#F7BC1D" />
              <polygon points="458,1178 488,1178 500,1204 470,1204" fill="#F7BC1D" />

              {/* ============================================================ */}
              {/* PANEL 2 (CENTER): PROJECT TIMELINE & UNIT CUTOUT             */}
              {/* ============================================================ */}
              <rect x="585" y="0" width="585" height="1240" fill="#FFFFFF" />

              <text
                x="877.5"
                y="152"
                textAnchor="middle"
                fill="#F7BC1D"
                fontSize="106"
                fontFamily="'Anton', Impact, 'Arial Narrow', sans-serif"
                letterSpacing="1"
              >
                PROJECT
              </text>
              <text
                x="877.5"
                y="262"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="106"
                fontFamily="'Anton', Impact, 'Arial Narrow', sans-serif"
                letterSpacing="1"
              >
                TIMELINE
              </text>

              {/* Step 1 */}
              <text
                x="877.5"
                y="344"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="21.5"
                fontWeight="700"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.timelineTopTitle}
              </text>
              <text
                x="877.5"
                y="374"
                textAnchor="middle"
                fill="#475569"
                fontSize="16"
                fontWeight="500"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.timelineTopSub}
              </text>

              {/* Step 2 Dark Pill */}
              <rect x="652" y="408" width="451" height="58" rx="29" fill="#1C1B19" />
              <text
                x="877.5"
                y="444"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="19.5"
                fontWeight="600"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.timelinePillText}
              </text>

              {/* Step 3 */}
              <text
                x="877.5"
                y="518"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="21.5"
                fontWeight="700"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.timelineBottomTitle}
              </text>
              <text
                x="877.5"
                y="548"
                textAnchor="middle"
                fill="#475569"
                fontSize="16"
                fontWeight="500"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.timelineBottomSub}
              </text>

              {/* Center Hero Unit Cutout */}
              <g filter="url(#unitDropShadow)">
                <image
                  href={mpdsBrochureUnitImg}
                  x="596"
                  y="580"
                  width="560"
                  height="560"
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>

              {/* Subtle Sensor Legend Footer on Center Panel */}
              <text
                x="877.5"
                y="1194"
                textAnchor="middle"
                fill="#64748B"
                fontSize="14.5"
                fontWeight="600"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                M.P.D.S Unit · 1.3&quot; OLED · USB-C · ADXL345 · SCT-013-000
              </text>

              {/* ============================================================ */}
              {/* PANEL 3 (RIGHT COVER): TEAM 10334 + M.P.D.S SUMMARY          */}
              {/* ============================================================ */}
              <rect x="1170" y="0" width="584" height="946" fill="#F7BC1D" />
              <rect x="1170" y="946" width="584" height="294" fill="#FFFFFF" />

              <text
                x="1462"
                y="84"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="15.5"
                fontWeight="700"
                letterSpacing="1"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.coverEyebrow}
              </text>

              <text
                x="1462"
                y="194"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="94"
                fontFamily="'Anton', Impact, 'Arial Narrow', sans-serif"
                letterSpacing="1"
              >
                {content.coverTitleLine1}
              </text>
              <text
                x="1462"
                y="296"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="94"
                fontFamily="'Anton', Impact, 'Arial Narrow', sans-serif"
                letterSpacing="1"
              >
                {content.coverTitleLine2}
              </text>

              <text
                x="1462"
                y="354"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="18"
                fontWeight="600"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.coverTagline}
              </text>

              {/* Team 10334 Group Photo Cutout (True Transparent RGBA) */}
              <image
                href={team10334CutoutImg}
                x="1174"
                y="458"
                width="576"
                height="444"
                preserveAspectRatio="xMidYMax meet"
                mask="url(#teamBottomFadeMask)"
              />

              {/* Yellow Team 10334 Pill Badge */}
              <rect x="1196" y="896" width="532" height="78" rx="39" fill="#F7BC1D" />
              <text
                x="1462"
                y="948"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="37"
                fontWeight="700"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.teamNumber}
              </text>

              {/* Subtle Decorative Yellow X Accent (Matching Template) */}
              <g stroke="#F7BC1D" strokeWidth="3.5" strokeLinecap="round">
                <line x1="1692" y1="1014" x2="1710" y2="1032" />
                <line x1="1710" y1="1014" x2="1692" y2="1032" />
              </g>

              {/* Bottom White Specs Block (Replacing xxxxxxxx placeholders) */}
              <text
                x="1462"
                y="1054"
                textAnchor="middle"
                fill="#1C1B19"
                fontSize="21"
                fontWeight="700"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.footerHeading}
              </text>
              <text
                x="1462"
                y="1094"
                textAnchor="middle"
                fill="#334155"
                fontSize="16.5"
                fontWeight="500"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.footerLine1}
              </text>
              <text
                x="1462"
                y="1124"
                textAnchor="middle"
                fill="#334155"
                fontSize="16.5"
                fontWeight="500"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.footerLine2}
              </text>
              <text
                x="1462"
                y="1154"
                textAnchor="middle"
                fill="#334155"
                fontSize="16.5"
                fontWeight="500"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.footerLine3}
              </text>

              {/* Optional Tri-Fold Dashed Lines (Excluded from Downloaded Files) */}
              {showFoldGuides && (
                <g data-export-ignore="true">
                  <line
                    x1="585"
                    y1="0"
                    x2="585"
                    y2="1240"
                    stroke="#0F172A"
                    strokeWidth="2"
                    strokeDasharray="10 8"
                    opacity="0.45"
                  />
                  <line
                    x1="1170"
                    y1="0"
                    x2="1170"
                    y2="1240"
                    stroke="#0F172A"
                    strokeWidth="2"
                    strokeDasharray="10 8"
                    opacity="0.45"
                  />
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
