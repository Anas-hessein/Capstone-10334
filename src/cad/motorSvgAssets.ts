export type MotorSvgAssetId =
  | 'outlined-motor'
  | 'rotor-wheel'
  | 'solid-motor'
  | 'all-pack';

export interface MotorSvgAssetSpec {
  id: MotorSvgAssetId;
  label: string;
  description: string;
  filename: string;
  svg: string;
}

function buildMotorRotorPath(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  blades = 8
): string {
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
    teeth.push(
      `${i === 0 ? 'M' : 'L'} ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
    );
    for (let k = 1; k < pts.length; k++) {
      teeth.push(`L ${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}`);
    }
  }
  teeth.push('Z');
  return teeth.join(' ');
}

function circleHoleSubpath(cx: number, cy: number, r: number, sweep: 0 | 1): string {
  // Two semicircular arcs to create an evenodd / non-zero punch hole
  return [
    `M ${(cx - r).toFixed(1)} ${cy.toFixed(1)}`,
    `A ${r} ${r} 0 1 ${sweep} ${(cx + r).toFixed(1)} ${cy.toFixed(1)}`,
    `A ${r} ${r} 0 1 ${sweep} ${(cx - r).toFixed(1)} ${cy.toFixed(1)}`,
    'Z',
  ].join(' ');
}

export function buildOutlinedMotorSvg(strokeColor = '#0F0F0F'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 92" width="156" height="92" fill="none">
  <g transform="translate(64, 48)" stroke="${strokeColor}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
    <!-- Main Stator Housing -->
    <rect x="-34" y="-24" width="60" height="48" rx="6" />
    <!-- Cooling Fins -->
    <line x1="-26" y1="-14" x2="18" y2="-14" />
    <line x1="-26" y1="-5" x2="18" y2="-5" />
    <line x1="-26" y1="5" x2="18" y2="5" />
    <line x1="-26" y1="14" x2="18" y2="14" />
    <!-- Top M.P.D.S Terminal Junction Box -->
    <rect x="-15" y="-38" width="24" height="14" rx="2.5" />
    <line x1="-8" y1="-31" x2="2" y2="-31" />
    <!-- Rear Fan Cowl -->
    <path d="M -34 -22 C -48 -22, -52 -12, -52 0 C -52 12, -48 22, -34 22" />
    <line x1="-45" y1="-10" x2="-45" y2="10" />
    <!-- Front End-Bell & Drive Shaft -->
    <path d="M 26 -20 L 36 -14 L 36 14 L 26 20" />
    <rect x="36" y="-5.5" width="22" height="11" rx="2" />
    <line x1="42" y1="-1.5" x2="54" y2="-1.5" />
    <!-- Mounting Feet -->
    <path d="M -26 24 L -32 33 L -14 33 L -12 24" />
    <path d="M 8 24 L 6 33 L 24 33 L 18 24" />
    <!-- Diagnostic Vibration Signal Waves -->
    <path d="M 63 -11 Q 69 0 63 11" />
    <path d="M 71 -18 Q 79 0 71 18" />
  </g>
</svg>`;
}

export function buildRotorWheelSvg(fillColor = '#0F0F0F'): string {
  const outerTeeth = buildMotorRotorPath(100, 100, 88, 56, 8);
  const transparentRingCutout = circleHoleSubpath(100, 100, 27, 0);
  const centerHub = circleHoleSubpath(100, 100, 12.5, 1);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200" fill="none">
  <path fill="${fillColor}" fill-rule="evenodd" d="${outerTeeth} ${transparentRingCutout} ${centerHub}" />
</svg>`;
}

export function buildSolidMotorSvg(fillColor = '#0F0F0F'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 132 88" width="132" height="88" fill="none">
  <g transform="translate(62, 46)" fill="${fillColor}">
    <!-- Main Stator Body -->
    <rect x="-34" y="-22" width="58" height="44" rx="6" />
    <!-- Top Junction Box -->
    <rect x="-14" y="-35" width="22" height="14" rx="2.5" />
    <!-- Rear Fan Cowl -->
    <path d="M -34 -20 C -47 -20 -51 -11 -51 0 C -51 11 -47 20 -34 20 Z" />
    <!-- End-Bell & Drive Shaft -->
    <polygon points="24,-18 34,-12 34,12 24,18" />
    <rect x="34" y="-5.5" width="24" height="11" rx="2" />
    <!-- Mounting Feet -->
    <polygon points="-26,22 -32,32 -13,32 -11,22" />
    <polygon points="7,22 5,32 24,32 18,22" />
  </g>
</svg>`;
}

export function buildMotorGraphicsPackSvg(color = '#0F0F0F'): string {
  const rotorOuter = buildMotorRotorPath(292, 95, 72, 45, 8);
  const rotorHole = circleHoleSubpath(292, 95, 22, 0);
  const rotorHub = circleHoleSubpath(292, 95, 10, 1);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 190" width="560" height="190" fill="none">
  <!-- 1. Outlined AC Induction Motor with Cooling Fins & Vibration Waves -->
  <g transform="translate(86, 96)" stroke="${color}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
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
    <path d="M 63 -11 Q 69 0 63 11" />
    <path d="M 71 -18 Q 79 0 71 18" />
  </g>

  <!-- 2. Motor Rotor Wheel -->
  <path fill="${color}" fill-rule="evenodd" d="${rotorOuter} ${rotorHole} ${rotorHub}" />

  <!-- 3. Solid AC Motor Silhouette -->
  <g transform="translate(466, 96)" fill="${color}">
    <rect x="-34" y="-22" width="58" height="44" rx="6" />
    <rect x="-14" y="-35" width="22" height="14" rx="2.5" />
    <path d="M -34 -20 C -47 -20 -51 -11 -51 0 C -51 11 -47 20 -34 20 Z" />
    <polygon points="24,-18 34,-12 34,12 24,18" />
    <rect x="34" y="-5.5" width="24" height="11" rx="2" />
    <polygon points="-26,22 -32,32 -13,32 -11,22" />
    <polygon points="7,22 5,32 24,32 18,22" />
  </g>
</svg>`;
}

export function getMotorSvgAssets(): MotorSvgAssetSpec[] {
  return [
    {
      id: 'outlined-motor',
      label: 'Outlined AC Motor (.SVG)',
      description: 'Cooling fins, junction box, drive shaft & vibration waves',
      filename: 'mpds_ac_motor_outlined.svg',
      svg: buildOutlinedMotorSvg(),
    },
    {
      id: 'rotor-wheel',
      label: 'Motor Rotor Wheel (.SVG)',
      description: '8-blade stator/impeller wheel with transparent hub',
      filename: 'mpds_motor_rotor_wheel.svg',
      svg: buildRotorWheelSvg(),
    },
    {
      id: 'solid-motor',
      label: 'Solid Motor Silhouette (.SVG)',
      description: 'Filled AC induction motor silhouette for corners',
      filename: 'mpds_ac_motor_solid.svg',
      svg: buildSolidMotorSvg(),
    },
    {
      id: 'all-pack',
      label: 'All 3 Motor Graphics Sheet (.SVG)',
      description: 'Combined transparent-background vector sheet',
      filename: 'mpds_all_motor_graphics.svg',
      svg: buildMotorGraphicsPackSvg(),
    },
  ];
}
