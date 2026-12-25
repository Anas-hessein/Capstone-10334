import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  Image as ImageIcon,
  LayoutGrid,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { getMotorSvgAssets, MotorSvgAssetSpec } from '../cad/motorSvgAssets';
import {
  BMC_CARD_TITLES,
  BMC_VIEWBOX_HEIGHT,
  BMC_VIEWBOX_WIDTH,
  BusinessModelBlockId,
  BusinessModelCanvasContent,
  DEFAULT_BUSINESS_MODEL_CONTENT,
  wrapBlockBullets,
} from '../cad/businessModelData';
import {
  buildSinglePagePdf,
  WIDESCREEN_16_9_HEIGHT_PT,
  WIDESCREEN_16_9_WIDTH_PT,
} from '../cad/pdfWrapper';
import {
  renderSvgToCanvas,
  serializeSvgForExport,
  triggerBinaryDownload,
} from '../cad/svgExportUtils';

interface BusinessModelModalProps {
  open: boolean;
  onClose: () => void;
}

const EXPORT_WIDTH = 3840;
const EXPORT_HEIGHT = 2160;

const EDITABLE_BLOCK_ORDER: BusinessModelBlockId[] = [
  'keyPartners',
  'keyActivities',
  'keyResources',
  'valuePropositions',
  'customerRelationship',
  'channels',
  'customerSegment',
  'costStructure',
  'revenueStreams',
];

function cardOutlinePath(
  x: number,
  y: number,
  w: number,
  h: number,
  bottomRadius = 22
): string {
  const r = bottomRadius;
  return [
    `M ${x} ${y}`,
    `L ${x + w} ${y}`,
    `L ${x + w} ${y + h - r}`,
    `Q ${x + w} ${y + h} ${x + w - r} ${y + h}`,
    `L ${x + r} ${y + h}`,
    `Q ${x} ${y + h} ${x} ${y + h - r}`,
    'Z',
  ].join(' ');
}

/**
 * Crisp outlined AC induction motor vector accent (stator cooling fins, fan cowl,
 * mounting base, top junction box, and drive shaft) replacing decorative stars.
 */
function MotorOutlineAccent({
  cx,
  cy,
  rotateDeg,
  flipX = false,
  scale = 1,
}: {
  cx: number;
  cy: number;
  rotateDeg: number;
  flipX?: boolean;
  scale?: number;
}) {
  const sx = flipX ? -scale : scale;
  return (
    <g
      transform={`translate(${cx}, ${cy}) rotate(${rotateDeg}) scale(${sx}, ${scale})`}
      fill="none"
      stroke="#0F0F0F"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Main Stator Housing */}
      <rect x="-34" y="-24" width="60" height="48" rx="6" />
      {/* Cooling Fins on Housing */}
      <line x1="-26" y1="-14" x2="18" y2="-14" />
      <line x1="-26" y1="-5" x2="18" y2="-5" />
      <line x1="-26" y1="5" x2="18" y2="5" />
      <line x1="-26" y1="14" x2="18" y2="14" />
      {/* Top Mounted M.P.D.S / Terminal Junction Box */}
      <rect x="-15" y="-38" width="24" height="14" rx="2.5" />
      <line x1="-8" y1="-31" x2="2" y2="-31" />
      {/* Rear Fan Cowl Dome */}
      <path d="M -34 -22 C -48 -22, -52 -12, -52 0 C -52 12, -48 22, -34 22" />
      <line x1="-45" y1="-10" x2="-45" y2="10" />
      {/* Front End-Bell + Drive Shaft */}
      <path d="M 26 -20 L 36 -14 L 36 14 L 26 20" />
      <rect x="36" y="-5.5" width="22" height="11" rx="2" />
      {/* Keyway Detail on Shaft */}
      <line x1="42" y1="-1.5" x2="54" y2="-1.5" />
      {/* Mounting Feet / Base */}
      <path d="M -26 24 L -32 33 L -14 33 L -12 24" />
      <path d="M 8 24 L 6 33 L 24 33 L 18 24" />
      {/* Subtle Diagnostic Vibration Signal Waves */}
      <path d="M 62 -11 Q 68 0 62 11" />
      <path d="M 69 -17 Q 77 0 69 17" />
    </g>
  );
}

