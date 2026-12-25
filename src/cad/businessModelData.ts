export type BusinessModelBlockId =
  | 'keyPartners'
  | 'keyActivities'
  | 'keyResources'
  | 'valuePropositions'
  | 'customerRelationship'
  | 'channels'
  | 'customerSegment'
  | 'costStructure'
  | 'revenueStreams';

export interface BusinessModelCanvasContent {
  headerTitle: string;
  teamAttribution: string;
  blocks: Record<BusinessModelBlockId, string[]>;
}

export interface WrappedBullet {
  lines: string[];
}

export const BMC_VIEWBOX_WIDTH = 1920;
export const BMC_VIEWBOX_HEIGHT = 1080;

export const BMC_CARD_TITLES: Record<BusinessModelBlockId, string> = {
  keyPartners: 'Key Partners',
  keyActivities: 'Key Activities',
  keyResources: 'Key Resources',
  valuePropositions: 'Value Propositions',
  customerRelationship: 'Customer Relationship',
  channels: 'Channels',
  customerSegment: 'Customer Segment',
  costStructure: 'Cost Structure',
  revenueStreams: 'Revenue Streams',
};

export const DEFAULT_BUSINESS_MODEL_CONTENT: BusinessModelCanvasContent = {
  headerTitle: 'Business Model Canvas',
  teamAttribution: 'Design by : Team 10334',
  blocks: {
    keyPartners: [
      'Hawamdiya Sugar Refining Plant (Giza field validation & pilot partner)',
      'STEM Capstone engineering mentors & academic faculty advisors',
      'Local electronics & PLA filament suppliers (Cairo / Giza)',
      'Industrial motor repair & reliability maintenance contractors',
      'Hardware upgrade vendors (Analog Devices ADXL356 & TMCS1100)',
    ],
    keyActivities: [
      '3,200 Hz vibration & current capture (ADXL345 + SCT-013)',
      '62-feature FFT & Extra Trees (T=400) AI diagnosis',
      'Pico W Wi-Fi HTTP server & FastAPI 4-page dashboard',
      '1/3 HP motor bench testing & 8-fold LOFO validation',
    ],
    keyResources: [
      'Team 10334: Anas Hessen, Mohamed Hamdy & Salem Ahmed',
      '1,979 EGP BOM: Pico W, ADXL345, SCT-013, OLED & HW-373',
      '104×92×30 mm 3D-printed box & 3.5 mm AUX bias board',
      'ZZU-MCC5 + motor data (92.63% sys / 86.67% AI acc.)',
    ],
    valuePropositions: [
      'Clip-on non-invasive motor diagnostics (< 1 kg) — zero machine rewiring',
      'Early AI detection: Bearing Faults (100% F1), Misalignment & Unbalance',
      'High-value local BOM (1,979 EGP) vs. high-cost imported analyzers',
      'Fast 3.63 s avg fault response with ultra-low 0.26 W peak power (3.3 V)',
      'Instant on-box 1.3" OLED health readout + remote FastAPI web alerts',
      'USB-C rechargeable 18650 node built to cut 5–20% unplanned downtime',
    ],
    customerRelationship: [
      'On-site factory pilot mounting & baseline calibration',
      'Automated web health scoring & early fault alerts',
      'Continuous firmware & AI model retraining updates',
      'Dedicated technical SLA for plant engineering teams',
    ],
    channels: [
      'Direct B2B outreach (Hawamdiya & Giza industrial zones)',
      'FastAPI web dashboard & live Wi-Fi monitoring UI',
      'Engineering expos, STEM contests & tech incubators',
      'Motor repair workshops & reliability contractors',
    ],
    customerSegment: [
      'Egyptian sugar, food & heavy manufacturing plants (e.g., Hawamdiya — 419 workers impacted)',
      'Small & medium factories operating continuous 3-phase & 1/3 HP AC motors',
      'Plant reliability & preventive maintenance engineering teams',
      'Industrial vocational labs & university machinery testbeds',
    ],
    costStructure: [
      'Prototype Hardware BOM (~1,979 EGP/unit): Pico W (950), ADXL345 (369), SCT-013 (350), OLED (220), 18650 + HW-373 (90)',
      '3D printing PLA enclosure (~2.5h print), 3.5 mm AUX signal-conditioning board & assembly',
      'Motor fault data collection, FastAPI cloud/server hosting & R&D v2 upgrades (ADXL356 / TMCS1100)',
    ],
    revenueStreams: [
      'Hardware Unit Sales: turnkey M.P.D.S diagnostic nodes (B2B industrial margin over 1,979 EGP BOM)',
      'SaaS Fleet Subscription: monthly/annual AI diagnostics dashboard, alerts & historical fault logs',
      'Turnkey Services: on-site plant installation, calibration & custom multi-motor scaling contracts',
    ],
  },
};

export function wrapTextLines(text: string, maxCharsPerLine: number): string[] {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCharsPerLine) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function wrapBlockBullets(
  bullets: string[],
  maxCharsPerLine: number
): WrappedBullet[] {
  return bullets
    .map((b) => b.trim())
    .filter(Boolean)
    .map((bullet) => ({
      lines: wrapTextLines(bullet, maxCharsPerLine),
    }));
}

export function countTotalWrappedLines(
  wrapped: WrappedBullet[],
  lineHeightPx: number,
  bulletGapPx: number
): number {
  if (wrapped.length === 0) return 0;
  let total = 0;
  wrapped.forEach((b, idx) => {
    total += b.lines.length * lineHeightPx;
    if (idx < wrapped.length - 1) total += bulletGapPx;
  });
  return total;
}
