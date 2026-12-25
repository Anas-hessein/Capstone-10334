import React, { useMemo, useRef, useState } from 'react';
import { Download, Image as ImageIcon, X } from 'lucide-react';
import {
  SCHEMATIC_NETS,
  SCT013_CONDITIONING_SPECS,
} from '../cad/circuitSchematic';

interface CircuitDiagramModalProps {
  open: boolean;
  onClose: () => void;
}

type NetFilter = 'all' | 'power' | 'i2c' | 'analog' | 'ground';

const FILTER_OPTIONS: { id: NetFilter; label: string }[] = [
  { id: 'all', label: 'All Connections' },
  { id: 'power', label: 'Power (3.7V / 5V / 3.3V)' },
  { id: 'i2c', label: 'I2C0 (OLED + ADXL345)' },
  { id: 'analog', label: 'SCT-013 + 3.5mm AUX' },
  { id: 'ground', label: 'GND' },
];

interface PictorialWire {
  id: string;
  label: string;
  category: 'power' | 'i2c' | 'analog' | 'ground';
  color: string;
  points: [number, number][];
  dashed?: boolean;
  dots?: [number, number][];
}

const PICTORIAL_WIRES: PictorialWire[] = [
  // 1. 18650 Holder Real Wire Leads -> HW-373 (B+ / B-)
  {
    id: 'w-bat-pos',
    label: '18650 Holder Red Lead (+) -> HW-373 B+',
    category: 'power',
    color: '#dc2626',
    points: [
      [963, 88],
      [845, 88],
      [845, 40],
      [685, 40],
      [685, 80],
    ],
    dots: [
      [963, 88],
      [685, 80],
    ],
  },
  {
    id: 'w-bat-neg',
    label: '18650 Holder Black Lead (-) -> HW-373 B-',
    category: 'ground',
    color: '#111827',
    points: [
      [991, 95],
      [991, 29],
      [699, 29],
      [699, 67],
    ],
    dots: [
      [991, 95],
      [699, 67],
    ],
  },

  // 2. HW-373 -> Pico W Power & Ground
  {
    id: 'w-5v-vsys',
    label: 'HW-373 OUT+ (5V) -> Pico W VSYS (Pin 39)',
    category: 'power',
    color: '#dc2626',
    points: [
      [664, 93],
      [592, 93],
      [592, 184],
      [503, 184],
    ],
    dots: [
      [664, 93],
      [503, 184],
    ],
  },
  {
    id: 'w-hw-gnd',
    label: 'HW-373 OUT- -> Pico W GND (Pin 38) & Common GND',
    category: 'ground',
    color: '#111827',
    points: [
      [714, 56],
      [714, 44],
      [608, 44],
      [608, 195],
      [503, 195],
    ],
    dots: [
      [714, 56],
      [503, 195],
      [608, 195],
    ],
  },

  // 3. Pico W 3.3V -> Right Bias + Left 3.3V Rail -> OLED & ADXL345
  {
    id: 'w-3v3-aux',
    label: 'Pico W 3V3 (Pin 36) -> 10kΩ R1 (1.65V Bias Top)',
    category: 'power',
    color: '#ea580c',
    points: [
      [503, 216],
      [584, 216],
      [584, 368],
      [660, 368],
    ],
    dots: [
      [503, 216],
      [660, 368],
    ],
  },
  {
    id: 'w-gnd-aux',
    label: 'Common GND -> 10kΩ R2 & 10µF Cap',
    category: 'ground',
    color: '#111827',
    points: [
      [608, 195],
      [608, 512],
      [660, 512],
    ],
    dots: [
      [608, 195],
      [660, 512],
    ],
  },
  {
    id: 'w-3v3-left-bus',
    label: 'Breadboard +3.3V Rail -> OLED VDD & ADXL345 VCC / CS',
    category: 'power',
    color: '#ea580c',
    points: [
      [503, 216],
      [570, 216],
      [570, 62],
      [126, 62],
      [126, 106],
    ],
    dots: [
      [126, 106],
      [292, 62],
    ],
  },
  {
    id: 'w-3v3-adxl-trunk',
    label: '+3.3V Rail -> ADXL345 VCC & CS (I2C Mode)',
    category: 'power',
    color: '#ea580c',
    points: [
      [292, 62],
      [292, 453],
      [206, 453],
    ],
    dots: [
      [292, 453],
      [206, 453],
    ],
  },
  {
    id: 'w-3v3-adxl-cs',
    label: '+3.3V -> ADXL345 CS',
    category: 'power',
    color: '#ea580c',
    points: [
      [292, 444],
      [194, 444],
    ],
    dots: [
      [292, 444],
      [194, 444],
    ],
  },

  // 4. Left Ground Bus -> OLED GND & ADXL345 GND / SDO
  {
    id: 'w-gnd-left-bus',
    label: 'Pico W Pin 3 GND -> OLED GND & ADXL345 GND / SDO',
    category: 'ground',
    color: '#111827',
    points: [
      [381, 195],
      [278, 195],
      [278, 462],
      [218, 462],
    ],
    dots: [
      [381, 195],
      [278, 195],
      [218, 462],
    ],
  },
  {
    id: 'w-gnd-oled',
    label: 'GND -> OLED GND',
    category: 'ground',
    color: '#111827',
    points: [
      [278, 195],
      [278, 72],
      [137, 72],
      [137, 106],
    ],
    dots: [[137, 106]],
  },
  {
    id: 'w-gnd-adxl-sdo',
    label: 'GND -> ADXL345 SDO (Addr 0x53)',
    category: 'ground',
    color: '#111827',
    points: [
      [278, 417],
      [159, 417],
    ],
    dots: [
      [278, 417],
      [159, 417],
    ],
  },

  // 5. Shared I2C0 Bus (GP4 SDA = cyan, GP5 SCL = indigo)
  {
    id: 'w-i2c-scl-oled',
    label: 'Pico W GP5 (SCL) -> OLED SCK & ADXL345 SCL',
    category: 'i2c',
    color: '#4f46e5',
    points: [
      [381, 237],
      [262, 237],
      [262, 82],
      [150, 82],
      [150, 106],
    ],
    dots: [
      [381, 237],
      [262, 237],
      [150, 106],
    ],
  },
  {
    id: 'w-i2c-scl-adxl',
    label: 'GP5 (SCL) -> ADXL345 SCL',
    category: 'i2c',
    color: '#4f46e5',
    points: [
      [262, 237],
      [262, 399],
      [135, 399],
    ],
    dots: [[135, 399]],
  },
  {
    id: 'w-i2c-sda-oled',
    label: 'Pico W GP4 (SDA) -> OLED SDA & ADXL345 SDA',
    category: 'i2c',
    color: '#0284c7',
    points: [
      [381, 226],
      [246, 226],
      [246, 92],
      [163, 92],
      [163, 106],
    ],
    dots: [
      [381, 226],
      [246, 226],
      [163, 106],
    ],
  },
  {
    id: 'w-i2c-sda-adxl',
    label: 'GP4 (SDA) -> ADXL345 SDA',
    category: 'i2c',
    color: '#0284c7',
    points: [
      [246, 226],
      [246, 408],
      [147, 408],
    ],
    dots: [[147, 408]],
  },

  // 6. 3.5mm AUX Breakout <-> Pico W GP26 ADC0
  {
    id: 'w-adc0-tip',
    label: '3.5mm AUX TIP (22Ω Burden) -> Pico W GP26 (ADC0)',
    category: 'analog',
    color: '#16a34a',
    points: [
      [758, 462],
      [718, 462],
      [718, 376],
      [568, 376],
      [568, 268],
      [503, 268],
    ],
    dots: [
      [758, 462],
      [503, 268],
    ],
  },

  // 7. SCT-013 3.5mm TRS Plug -> 3.5mm AUX Breakout Socket
  {
    id: 'w-sct-tip',
    label: 'SCT-013 3.5mm Plug TIP (CT+) -> AUX Jack TIP',
    category: 'analog',
    color: '#16a34a',
    points: [
      [898, 470],
      [874, 470],
      [874, 442],
      [828, 442],
    ],
    dots: [
      [898, 470],
      [828, 442],
    ],
  },
  {
    id: 'w-sct-sleeve',
    label: 'SCT-013 3.5mm Plug SLEEVE (CT-) -> AUX Jack SLEEVE (1.65V Bias)',
    category: 'analog',
    color: '#78350f',
    points: [
      [924, 478],
      [924, 514],
      [868, 514],
      [868, 452],
      [828, 452],
    ],
    dots: [
      [924, 478],
      [828, 452],
    ],
  },
];