/**
 * Compact solid AC motor rotor & fan impeller wheel peeking behind corners.
 */
function MotorRotorCornerAccent({
  cx,
  cy,
  outerRadius,
  innerRadius,
  blades = 8,
}: {
  cx: number;
  cy: number;
  outerRadius: number;
  innerRadius: number;
  blades?: number;
}) {
  const teeth: string[] = [];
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
    if (i === 0) {
      teeth.push(`M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`);
    } else {
      teeth.push(`L ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`);
    }
    for (let k = 1; k < pts.length; k++) {
      teeth.push(`L ${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}`);
    }
  }
  teeth.push('Z');
  return (
    <g fill="#0F0F0F">
      <path d={teeth.join(' ')} />
      <circle cx={cx} cy={cy} r={innerRadius * 0.48} fill="#FBC125" />
      <circle cx={cx} cy={cy} r={innerRadius * 0.22} fill="#0F0F0F" />
    </g>
  );
}

/**
 * Crisp golden-yellow icons inside each black card header bar matching the
 * updated Canva template.
 */
function BmcHeaderIcon({
  id,
  x,
  y,
}: {
  id: BusinessModelBlockId;
  x: number;
  y: number;
}) {
  return (
    <g
      transform={`translate(${x}, ${y}) scale(1.15)`}
      fill="none"
      stroke="#FBC125"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {id === 'keyPartners' && (
        <>
          <path d="M 3 11 L 7 7 L 12 10 L 17 7 L 21 11 L 17 16 L 12 14 L 7 16 Z" />
          <line x1="9" y1="13" x2="12" y2="16" />
          <line x1="12" y1="12" x2="15" y2="15" />
        </>
      )}
      {id === 'keyActivities' && (
        <>
          <rect x="5" y="4" width="14" height="17" rx="2" />
          <path d="M 9 4 L 9 2.5 L 15 2.5 L 15 4" />
          <polyline points="8,10 10,12 13,9" />
          <line x1="14.5" y1="10.5" x2="16.5" y2="10.5" />
          <polyline points="8,15 10,17 13,14" />
          <line x1="14.5" y1="15.5" x2="16.5" y2="15.5" />
        </>
      )}
      {id === 'keyResources' && (
        <>
          <circle cx="12" cy="7" r="3" />
          <path d="M 12 2.5 L 12 4 M 12 10 L 12 11.5 M 7.5 7 L 9 7 M 15 7 L 16.5 7" />
          <circle cx="7" cy="15" r="2" />
          <circle cx="12" cy="14" r="2.2" />
          <circle cx="17" cy="15" r="2" />
          <path d="M 4 20 C 4 17.8 10 17.8 10 20 M 9 20 C 9 17.2 15 17.2 15 20 M 14 20 C 14 17.8 20 17.8 20 20" />
        </>
      )}
      {id === 'valuePropositions' && (
        <>
          <polygon points="8,4 16,4 19,8 12,14 5,8" />
          <line x1="5" y1="8" x2="19" y2="8" />
          <path d="M 4 17 L 9 17 L 15 15 L 19 16.5 C 18 19 14 20 10 20 L 4 20 Z" />
        </>
      )}
      {id === 'customerRelationship' && (
        <>
          <circle cx="12" cy="9" r="2.8" />
          <circle cx="6.5" cy="10.5" r="2" />
          <circle cx="17.5" cy="10.5" r="2" />
          <path d="M 7.5 18 C 7.5 14.8 16.5 14.8 16.5 18" />
          <path d="M 3.5 18 C 3.5 15.8 7 15.8 8 17" />
          <path d="M 20.5 18 C 20.5 15.8 17 15.8 16 17" />
        </>
      )}
      {id === 'channels' && (
        <>
          <circle cx="12" cy="12" r="4" />
          <circle cx="12" cy="12" r="1.2" fill="#FBC125" />
          <path d="M 6 6 L 8.5 8.5 M 18 6 L 15.5 8.5 M 6 18 L 8.5 15.5 M 18 18 L 15.5 15.5" />
          <polyline points="5,8.5 5,5 8.5,5" />
          <polyline points="15.5,5 19,5 19,8.5" />
          <polyline points="5,15.5 5,19 8.5,19" />
          <polyline points="15.5,19 19,19 19,15.5" />
        </>
      )}
      {id === 'customerSegment' && (
        <>
          <circle cx="11" cy="11" r="6" />
          <line x1="11" y1="3" x2="11" y2="5.5" />
          <line x1="11" y1="16.5" x2="11" y2="19" />
          <line x1="3" y1="11" x2="5.5" y2="11" />
          <line x1="16.5" y1="11" x2="19" y2="11" />
          <circle cx="11" cy="9.5" r="2" />
          <path d="M 7.8 14.5 C 7.8 12.6 14.2 12.6 14.2 14.5" />
          <line x1="15.5" y1="15.5" x2="20" y2="20" />
        </>
      )}
      {id === 'costStructure' && (
        <>
          <rect x="11" y="9" width="9" height="11" rx="1.5" />
          <line x1="13" y1="12" x2="18" y2="12" />
          <circle cx="13.5" cy="15.5" r="0.7" fill="#FBC125" />
          <circle cx="17" cy="15.5" r="0.7" fill="#FBC125" />
          <circle cx="13.5" cy="18" r="0.7" fill="#FBC125" />
          <circle cx="17" cy="18" r="0.7" fill="#FBC125" />
          <path d="M 6.5 6 L 9.5 6 L 8.8 8 C 11 9.5 11.5 14 9 17 L 5 17 C 3 14 3.5 9.5 6.8 8 Z" />
        </>
      )}
      {id === 'revenueStreams' && (
        <>
          <circle cx="13" cy="6.5" r="3" />
          <path d="M 13 5 L 13 8" />
          <path d="M 4 15 L 9.5 15 L 16 13 L 20 14.5 C 19 17.5 15 19 10 19 L 4 19 Z" />
        </>
      )}
    </g>
  );
}

