import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Download,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import anasHessenPhotoImg from '../assets/images/anas_hessen_id_photo.jpg';
import mohamedHamdyPhotoImg from '../assets/images/mohamed_hamdy_photo.jpg';
import salemAhmedPhotoImg from '../assets/images/salem_ahmed_photo.jpg';
import stemEgyptLogoImg from '../assets/images/stem_egypt_logo.png';
import { buildCanvaReadyIdSvg } from '../cad/canvaIdExporter';
import { buildCanvaEditablePptx } from '../cad/pptxIdExporter';
import {
  buildMultiPagePdf,
  buildSinglePagePdf,
  ID_CARD_HEIGHT_PT,
  ID_CARD_WIDTH_PT,
} from '../cad/pdfWrapper';
import {
  renderSvgToCanvas,
  triggerBinaryDownload,
} from '../cad/svgExportUtils';
import {
  DEFAULT_TEAM_MEMBER_IDS,
  getMemberNameFontSize,
  ID_CARD_VIEWBOX_HEIGHT,
  ID_CARD_VIEWBOX_WIDTH,
  TeamMemberIdCard,
  TeamMemberKey,
} from '../cad/teamIdsData';

interface TeamIdsModalProps {
  open: boolean;
  onClose: () => void;
}

const EXPORT_WIDTH = 1590;
const EXPORT_HEIGHT = 2268;

const MEMBER_PHOTOS: Record<TeamMemberKey, string> = {
  salem: salemAhmedPhotoImg,
  hamdy: mohamedHamdyPhotoImg,
  anas: anasHessenPhotoImg,
};

async function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawCoverSquare(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number
): void {
  const minSide = Math.min(img.naturalWidth || size, img.naturalHeight || size);
  const sx = ((img.naturalWidth || size) - minSide) / 2;
  const sy = ((img.naturalHeight || size) - minSide) / 2;
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
}

async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) throw new Error('Failed to encode PNG');
  return new Uint8Array(await blob.arrayBuffer());
}

async function prepareCircularPngCanvas(
  src: string,
  size: number,
  forceCircularMask: boolean
): Promise<HTMLCanvasElement> {
  const img = await loadImageElement(src);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  if (forceCircularMask) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    drawCoverSquare(ctx, img, size);
    ctx.restore();
  } else {
    drawCoverSquare(ctx, img, size);
  }
  return canvas;
}

async function prepareCircularPngDataUri(
  src: string,
  size: number,
  forceCircularMask: boolean
): Promise<string> {
  const canvas = await prepareCircularPngCanvas(src, size, forceCircularMask);
  return canvas.toDataURL('image/png');
}

async function prepareCircularPngBytes(
  src: string,
  size: number,
  forceCircularMask: boolean
): Promise<Uint8Array> {
  const canvas = await prepareCircularPngCanvas(src, size, forceCircularMask);
  return canvasToPngBytes(canvas);
}