async function serializeSvgWithInlinedPhotos(svgEl: SVGSVGElement): Promise<string> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  const images = Array.from(clone.querySelectorAll('image'));
  await Promise.all(
    images.map(async (imgNode) => {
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
        // Ignore if asset fetch fails; keep original href
      }
    })
  );
  return new XMLSerializer().serializeToString(clone);
}

export const CircuitDiagramModal: React.FC<CircuitDiagramModalProps> = ({
  open,
  onClose,
}) => {
  const [filter, setFilter] = useState<NetFilter>('all');
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const activeWire = useMemo(
    () => PICTORIAL_WIRES.find((w) => w.id === selectedWireId) ?? null,
    [selectedWireId]
  );

  if (!open) return null;

  const isWireVisible = (cat: PictorialWire['category'], id: string) => {
    if (selectedWireId) return selectedWireId === id;
    if (filter === 'all') return true;
    return filter === cat;
  };

  const handleDownloadSvg = async () => {
    if (!svgRef.current) return;
    const svgText = await serializeSvgWithInlinedPhotos(svgRef.current);
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'iot_box_wiring_diagram.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadPng = async () => {
    if (!svgRef.current) return;
    const svgText = await serializeSvgWithInlinedPhotos(svgRef.current);
    const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 2320;
      canvas.height = 1360;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) return;
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = 'iot_box_wiring_diagram.png';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="circuit-modal-title"
    >
      <div className="w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-xl border border-white/12 bg-[#161920] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
          <div>
            <h2 id="circuit-modal-title" className="text-lg font-semibold text-white">
              Component Wiring Diagram &amp; 3.5mm AUX Breakout
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
              18650 Cell → HW-373 → 400-Pin Breadboard &amp; Pico W · 1.3&quot; OLED + ADXL345 (I2C) · SCT-013 + 3.5mm AUX Breakout (ADC0)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close circuit diagram"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/8 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Signal Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex flex-wrap rounded-lg bg-[#111317] p-1 border border-white/10 gap-1"
              role="group"
              aria-label="Wiring net filter"
            >
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFilter(opt.id);
                    setSelectedWireId(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filter === opt.id && !selectedWireId
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono-tabular text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-xs bg-[#dc2626]" /> 3.7V / 5V
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-xs bg-[#ea580c]" /> +3.3V
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-xs bg-[#0284c7]" /> SDA / SCL
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-xs bg-[#16a34a]" /> SCT-013 Tip (ADC0)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-xs bg-[#78350f]" /> Sleeve (Bias)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-xs bg-[#111827] border border-white/30" /> GND
              </span>
            </div>
          </div>

          {/* Real-Photo Component Wiring Diagram on Pure White Sheet */}
          <div className="rounded-xl border border-white/15 bg-white overflow-x-auto shadow-inner">
            <svg
              ref={svgRef}
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 1160 680"
              className="w-full min-w-[820px] h-auto block select-none"
            >
              <defs>
                <linearGradient id="metalGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#e2e8f0" />
                  <stop offset="50%" stopColor="#cbd5e1" />
                  <stop offset="100%" stopColor="#94a3b8" />
                </linearGradient>
                <filter id="partShadow" x="-8%" y="-8%" width="118%" height="120%">
                  <feDropShadow dx="1.5" dy="3" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.16" />
                </filter>
              </defs>

              {/* Pure White Diagram Sheet */}
              <rect width="1160" height="680" fill="#ffffff" />

              {/* ================================================================= */}
              {/* 1. REAL PHOTO: 1.3" I2C OLED DISPLAY (Top-Left)                    */}
              {/* ================================================================= */}
              <g filter="url(#partShadow)">
                <image
                  href="./assets/components/oled-13.png"
                  x="58"
                  y="96"
                  width="174"
                  height="164"
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>
              <text x="145" y="282" textAnchor="middle" fill="#0f172a" fontSize="15.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                1.3&quot; OLED Display
              </text>
              <text x="145" y="299" textAnchor="middle" fill="#475569" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                I2C (0x3C) · Lid Mount
              </text>

              {/* ================================================================= */}
              {/* 2. REAL PHOTO: ADXL345 (GY-291) ACCELEROMETER (Bottom-Left)        */}
              {/* ================================================================= */}
              <g filter="url(#partShadow)">
                <image
                  href="./assets/components/adxl345.png"
                  x="44"
                  y="388"
                  width="184"
                  height="168"
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>
              <text x="136" y="576" textAnchor="middle" fill="#0f172a" fontSize="15.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                ADXL345 Sensor (GY-291)
              </text>
              <text x="136" y="593" textAnchor="middle" fill="#475569" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                3-Axis Vibration (M12 Port 1)
              </text>

              {/* ================================================================= */}
              {/* 3. REAL PHOTOS: 400-PIN BREADBOARD + RASPBERRY PI PICO W (Center)  */}
              {/* ================================================================= */}
              <g filter="url(#partShadow)">
                <image
                  href="./assets/components/breadboard-400.png"
                  x="320"
                  y="128"
                  width="244"
                  height="376"
                  preserveAspectRatio="xMidYMid meet"
                />
                <image
                  href="./assets/components/pico-w.png"
                  x="396"
                  y="158"
                  width="92"
                  height="229"
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>

              <text x="442" y="528" textAnchor="middle" fill="#0f172a" fontSize="15.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                Raspberry Pi Pico W
              </text>
              <text x="442" y="546" textAnchor="middle" fill="#475569" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                on 400-Pin Breadboard
              </text>

              {/* ================================================================= */}
              {/* 4. REAL PHOTO: HW-373 / TP4056 CHARGER MODULE (Top-Center)         */}
              {/* ================================================================= */}
              <g filter="url(#partShadow)">
                <image
                  href="./assets/components/hw373.png"
                  x="644"
                  y="48"
                  width="166"
                  height="129"
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>
              <text x="727" y="196" textAnchor="middle" fill="#0f172a" fontSize="15.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                HW-373 Module
              </text>
              <text x="727" y="213" textAnchor="middle" fill="#475569" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                Li-ion Charger + 5V Boost
              </text>

              {/* ================================================================= */}
              {/* 5. REAL PHOTO: 3.7V 18650 BATTERY HOLDER (Top-Right)               */}
              {/* ================================================================= */}
              <g filter="url(#partShadow)">
                <image
                  href="./assets/components/battery-18650.png"
                  x="888"
                  y="44"
                  width="232"
                  height="167"
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>
              <text x="1016" y="229" textAnchor="middle" fill="#0f172a" fontSize="15.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                3.7V 18650 Battery Holder
              </text>
              <text x="1016" y="246" textAnchor="middle" fill="#475569" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                Single-Cell Li-ion Supply
              </text>

              {/* ================================================================= */}
              {/* 6. REAL PHOTO: 3.5mm TRS AUX BREAKOUT + BIAS / BURDEN CONDITIONING */}
              {/* ================================================================= */}
              <g filter="url(#partShadow)">
                {/* Conditioning circuit backdrop card */}
                <rect x="614" y="344" width="246" height="196" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />

                {/* Real SparkFun 3.5mm Audio Jack Breakout PCB */}
                <image
                  href="./assets/components/aux-breakout.png"
                  x="728"
                  y="378"
                  width="128"
                  height="106"
                  preserveAspectRatio="xMidYMid meet"
                />

                {/* Vertical Axial Burden Resistor R_B = 22Ω across TIP (y=462) & SLEEVE (y=428) */}
                <line x1="718" y1="462" x2="758" y2="462" stroke="#16a34a" strokeWidth="2.5" />
                <line x1="704" y1="428" x2="704" y2="462" stroke="#64748b" strokeWidth="2" />
                <line x1="704" y1="462" x2="718" y2="462" stroke="#16a34a" strokeWidth="2.5" />
                <rect x="696" y="432" width="16" height="25" rx="4" fill="#e7cfa8" stroke="#a16207" strokeWidth="1" />
                <rect x="696" y="437" width="16" height="3" fill="#dc2626" />
                <rect x="696" y="442" width="16" height="3" fill="#dc2626" />
                <rect x="696" y="447" width="16" height="3" fill="#111827" />
                <text x="708" y="402" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="700" fontFamily="monospace">
                  R_B 22Ω
                </text>

                {/* Axial Resistor R1 = 10kΩ (+3.3V -> 1.65V Bias) */}
                <rect x="652" y="382" width="16" height="36" rx="4" fill="#bfdbfe" stroke="#2563eb" strokeWidth="1" />
                <rect x="652" y="390" width="16" height="3" fill="#78350f" />
                <rect x="652" y="396" width="16" height="3" fill="#111827" />
                <rect x="652" y="402" width="16" height="3" fill="#f97316" />
                <text x="647" y="404" textAnchor="end" fill="#0f172a" fontSize="9" fontWeight="700" fontFamily="monospace">
                  R1 10kΩ
                </text>
                <line x1="660" y1="368" x2="660" y2="382" stroke="#ea580c" strokeWidth="2.5" />
                <line x1="660" y1="418" x2="660" y2="428" stroke="#78350f" strokeWidth="2.5" />

                {/* Axial Resistor R2 = 10kΩ (1.65V Bias -> GND) */}
                <rect x="652" y="468" width="16" height="36" rx="4" fill="#bfdbfe" stroke="#2563eb" strokeWidth="1" />
                <rect x="652" y="476" width="16" height="3" fill="#78350f" />
                <rect x="652" y="482" width="16" height="3" fill="#111827" />
                <rect x="652" y="488" width="16" height="3" fill="#f97316" />
                <text x="647" y="490" textAnchor="end" fill="#0f172a" fontSize="9" fontWeight="700" fontFamily="monospace">
                  R2 10kΩ
                </text>
                <line x1="660" y1="428" x2="660" y2="468" stroke="#78350f" strokeWidth="2.5" />
                <line x1="660" y1="504" x2="660" y2="512" stroke="#111827" strokeWidth="2.5" />

                {/* 10µF Radial Electrolytic Capacitor (1.65V Bias -> GND) */}
                <circle cx="702" cy="486" r="12" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
                <path d="M 702 474 A 12 12 0 0 1 714 486 L 702 486 Z" fill="#94a3b8" />
                <text x="702" y="523" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="700" fontFamily="monospace">
                  10µF
                </text>

                {/* 1.65V Mid-Rail Bias Bus connecting R1/R2 junction -> 10µF -> R_B top -> SLEEVE */}
                <line x1="660" y1="428" x2="747" y2="428" stroke="#78350f" strokeWidth="2.5" />
                <line x1="702" y1="428" x2="702" y2="474" stroke="#78350f" strokeWidth="2" />
                <line x1="702" y1="498" x2="702" y2="512" stroke="#111827" strokeWidth="2" />
                <line x1="660" y1="512" x2="702" y2="512" stroke="#111827" strokeWidth="2.5" />
                <circle cx="660" cy="428" r="4" fill="#78350f" />
                <circle cx="704" cy="428" r="3.5" fill="#78350f" />
                <circle cx="747" cy="428" r="3.5" fill="#78350f" />
                <circle cx="718" cy="462" r="3.5" fill="#16a34a" />
                <text x="681" y="421" textAnchor="middle" fill="#78350f" fontSize="8" fontWeight="700" fontFamily="monospace">
                  1.65V
                </text>
              </g>
              <text x="737" y="566" textAnchor="middle" fill="#0f172a" fontSize="15.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                3.5mm TRS AUX Breakout
              </text>
              <text x="737" y="584" textAnchor="middle" fill="#475569" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                Breakout + 22Ω Burden · 0.09–3.21V ADC0
              </text>

              {/* ================================================================= */}
              {/* 7. REAL PHOTO: SCT-013-000 CLAMP + 3.5mm TRS PLUG (Bottom-Right)   */}
              {/* ================================================================= */}
              <g filter="url(#partShadow)">
                <image
                  href="./assets/components/sct013.png"
                  x="946"
                  y="294"
                  width="176"
                  height="149"
                  preserveAspectRatio="xMidYMid meet"
                />

                {/* Smooth cable extension from real SCT-013 cable tip [948, 437] into 3.5mm TRS plug */}
                <path
                  d="M 948 437 C 940 452, 976 472, 960 472"
                  fill="none"
                  stroke="#18181b"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />

                {/* Realistic 3.5mm Male TRS Audio Plug */}
                <rect x="930" y="461" width="32" height="22" rx="4" fill="#18181b" />
                <rect x="898" y="466" width="32" height="12" rx="2" fill="url(#metalGrad)" stroke="#475569" strokeWidth="1" />
                <rect x="908" y="466" width="3" height="12" fill="#09090b" />
                <rect x="918" y="466" width="3" height="12" fill="#09090b" />
                <text x="930" y="497" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="700" fontFamily="monospace">
                  3.5mm TRS Plug
                </text>
              </g>
              <text x="1034" y="566" textAnchor="middle" fill="#0f172a" fontSize="15.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                SCT-013-000 Clamp
              </text>
              <text x="1034" y="584" textAnchor="middle" fill="#475569" fontSize="11.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                100A/50mA CT Probe (M12 Port 2)
              </text>

              {/* ================================================================= */}
              {/* 8. BOLD COLOR-CODED WIRING TRACES & SOLDER JUNCTIONS              */}
              {/* ================================================================= */}
              {PICTORIAL_WIRES.map((wire) => {
                const visible = isWireVisible(wire.category, wire.id);
                const pts = wire.points.map(([x, y]) => `${x},${y}`).join(' ');
                return (
                  <g
                    key={wire.id}
                    onClick={() =>
                      setSelectedWireId((prev) => (prev === wire.id ? null : wire.id))
                    }
                    className="cursor-pointer"
                    opacity={visible ? 1 : 0.14}
                  >
                    <polyline
                      points={pts}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="12"
                    />
                    <polyline
                      points={pts}
                      fill="none"
                      stroke={wire.color}
                      strokeWidth={selectedWireId === wire.id ? 4.8 : 3.2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      strokeDasharray={wire.dashed ? '6 5' : undefined}
                    />
                    {wire.dots?.map(([dx, dy], idx) => (
                      <circle
                        key={idx}
                        cx={dx}
                        cy={dy}
                        r="4.5"
                        fill={wire.color}
                        stroke="#ffffff"
                        strokeWidth="1"
                      />
                    ))}
                  </g>
                );
              })}

              {/* Crisp Pin Callout Flags Rendered ABOVE Wires (Zero Wire Overlap) */}
              {[
                { x: 332, y: 183, text: 'GND(3)', bg: '#1e293b', fg: '#ffffff', anchor: 'end' as const },
                { x: 332, y: 214, text: 'GP4(SDA)', bg: '#0284c7', fg: '#ffffff', anchor: 'end' as const },
                { x: 332, y: 251, text: 'GP5(SCL)', bg: '#4f46e5', fg: '#ffffff', anchor: 'end' as const },
                { x: 552, y: 173, text: 'VSYS(39)', bg: '#dc2626', fg: '#ffffff', anchor: 'start' as const },
                { x: 552, y: 196, text: 'GND(38)', bg: '#1e293b', fg: '#ffffff', anchor: 'start' as const },
                { x: 552, y: 229, text: '3V3(36)', bg: '#ea580c', fg: '#ffffff', anchor: 'start' as const },
                { x: 552, y: 280, text: 'GP26(A0)', bg: '#16a34a', fg: '#ffffff', anchor: 'start' as const },
              ].map((tag) => {
                const w = tag.text.length * 5.6 + 8;
                const rx = tag.anchor === 'end' ? tag.x - w : tag.x;
                return (
                  <g key={tag.text}>
                    <rect
                      x={rx}
                      y={tag.y - 7}
                      width={w}
                      height="13.5"
                      rx="3"
                      fill={tag.bg}
                      stroke="#ffffff"
                      strokeWidth="1.2"
                    />
                    <text
                      x={rx + w / 2}
                      y={tag.y + 2.5}
                      textAnchor="middle"
                      fill={tag.fg}
                      fontSize="8"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {tag.text}
                    </text>
                  </g>
                );
              })}

              {/* Footer Title Strip inside Printable Sheet */}
              <text x="44" y="654" fill="#64748b" fontSize="11.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                IoT Predictive Maintenance Junction Box · 3.7V 18650 + HW-373 + Pico W + 1.3&quot; OLED + ADXL345 + SCT-013 (3.5mm AUX Breakout)
              </text>
            </svg>
          </div>

          {/* Active Wire Callout + 3.5mm AUX Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-white/10 bg-[#1c2029] p-3.5 space-y-1">
              <div className="font-semibold text-amber-400">
                3.5mm TRS AUX Breakout Conditioning (SCT-013 → Pico W ADC0)
              </div>
              <div className="text-slate-300 font-mono-tabular">
                {SCT013_CONDITIONING_SPECS.auxPinout}
              </div>
              <div className="text-slate-400 font-mono-tabular">
                R_B = 22Ω across Tip–Sleeve · R1/R2 = 10kΩ + 10µF Cap → 1.65V Bias (0.09V–3.21V at 100A RMS)
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#1c2029] p-3.5 space-y-1">
              <div className="font-semibold text-white">
                {activeWire ? `Selected Wire: ${activeWire.label}` : 'Click any colored wire or row below to highlight'}
              </div>
              <div className="text-slate-400">
                {activeWire
                  ? `Signal group: ${activeWire.category.toUpperCase()} — click again or select a filter above to reset.`
                  : 'Shared I2C0 Bus: GP4 (SDA) & GP5 (SCL) drive 1.3" OLED (0x3C) & ADXL345 (0x53, CS=3.3V, SDO=GND).'}
              </div>
            </div>
          </div>

          {/* Complete Pin-to-Pin Connection Schedule */}
          <div className="overflow-x-auto rounded-lg border border-white/10 max-h-48 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#1c2029] text-slate-400 sticky top-0">
                <tr>
                  <th className="px-3.5 py-2 font-medium">Signal / Net</th>
                  <th className="px-3.5 py-2 font-medium">Source</th>
                  <th className="px-3.5 py-2 font-medium">Destination</th>
                  <th className="px-3.5 py-2 font-medium">Engineering Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-slate-200">
                {SCHEMATIC_NETS.map((net) => (
                  <tr key={net.id} className="hover:bg-white/5">
                    <td className="px-3.5 py-2 font-mono-tabular font-medium whitespace-nowrap">
                      <span
                        className="inline-block h-2 w-2 rounded-full mr-2"
                        style={{ backgroundColor: net.color }}
                      />
                      {net.name}
                    </td>
                    <td className="px-3.5 py-2 font-mono-tabular text-slate-300 whitespace-nowrap">
                      {net.from.componentId}.{net.from.pinId}
                    </td>
                    <td className="px-3.5 py-2 font-mono-tabular text-slate-300 whitespace-nowrap">
                      {net.to.componentId}.{net.to.pinId}
                    </td>
                    <td className="px-3.5 py-2 text-slate-400">{net.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