interface CardSpec {
  id: BusinessModelBlockId;
  x: number;
  y: number;
  w: number;
  h: number;
  maxChars: number;
  fontSize: number;
  lineHeight: number;
  bulletGap: number;
  paddingTop: number;
}

const BMC_CARDS: CardSpec[] = [
  {
    id: 'keyPartners',
    x: 108,
    y: 210,
    w: 328,
    h: 546,
    maxChars: 28,
    fontSize: 14.2,
    lineHeight: 19.5,
    bulletGap: 12,
    paddingTop: 26,
  },
  {
    id: 'keyActivities',
    x: 452,
    y: 210,
    w: 328,
    h: 264,
    maxChars: 31,
    fontSize: 13.2,
    lineHeight: 16,
    bulletGap: 6.5,
    paddingTop: 20,
  },
  {
    id: 'keyResources',
    x: 452,
    y: 488,
    w: 328,
    h: 268,
    maxChars: 31,
    fontSize: 13.2,
    lineHeight: 16,
    bulletGap: 6.5,
    paddingTop: 20,
  },
  {
    id: 'valuePropositions',
    x: 796,
    y: 210,
    w: 328,
    h: 546,
    maxChars: 28,
    fontSize: 14.2,
    lineHeight: 19.5,
    bulletGap: 11,
    paddingTop: 26,
  },
  {
    id: 'customerRelationship',
    x: 1140,
    y: 210,
    w: 328,
    h: 264,
    maxChars: 31,
    fontSize: 13.2,
    lineHeight: 16,
    bulletGap: 6.5,
    paddingTop: 20,
  },
  {
    id: 'channels',
    x: 1140,
    y: 488,
    w: 328,
    h: 268,
    maxChars: 31,
    fontSize: 13.2,
    lineHeight: 16,
    bulletGap: 6.5,
    paddingTop: 20,
  },
  {
    id: 'customerSegment',
    x: 1484,
    y: 210,
    w: 328,
    h: 546,
    maxChars: 28,
    fontSize: 14.2,
    lineHeight: 19.5,
    bulletGap: 12,
    paddingTop: 26,
  },
  {
    id: 'costStructure',
    x: 108,
    y: 770,
    w: 844,
    h: 224,
    maxChars: 86,
    fontSize: 14.5,
    lineHeight: 19,
    bulletGap: 10,
    paddingTop: 24,
  },
  {
    id: 'revenueStreams',
    x: 968,
    y: 770,
    w: 844,
    h: 224,
    maxChars: 86,
    fontSize: 14.5,
    lineHeight: 19,
    bulletGap: 10,
    paddingTop: 24,
  },
];