async function renderSvgStringToPngBytes(
  svgMarkup: string,
  width: number,
  height: number
): Promise<Uint8Array> {
  const svgBlob = new Blob([svgMarkup], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = await loadImageElement(url);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvasToPngBytes(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function buildPptxOverlaySvgHelpers(): {
  cadGridSvg: string;
  sashMotorsSvg: string;
  headerSignalSvg: string;
  footerSignalSvg: string;
} {
  const motorSvg = (params: {
    cx: number;
    cy: number;
    rotateDeg?: number;
    flipX?: boolean;
    scale?: number;
    stroke: string;
    opacity: number;
  }) => {
    const sx = params.flipX ? -(params.scale ?? 1) : params.scale ?? 1;
    const sy = params.scale ?? 1;
    return `<g transform="translate(${params.cx}, ${params.cy}) rotate(${params.rotateDeg ?? 0}) scale(${sx}, ${sy})" fill="none" stroke="${params.stroke}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity="${params.opacity}">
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
  };

  const rotorSvg = (
    cx: number,
    cy: number,
    outerR: number,
    innerR: number,
    blades: number,
    opacity: number
  ) => {
    const parts: string[] = [];
    for (let i = 0; i < blades; i++) {
      const a0 = (i * Math.PI * 2) / blades;
      const a1 = a0 + (Math.PI * 2) / (blades * 2.3);
      const a2 = a1 + (Math.PI * 2) / (blades * 4.5);
      const a3 = ((i + 1) * Math.PI * 2) / blades;
      const pts = [
        [cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR],
        [cx + Math.cos(a0 + 0.08) * outerR, cy + Math.sin(a0 + 0.08) * outerR],
        [cx + Math.cos(a1) * outerR, cy + Math.sin(a1) * outerR],
        [cx + Math.cos(a2) * innerR, cy + Math.sin(a2) * innerR],
        [cx + Math.cos(a3) * innerR, cy + Math.sin(a3) * innerR],
      ];
      parts.push(`${i === 0 ? 'M' : 'L'} ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`);
      for (let k = 1; k < pts.length; k++) {
        parts.push(`L ${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}`);
      }
    }
    parts.push('Z');
    const holeR = innerR * 0.48;
    parts.push(
      `M ${(cx + holeR).toFixed(1)} ${cy.toFixed(1)} A ${holeR.toFixed(1)} ${holeR.toFixed(1)} 0 1 0 ${(cx - holeR).toFixed(1)} ${cy.toFixed(1)} A ${holeR.toFixed(1)} ${holeR.toFixed(1)} 0 1 0 ${(cx + holeR).toFixed(1)} ${cy.toFixed(1)} Z`
    );
    return `<g opacity="${opacity}" fill="#0F0F0F">
      <path d="${parts.join(' ')}" fill-rule="evenodd" />
      <circle cx="${cx}" cy="${cy}" r="${(innerR * 0.22).toFixed(1)}" />
    </g>`;
  };

  const gridLines: string[] = [];
  for (let gx = 32; gx < ID_CARD_VIEWBOX_WIDTH; gx += 32) {
    gridLines.push(`<line x1="${gx}" y1="0" x2="${gx}" y2="510" />`);
  }
  for (let gy = 24; gy <= 488; gy += 32) {
    gridLines.push(`<line x1="0" y1="${gy}" x2="${ID_CARD_VIEWBOX_WIDTH}" y2="${gy}" />`);
  }

  const cadGridSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="795" height="510" viewBox="0 0 795 510">
    <g stroke="#CBD5E1" stroke-width="0.9" opacity="0.52">${gridLines.join('')}</g>
  </svg>`;

  const sashMotorsSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="795" height="406" viewBox="0 0 795 406">
    ${rotorSvg(776, 130, 88, 56, 9, 0.14)}
    ${rotorSvg(24, 252, 76, 48, 8, 0.12)}
    ${motorSvg({ cx: 112, cy: 162, rotateDeg: -10, scale: 1.08, stroke: '#0F0F0F', opacity: 0.21 })}
    ${motorSvg({ cx: 684, cy: 198, rotateDeg: 9, flipX: true, scale: 1.08, stroke: '#0F0F0F', opacity: 0.21 })}
  </svg>`;

  const headerSignalSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="328" height="114" viewBox="0 0 328 114">
    ${motorSvg({ cx: 246, cy: 54, scale: 0.72, stroke: '#FBC125', opacity: 0.72 })}
    <polyline points="6,90 74,90 88,76 100,102 112,68 124,106 136,76 148,96 164,90 316,90" fill="none" stroke="#FBC125" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.78" />
  </svg>`;

  const footerSignalSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="68" viewBox="0 0 500 68">
    ${motorSvg({ cx: 62, cy: 36, scale: 0.44, stroke: '#FBC125', opacity: 0.85 })}
    <polyline points="120,36 200,36 216,22 230,50 244,16 258,56 272,24 286,42 302,36 492,36" fill="none" stroke="#FBC125" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.65" />
  </svg>`;

  return { cadGridSvg, sashMotorsSvg, headerSignalSvg, footerSignalSvg };
}

function MotorOutlineAccent({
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

function MotorRotorAccent({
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

const TeamIdCardSvg = React.forwardRef<
  SVGSVGElement,
  { card: TeamMemberIdCard; idSuffix: string; className?: string }
>(({ card, idSuffix, className }, ref) => {
  const photoHref = MEMBER_PHOTOS[card.key];
  const goldId = `idGoldGrad-${idSuffix}`;
  const darkId = `idDarkGrad-${idSuffix}`;
  const gridId = `idCadGrid-${idSuffix}`;
  const darkGridId = `idDarkGrid-${idSuffix}`;
  const photoClipId = `idPhotoClip-${idSuffix}`;
  const cardClipId = `idCardClip-${idSuffix}`;
  const nameFontSize = getMemberNameFontSize(card.fullName);

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${ID_CARD_VIEWBOX_WIDTH} ${ID_CARD_VIEWBOX_HEIGHT}`}
      className={className}
    >
      <defs>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDD14A" />
          <stop offset="52%" stopColor="#FBC125" />
          <stop offset="100%" stopColor="#E6A40C" />
        </linearGradient>

        <linearGradient id={darkId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#161920" />
          <stop offset="100%" stopColor="#0B0C0F" />
        </linearGradient>

        <pattern id={gridId} width="32" height="32" patternUnits="userSpaceOnUse">
          <path
            d="M 32 0 L 0 0 0 32"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="0.9"
            opacity="0.52"
          />
        </pattern>

        <pattern id={darkGridId} width="28" height="28" patternUnits="userSpaceOnUse">
          <path
            d="M 28 0 L 0 0 0 28"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="0.8"
            opacity="0.06"
          />
        </pattern>

        <clipPath id={photoClipId}>
          <circle cx="397.5" cy="456" r="188" />
        </clipPath>

        <clipPath id={cardClipId}>
          <rect x="0" y="0" width={ID_CARD_VIEWBOX_WIDTH} height={ID_CARD_VIEWBOX_HEIGHT} />
        </clipPath>
      </defs>

      <g clipPath={`url(#${cardClipId})`}>
        {/* Crisp Drafting White Base */}
        <rect
          x="0"
          y="0"
          width={ID_CARD_VIEWBOX_WIDTH}
          height={ID_CARD_VIEWBOX_HEIGHT}
          fill="#FFFFFF"
        />
        <rect
          x="0"
          y="200"
          width={ID_CARD_VIEWBOX_WIDTH}
          height="510"
          fill={`url(#${gridId})`}
        />

        {/* Diagonal Golden Industrial Sash Across Portrait Zone */}
        <polygon
          points={`0,388 ${ID_CARD_VIEWBOX_WIDTH},310 ${ID_CARD_VIEWBOX_WIDTH},608 0,686`}
          fill={`url(#${goldId})`}
        />
        {/* Subtle Charcoal Hazard Corner Chamfers */}
        <polygon points="0,224 102,216 0,318" fill="#0F0F0F" />
        <polygon points="795,588 795,696 688,696" fill="#0F0F0F" />
        <g fill="#0F0F0F" opacity="0.11">
          <polygon points="0,446 155,374 190,374 0,464" />
          <polygon points="620,624 795,542 795,560 656,624" />
        </g>

        {/* Optional Industrial AC Motor & Rotor Accents */}
        {card.showMotorAccents && (
          <g pointerEvents="none">
            <MotorRotorAccent
              cx={776}
              cy={420}
              outerRadius={88}
              innerRadius={56}
              blades={9}
              color="#0F0F0F"
              opacity={0.14}
            />
            <MotorRotorAccent
              cx={24}
              cy={542}
              outerRadius={76}
              innerRadius={48}
              blades={8}
              color="#0F0F0F"
              opacity={0.12}
            />
            <MotorOutlineAccent
              cx={112}
              cy={452}
              rotateDeg={-10}
              scale={1.08}
              stroke="#0F0F0F"
              opacity={0.21}
            />
            <MotorOutlineAccent
              cx={684}
              cy={488}
              rotateDeg={9}
              flipX
              scale={1.08}
              stroke="#0F0F0F"
              opacity={0.21}
            />
          </g>
        )}

        {/* =================================================================
            TOP MATTE BLACK ENGINEERING HEADER + LANYARD PUNCH + STEM SEAL
           ================================================================= */}
        <polygon
          points={`0,0 ${ID_CARD_VIEWBOX_WIDTH},0 ${ID_CARD_VIEWBOX_WIDTH},196 0,224`}
          fill={`url(#${darkId})`}
        />
        <polygon
          points={`0,0 ${ID_CARD_VIEWBOX_WIDTH},0 ${ID_CARD_VIEWBOX_WIDTH},196 0,224`}
          fill={`url(#${darkGridId})`}
        />
        {/* Golden Beveled Edge Strip */}
        <polygon
          points={`0,224 ${ID_CARD_VIEWBOX_WIDTH},196 ${ID_CARD_VIEWBOX_WIDTH},208 0,236`}
          fill="#FBC125"
        />

        {/* Lanyard Slot Cutout Detail */}
        {card.showLanyardSlot && (
          <g>
            <rect
              x="341.5"
              y="20"
              width="112"
              height="18"
              rx="9"
              fill="#FFFFFF"
              stroke="#475569"
              strokeWidth="2.5"
            />
            <rect
              x="344.5"
              y="23"
              width="106"
              height="12"
              rx="6"
              fill="none"
              stroke="#FBC125"
              strokeWidth="1.2"
              opacity="0.7"
            />
          </g>
        )}

        {/* Top-Left Crisp STEM Egypt Medallion */}
        <circle
          cx="104"
          cy="128"
          r="54"
          fill="#FFFFFF"
          stroke="#FBC125"
          strokeWidth="3"
        />
        <image
          href={stemEgyptLogoImg}
          x="52"
          y="76"
          width="104"
          height="104"
          preserveAspectRatio="xMidYMid meet"
        />

        {/* Top Header Identity Block */}
        <g>
          <path
            d="M 186 64 L 368 64 L 378 74 L 378 96 L 368 106 L 186 106 L 176 96 L 176 74 Z"
            fill="#FBC125"
          />
          <text
            x="277"
            y="93"
            textAnchor="middle"
            fill="#0F0F0F"
            fontFamily="'Anton', Impact, sans-serif"
            fontSize="26"
            letterSpacing="2.4"
          >
            {card.teamNumber}
          </text>

          <text
            x="398"
            y="93"
            fill="#E2E8F0"
            fontFamily="'IBM Plex Mono', monospace"
            fontSize="16"
            fontWeight="600"
            letterSpacing="2.2"
          >
            STEM EGYPT
          </text>

          <text
            x="178"
            y="168"
            fill="#FFFFFF"
            fontFamily="'Anton', Impact, sans-serif"
            fontSize="66"
            letterSpacing="6"
          >
            {card.projectAcronym}
          </text>

          {/* Subtle Outlined Motor + Golden Signal Trace Right */}
          <MotorOutlineAccent
            cx={676}
            cy={126}
            scale={0.72}
            stroke="#FBC125"
            opacity={0.72}
          />
          <polyline
            points="436,162 504,162 518,148 530,174 542,140 554,178 566,148 578,168 594,162 746,162"
            fill="none"
            stroke="#FBC125"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.78"
          />
        </g>

        {/* =================================================================
            CENTER PRECISION PORTRAIT MEDALLION
           ================================================================= */}
        {/* Outer Chamfered Technical Bezel */}
        <circle
          cx="397.5"
          cy="456"
          r="214"
          fill="#0F0F0F"
          stroke="#FFFFFF"
          strokeWidth="4"
        />
        <circle
          cx="397.5"
          cy="456"
          r="201"
          fill="none"
          stroke="#FBC125"
          strokeWidth="7"
        />
        <circle
          cx="397.5"
          cy="456"
          r="191"
          fill="#FFFFFF"
        />

        {/* Cardinal Alignment Ticks on Portrait Ring */}
        <g stroke="#FBC125" strokeWidth="3.5" strokeLinecap="round">
          <line x1="397.5" y1="238" x2="397.5" y2="256" />
          <line x1="397.5" y1="656" x2="397.5" y2="674" />
          <line x1="179.5" y1="456" x2="197.5" y2="456" />
          <line x1="597.5" y1="456" x2="615.5" y2="456" />
        </g>

        {/* Member Portrait Photo */}
        <g clipPath={`url(#${photoClipId})`}>
          <image
            href={photoHref}
            x="209.5"
            y="268"
            width="376"
            height="376"
            preserveAspectRatio="xMidYMid slice"
          />
        </g>

        {/* =================================================================
            BOTTOM MATTE CHARCOAL IDENTITY NAMEPLATE
           ================================================================= */}
        <rect
          x="0"
          y="696"
          width={ID_CARD_VIEWBOX_WIDTH}
          height="438"
          fill={`url(#${darkId})`}
        />
        <rect
          x="0"
          y="696"
          width={ID_CARD_VIEWBOX_WIDTH}
          height="438"
          fill={`url(#${darkGridId})`}
        />
        <rect x="0" y="696" width={ID_CARD_VIEWBOX_WIDTH} height="10" fill="#FBC125" />

        {/* Role Eyebrow */}
        <text
          x="397.5"
          y="756"
          textAnchor="middle"
          fill="#FBC125"
          fontFamily="'IBM Plex Mono', monospace"
          fontSize="18"
          fontWeight="600"
          letterSpacing="3"
        >
          {card.roleLabel}
        </text>

        {/* Member Full Name */}
        <text
          x="397.5"
          y="838"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="'Anton', Impact, sans-serif"
          fontSize={nameFontSize}
          letterSpacing="3"
        >
          {card.fullName}
        </text>

        {/* Precision Divider Line & Diamond */}
        <line x1="112" y1="868" x2="365" y2="868" stroke="#334155" strokeWidth="2" />
        <polygon points="397.5,860 405.5,868 397.5,876 389.5,868" fill="#FBC125" />
        <line x1="430" y1="868" x2="683" y2="868" stroke="#334155" strokeWidth="2" />

        {/* Chamfered Student ID Number Plate */}
        <path
          d="M 190 894 L 605 894 L 623 912 L 623 956 L 605 974 L 190 974 L 172 956 L 172 912 Z"
          fill="#161A22"
          stroke="#FBC125"
          strokeWidth="3"
        />
        <text
          x="397.5"
          y="948"
          textAnchor="middle"
          fill="#FBC125"
          fontFamily="'IBM Plex Mono', monospace"
          fontSize="38"
          fontWeight="700"
          letterSpacing="4"
        >
          {`ID · ${card.studentId}`}
        </text>

        {/* Lower M.P.D.S Diagnostic Strip */}
        <g>
          <MotorOutlineAccent
            cx={154}
            cy={1028}
            scale={0.44}
            stroke="#FBC125"
            opacity={0.85}
          />
          <polyline
            points="212,1028 292,1028 308,1014 322,1042 336,1008 350,1048 364,1016 378,1034 394,1028 584,1028"
            fill="none"
            stroke="#FBC125"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.65"
          />
          <rect
            x="602"
            y="1008"
            width="104"
            height="36"
            rx="6"
            fill="#FBC125"
          />
          <text
            x="654"
            y="1032"
            textAnchor="middle"
            fill="#0F0F0F"
            fontFamily="'IBM Plex Mono', monospace"
            fontSize="16"
            fontWeight="700"
            letterSpacing="1.6"
          >
            10334
          </text>
        </g>

        {/* Bottom Technical Footer */}
        <line x1="68" y1="1064" x2="727" y2="1064" stroke="#262C38" strokeWidth="1.5" />
        <text
          x="397.5"
          y="1095"
          textAnchor="middle"
          fill="#94A3B8"
          fontFamily="'IBM Plex Mono', monospace"
          fontSize="14.5"
          fontWeight="500"
          letterSpacing="1.4"
        >
          {card.footerLabel}
        </text>

        {/* Bottom Golden Precision Bar */}
        <rect x="0" y="1122" width={ID_CARD_VIEWBOX_WIDTH} height="12" fill="#FBC125" />
      </g>
    </svg>
  );
});

TeamIdCardSvg.displayName = 'TeamIdCardSvg';

export const TeamIdsModal: React.FC<TeamIdsModalProps> = ({ open, onClose }) => {
  const [cards, setCards] = useState<TeamMemberIdCard[]>(DEFAULT_TEAM_MEMBER_IDS);
  const [selectedKey, setSelectedKey] = useState<TeamMemberKey>('salem');
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [exportingKind, setExportingKind] = useState<
    'canva-pptx' | 'all-pdf' | 'single-pdf' | 'png' | 'svg' | null
  >(null);

  const activeSvgRef = useRef<SVGSVGElement | null>(null);
  const offscreenSvgRefs = useRef<Record<TeamMemberKey, SVGSVGElement | null>>({
    salem: null,
    hamdy: null,
    anas: null,
  });

  useEffect(() => {
    if (!open) return;
    if (document.fonts?.ready) {
      void document.fonts.ready;
    }
  }, [open]);

  if (!open) return null;

  const activeCard = cards.find((c) => c.key === selectedKey) ?? cards[0];
  const safeSlug =
    `${activeCard.fullName}_${activeCard.studentId}_${activeCard.teamNumber}`
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Team_10334_ID';

  const updateActiveCard = (patch: Partial<TeamMemberIdCard>) => {
    setCards((prev) =>
      prev.map((card) => (card.key === activeCard.key ? { ...card, ...patch } : card))
    );
  };

  const handleDownloadCanvaSvg = async () => {
    setExportingKind('svg');
    try {
      const [portraitDataUri, stemLogoDataUri] = await Promise.all([
        prepareCircularPngDataUri(MEMBER_PHOTOS[activeCard.key], 560, true),
        prepareCircularPngDataUri(stemEgyptLogoImg, 320, false),
      ]);
      const svgText = buildCanvaReadyIdSvg({
        card: activeCard,
        portraitDataUri,
        stemLogoDataUri,
      });
      const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      triggerBinaryDownload(blob, `${safeSlug}_ID_Card.svg`);
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadCanvaPptx = async () => {
    setExportingKind('canva-pptx');
    try {
      const { cadGridSvg, sashMotorsSvg, headerSignalSvg, footerSignalSvg } =
        buildPptxOverlaySvgHelpers();
      const [
        stemLogoPng,
        cadGridPng,
        sashMotorsPng,
        headerSignalPng,
        footerSignalPng,
        ...portraitPngs
      ] = await Promise.all([
        prepareCircularPngBytes(stemEgyptLogoImg, 320, false),
        renderSvgStringToPngBytes(cadGridSvg, 795, 510),
        renderSvgStringToPngBytes(sashMotorsSvg, 795, 406),
        renderSvgStringToPngBytes(headerSignalSvg, 328, 114),
        renderSvgStringToPngBytes(footerSignalSvg, 500, 68),
        ...cards.map((c) =>
          prepareCircularPngBytes(MEMBER_PHOTOS[c.key], 560, true)
        ),
      ]);

      const pptxBytes = await buildCanvaEditablePptx(
        cards.map((card, i) => ({ card, portraitPng: portraitPngs[i] })),
        {
          stemLogoPng,
          cadGridPng,
          sashMotorsPng,
          headerSignalPng,
          footerSignalPng,
        }
      );

      const pptxBuffer = pptxBytes.buffer.slice(
        pptxBytes.byteOffset,
        pptxBytes.byteOffset + pptxBytes.byteLength
      ) as ArrayBuffer;
      const pptxBlob = new Blob([pptxBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      });
      triggerBinaryDownload(
        pptxBlob,
        'Team_10334_MPDS_Canva_Editable_3_IDs.pptx'
      );
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadPng = async () => {
    if (!activeSvgRef.current) return;
    setExportingKind('png');
    try {
      const canvas = await renderSvgToCanvas(
        activeSvgRef.current,
        EXPORT_WIDTH,
        EXPORT_HEIGHT,
        '#ffffff'
      );
      if (!canvas) return;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) return;
      triggerBinaryDownload(blob, `${safeSlug}_ID_Card.png`);
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadSinglePdf = async () => {
    if (!activeSvgRef.current) return;
    setExportingKind('single-pdf');
    try {
      const canvas = await renderSvgToCanvas(
        activeSvgRef.current,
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
      const pdfBytes = buildSinglePagePdf(
        jpegBytes,
        EXPORT_WIDTH,
        EXPORT_HEIGHT,
        ID_CARD_WIDTH_PT,
        ID_CARD_HEIGHT_PT
      );
      const pdfBuffer = pdfBytes.buffer.slice(
        pdfBytes.byteOffset,
        pdfBytes.byteOffset + pdfBytes.byteLength
      ) as ArrayBuffer;
      const pdfBlob = new Blob([pdfBuffer], { type: 'application/pdf' });
      triggerBinaryDownload(pdfBlob, `${safeSlug}_ID_Card.pdf`);
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadAllPdf = async () => {
    setExportingKind('all-pdf');
    try {
      const pages = [];
      for (const card of cards) {
        const svgEl = offscreenSvgRefs.current[card.key];
        if (!svgEl) continue;
        const canvas = await renderSvgToCanvas(
          svgEl,
          EXPORT_WIDTH,
          EXPORT_HEIGHT,
          '#ffffff'
        );
        if (!canvas) continue;
        const jpegBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.94)
        );
        if (!jpegBlob) continue;
        const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
        pages.push({
          jpegBytes,
          imgWidth: EXPORT_WIDTH,
          imgHeight: EXPORT_HEIGHT,
          pageWidthPt: ID_CARD_WIDTH_PT,
          pageHeightPt: ID_CARD_HEIGHT_PT,
        });
      }
      if (pages.length === 0) return;
      const pdfBytes = buildMultiPagePdf(pages);
      const pdfBuffer = pdfBytes.buffer.slice(
        pdfBytes.byteOffset,
        pdfBytes.byteOffset + pdfBytes.byteLength
      ) as ArrayBuffer;
      const pdfBlob = new Blob([pdfBuffer], { type: 'application/pdf' });
      triggerBinaryDownload(pdfBlob, 'Team_10334_MPDS_All_3_ID_Cards.pdf');
    } finally {
      setExportingKind(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Team 10334 M.P.D.S Member ID Cards"
    >
      <div className="relative flex flex-col w-full max-w-6xl max-h-[94vh] rounded-2xl border border-white/12 bg-[#161920] shadow-2xl overflow-hidden">
        {/* Hidden High-Res Render Targets for Combined 3-Page PDF Export */}
        <div
          aria-hidden="true"
          className="fixed -left-[9999px] top-0 pointer-events-none opacity-0"
          style={{ width: ID_CARD_VIEWBOX_WIDTH, height: ID_CARD_VIEWBOX_HEIGHT }}
        >
          {cards.map((card) => (
            <TeamIdCardSvg
              key={`offscreen-${card.key}`}
              ref={(el) => {
                offscreenSvgRefs.current[card.key] = el;
              }}
              card={card}
              idSuffix={`export-${card.key}`}
            />
          ))}
        </div>

        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5 bg-[#12151b] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <BadgeCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white truncate">
                Team 10334 · M.P.D.S Member ID Cards
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                3 Capstone Badges (198.75 × 283.5 pt) · {activeCard.fullName} ({activeCard.studentId})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={exportingKind !== null}
              onClick={handleDownloadCanvaSvg}
              title="Download layered vector SVG for this badge"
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
              onClick={handleDownloadSinglePdf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1b1f28] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              {exportingKind === 'single-pdf' ? 'Exporting…' : 'This ID .PDF'}
            </button>

            <button
              type="button"
              disabled={exportingKind !== null}
              onClick={handleDownloadAllPdf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1b1f28] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5" />
              {exportingKind === 'all-pdf' ? 'Building…' : 'Print All 3 (.PDF)'}
            </button>

            <button
              type="button"
              disabled={exportingKind !== null}
              onClick={handleDownloadCanvaPptx}
              title="Open Canva Home → Create a design → Import file to edit every text box, shape & photo"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5" />
              {exportingKind === 'canva-pptx'
                ? 'Building .PPTX…'
                : 'Canva Editable (3 IDs .PPTX)'}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Team IDs dialog"
              className="rounded-lg border border-white/12 bg-[#1b1f28] p-1.5 text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Member Selector & Live Editor Toggle Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 bg-[#12151b]/70 px-5 py-2.5 shrink-0">
          <div
            role="tablist"
            aria-label="Team 10334 Members"
            className="flex flex-wrap items-center gap-2"
          >
            {cards.map((member, index) => {
              const isSelected = member.key === activeCard.key;
              return (
                <button
                  key={member.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedKey(member.key)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'border-amber-500 bg-amber-500 text-slate-950 font-semibold'
                      : 'border-white/10 bg-[#1a1e26] text-slate-300 hover:text-white hover:border-white/25'
                  }`}
                >
                  <span className="font-mono-tabular text-[11px] opacity-80">
                    0{index + 1}
                  </span>
                  <span>{member.fullName}</span>
                  <span className="font-mono-tabular text-[11px] opacity-80">
                    · {member.studentId}
                  </span>
                </button>
              );
            })}
          </div>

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
            {editorOpen ? 'Hide Text Editor' : 'Edit ID Text'}
          </button>
        </div>

        {/* Canva Home Import Hint */}
        <div className="border-b border-amber-500/15 bg-amber-500/5 px-5 py-1.5 text-[11px] text-slate-300 shrink-0">
          <span className="font-semibold text-amber-400">Canva Editable Import:</span>{' '}
          Download <span className="text-white font-medium">.PPTX</span>, then on{' '}
          <span className="text-white font-medium">Canva Home</span> click{' '}
          <span className="text-white font-medium">Create a design → Import file</span>{' '}
          (keeps all text boxes, shapes &amp; circular portraits editable).
        </div>

        {/* Body: Live Card Preview + Optional Editor Drawer */}
        <div className="flex flex-1 min-h-0 overflow-hidden bg-[#0e1015]">
          <div className="flex-1 overflow-auto p-4 md:p-6 flex justify-center items-start">
            <div
              className="w-full max-w-[440px] shadow-[0_20px_60px_rgba(0,0,0,0.7)] rounded-md overflow-hidden border border-white/15 bg-white"
              style={{ aspectRatio: `${ID_CARD_VIEWBOX_WIDTH} / ${ID_CARD_VIEWBOX_HEIGHT}` }}
            >
              <TeamIdCardSvg
                ref={activeSvgRef}
                card={activeCard}
                idSuffix={`preview-${activeCard.key}`}
                className="w-full h-full block select-none"
              />
            </div>
          </div>

          {editorOpen && (
            <aside className="w-80 border-l border-white/10 bg-[#12151b] p-4 overflow-y-auto shrink-0 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Edit Selected ID
                </h3>
                <button
                  type="button"
                  onClick={() => setCards(DEFAULT_TEAM_MEMBER_IDS)}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset All
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Member Full Name</span>
                  <input
                    type="text"
                    value={activeCard.fullName}
                    onChange={(e) => updateActiveCard({ fullName: e.target.value })}
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Student ID Number</span>
                  <input
                    type="text"
                    value={activeCard.studentId}
                    onChange={(e) => updateActiveCard({ studentId: e.target.value })}
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Role Subtitle</span>
                  <input
                    type="text"
                    value={activeCard.roleLabel}
                    onChange={(e) => updateActiveCard({ roleLabel: e.target.value })}
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Team Number</span>
                  <input
                    type="text"
                    value={activeCard.teamNumber}
                    onChange={(e) => updateActiveCard({ teamNumber: e.target.value })}
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Project Acronym</span>
                  <input
                    type="text"
                    value={activeCard.projectAcronym}
                    onChange={(e) =>
                      updateActiveCard({ projectAcronym: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Footer Caption</span>
                  <input
                    type="text"
                    value={activeCard.footerLabel}
                    onChange={(e) => updateActiveCard({ footerLabel: e.target.value })}
                    className="w-full rounded-lg border border-white/12 bg-[#1a1e26] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </label>

                <div className="border-t border-white/10 pt-2.5 space-y-2">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-[11px] text-slate-300">
                      Show Lanyard Punch Slot
                    </span>
                    <input
                      type="checkbox"
                      checked={activeCard.showLanyardSlot}
                      onChange={(e) =>
                        updateActiveCard({ showLanyardSlot: e.target.checked })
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
                      checked={activeCard.showMotorAccents}
                      onChange={(e) =>
                        updateActiveCard({ showMotorAccents: e.target.checked })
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