export const BusinessModelModal: React.FC<BusinessModelModalProps> = ({
  open,
  onClose,
}) => {
  const [content, setContent] = useState<BusinessModelCanvasContent>(
    DEFAULT_BUSINESS_MODEL_CONTENT
  );
  const [editOpen, setEditOpen] = useState<boolean>(false);
  const [motorMenuOpen, setMotorMenuOpen] = useState<boolean>(false);
  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const motorMenuRef = useRef<HTMLDivElement | null>(null);
  const motorAssets = getMotorSvgAssets();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (motorMenuOpen) {
          setMotorMenuOpen(false);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, motorMenuOpen, onClose]);

  useEffect(() => {
    if (!motorMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        motorMenuRef.current &&
        !motorMenuRef.current.contains(e.target as Node)
      ) {
        setMotorMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [motorMenuOpen]);

  if (!open) return null;

  const updateBlockText = (blockId: BusinessModelBlockId, rawText: string) => {
    const lines = rawText
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, ''));
    setContent((prev) => ({
      ...prev,
      blocks: {
        ...prev.blocks,
        [blockId]: lines,
      },
    }));
  };

  const handleDownloadSvg = async () => {
    if (!svgRef.current) return;
    const svgText = await serializeSvgForExport(svgRef.current);
    triggerBinaryDownload(
      new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }),
      'Team_10334_M.P.D.S_Business_Model_Canvas_Filled.svg'
    );
  };

  const handleDownloadMotorSvg = (asset: MotorSvgAssetSpec) => {
    setMotorMenuOpen(false);
    triggerBinaryDownload(
      new Blob([asset.svg], { type: 'image/svg+xml;charset=utf-8' }),
      asset.filename
    );
  };

  const handleDownloadPng = async () => {
    if (!svgRef.current) return;
    setExporting('png');
    try {
      const canvas = await renderSvgToCanvas(
        svgRef.current,
        EXPORT_WIDTH,
        EXPORT_HEIGHT,
        '#FBC125'
      );
      if (!canvas) return;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob) {
        triggerBinaryDownload(
          blob,
          'Team_10334_M.P.D.S_Business_Model_Canvas_Filled.png'
        );
      }
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!svgRef.current) return;
    setExporting('pdf');
    try {
      const canvas = await renderSvgToCanvas(
        svgRef.current,
        EXPORT_WIDTH,
        EXPORT_HEIGHT,
        '#FBC125'
      );
      if (!canvas) return;
      const jpegBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.96)
      );
      if (!jpegBlob) return;
      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const pdfBytes = buildSinglePagePdf(
        jpegBytes,
        EXPORT_WIDTH,
        EXPORT_HEIGHT,
        WIDESCREEN_16_9_WIDTH_PT,
        WIDESCREEN_16_9_HEIGHT_PT
      );
      const pdfBuffer = pdfBytes.buffer.slice(
        pdfBytes.byteOffset,
        pdfBytes.byteOffset + pdfBytes.byteLength
      ) as ArrayBuffer;
      triggerBinaryDownload(
        new Blob([pdfBuffer], { type: 'application/pdf' }),
        'Team_10334_M.P.D.S_Business_Model_Canvas_Filled.pdf'
      );
    } finally {
      setExporting(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bmc-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-xl border border-white/15 bg-[#161920] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[#161920]/95 px-5 py-3 backdrop-blur">
          <div className="flex items-center gap-2.5 min-w-0">
            <LayoutGrid className="h-4.5 w-4.5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 id="bmc-modal-title" className="text-base font-semibold text-white truncate">
                Team 10334 — M.P.D.S Business Model Canvas
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                16:9 Widescreen (1440 × 810 pt) · View only
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close business model canvas"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {editOpen && (
            <section
              aria-label="Business model canvas text fields"
              className="rounded-xl border border-white/12 bg-[#11141b] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Edit Business Model Canvas Cards (One Bullet Per Line)
                </h3>
                <button
                  type="button"
                  onClick={() => setContent(DEFAULT_BUSINESS_MODEL_CONTENT)}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Defaults
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400 block">Canvas Header Title</span>
                  <input
                    type="text"
                    value={content.headerTitle}
                    onChange={(e) =>
                      setContent((prev) => ({ ...prev, headerTitle: e.target.value }))
                    }
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">Team Attribution Banner</span>
                  <input
                    type="text"
                    value={content.teamAttribution}
                    onChange={(e) =>
                      setContent((prev) => ({ ...prev, teamAttribution: e.target.value }))
                    }
                    className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {EDITABLE_BLOCK_ORDER.map((blockId) => (
                  <label key={blockId} className="space-y-1">
                    <span className="text-slate-300 font-medium block">
                      {BMC_CARD_TITLES[blockId]}
                    </span>
                    <textarea
                      rows={4}
                      value={content.blocks[blockId].join('\n')}
                      onChange={(e) => updateBlockText(blockId, e.target.value)}
                      className="w-full rounded-md border border-white/10 bg-[#1a1e26] px-2.5 py-1.5 text-slate-100 leading-relaxed resize-y"
                    />
                  </label>
                ))}
              </div>
            </section>
          )}

          {/* 16:9 Vector Business Model Canvas Matching Team 10334 Template */}
          <div className="rounded-xl border border-white/15 bg-[#FBC125] overflow-hidden shadow-2xl">
            <svg
              ref={svgRef}
              xmlns="http://www.w3.org/2000/svg"
              viewBox={`0 0 ${BMC_VIEWBOX_WIDTH} ${BMC_VIEWBOX_HEIGHT}`}
              className="w-full h-auto block select-none"
            >
              <defs>
                <filter id="bmcCardShadow" x="-2%" y="-2%" width="104%" height="106%">
                  <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#111111" floodOpacity="0.08" />
                </filter>
              </defs>

              {/* Warm Golden Yellow Canvas Background */}
              <rect
                x="0"
                y="0"
                width={BMC_VIEWBOX_WIDTH}
                height={BMC_VIEWBOX_HEIGHT}
                fill="#FBC125"
              />

              {/* Background Decorative Motor Motifs (Replacing Stars to Match M.P.D.S Theme) */}
              {/* Top-right solid rotor/impeller wheel peeking behind corner tab */}
              <MotorRotorCornerAccent
                cx={1898}
                cy={196}
                outerRadius={88}
                innerRadius={56}
                blades={8}
              />

              {/* Bottom-left solid tilted AC motor silhouette anchored at corner */}
              <g transform="translate(46, 1038) rotate(-35) scale(1.04)" fill="#0F0F0F">
                <rect x="-36" y="-22" width="56" height="44" rx="6" />
                <rect x="-14" y="-33" width="22" height="12" rx="2" />
                <rect x="20" y="-6" width="24" height="12" rx="2" />
                <path d="M -36 -18 C -48 -18 -50 18 -36 18 Z" />
              </g>

              {/* Left-middle outlined AC induction motor */}
              <MotorOutlineAccent cx={48} cy={495} rotateDeg={-90} scale={0.96} />

              {/* Right-middle outlined AC induction motor (matching right edge placement) */}
              <MotorOutlineAccent cx={1872} cy={575} rotateDeg={90} flipX scale={0.96} />

              {/* Bottom center-left black semi-circle accent matching updated Canva template */}
              <circle cx="606" cy="1080" r="46" fill="#0F0F0F" />

              {/* Bottom-right 3 slanted black rounded parallelograms matching updated Canva template */}
              <g fill="#0F0F0F">
                <path d="M 1694 1020 L 1736 1020 Q 1744 1020 1741 1028 L 1727 1062 Q 1724 1070 1716 1070 L 1674 1070 Q 1666 1070 1669 1062 L 1683 1028 Q 1686 1020 1694 1020 Z" />
                <path d="M 1760 1020 L 1802 1020 Q 1810 1020 1807 1028 L 1793 1062 Q 1790 1070 1782 1070 L 1740 1070 Q 1732 1070 1735 1062 L 1749 1028 Q 1752 1020 1760 1020 Z" />
                <path d="M 1826 1020 L 1868 1020 Q 1876 1020 1873 1028 L 1859 1062 Q 1856 1070 1848 1070 L 1806 1070 Q 1798 1070 1801 1062 L 1815 1028 Q 1818 1020 1826 1020 Z" />
              </g>

              {/* Top Header Strip */}
              {/* Left Black Banner Pill */}
              <path
                d="M 0 48 L 1316 48 C 1344 48 1344 68 1330 88 L 1294 140 C 1280 159 1258 168 1230 168 L 0 168 Z"
                fill="#0F0F0F"
              />
              <text
                x="108"
                y="130"
                fill="#FFFFFF"
                fontSize="66"
                fontWeight="800"
                letterSpacing="-0.5"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.headerTitle}
              </text>

              {/* Right White Corner Banner */}
              <path
                d="M 1408 48 L 1920 48 L 1920 168 L 1344 168 C 1320 168 1318 148 1332 128 L 1368 74 C 1380 56 1392 48 1408 48 Z"
                fill="#FFFFFF"
              />
              <text
                x="1632"
                y="120"
                textAnchor="middle"
                fill="#0F0F0F"
                fontSize="30"
                fontWeight="700"
                fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
              >
                {content.teamAttribution}
              </text>

              {/* 9 Filled Business Model Canvas Cards */}
              {BMC_CARDS.map((card) => {
                const headerHeight = 52;
                const bodyStartY = card.y + headerHeight + card.paddingTop;
                const wrappedBullets = wrapBlockBullets(
                  content.blocks[card.id],
                  card.maxChars
                );
                const headerTextX = card.x + 22;
                const bulletX = card.x + 22;
                const textX = card.x + 36;
                const headerFontSize = card.id === 'customerRelationship' ? 17.5 : 18.5;

                let cursorY = bodyStartY;

                return (
                  <g key={card.id} filter="url(#bmcCardShadow)">
                    {/* White Card Body with Bottom Rounded Corners */}
                    <path d={cardOutlinePath(card.x, card.y, card.w, card.h, 22)} fill="#FFFFFF" />
                    {/* Crisp Square-Top Black Header Bar */}
                    <rect
                      x={card.x}
                      y={card.y}
                      width={card.w}
                      height={headerHeight}
                      fill="#0F0F0F"
                    />
                    <text
                      x={headerTextX}
                      y={card.y + 33}
                      textAnchor="start"
                      fill="#FFFFFF"
                      fontSize={headerFontSize}
                      fontWeight="700"
                      fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
                    >
                      {BMC_CARD_TITLES[card.id]}
                    </text>
                    <BmcHeaderIcon
                      id={card.id}
                      x={card.x + card.w - 46}
                      y={card.y + 12}
                    />

                    {/* Filled Bullets */}
                    {wrappedBullets.map((bullet, bIdx) => {
                      const firstLineY = cursorY;
                      const lineNodes = bullet.lines.map((line, lIdx) => {
                        const lineY = cursorY;
                        cursorY += card.lineHeight;
                        return (
                          <text
                            key={`${card.id}-${bIdx}-${lIdx}`}
                            x={textX}
                            y={lineY}
                            fill="#1E293B"
                            fontSize={card.fontSize}
                            fontWeight="500"
                            fontFamily="'Poppins', 'Plus Jakarta Sans', sans-serif"
                          >
                            {line}
                          </text>
                        );
                      });
                      cursorY += card.bulletGap;

                      return (
                        <g key={`${card.id}-b-${bIdx}`}>
                          <circle
                            cx={bulletX}
                            cy={firstLineY - card.fontSize * 0.34}
                            r="3.8"
                            fill="#E5A30A"
                          />
                          {lineNodes}
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
