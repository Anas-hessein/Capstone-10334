/**
 * Grounded showcase data for Team 10334 — M.P.D.S (Motor Predictive Diagnosis System).
 * Every metric, component cost, model score, team entry, and linked document matches
 * the verified project files.
 */

export type ShowcaseTabId = 'overview' | 'prototype' | 'models' | 'team' | 'pico' | 'cad' | 'documents';

export interface ShowcaseMetric {
  value: string;
  unit?: string;
  label: string;
  detail: string;
}

export interface SignalStep {
  index: string;
  title: string;
  detail: string;
}

export interface ModelBenchmark {
  id: string;
  name: string;
  architecture: string;
  accuracyPercent: number;
  statusLabel: string;
  isBest: boolean;
  notes: string;
}

export interface FaultClassSpec {
  name: string;
  signature: string;
  highlight: string;
}

export interface BomLineItem {
  component: string;
  specification: string;
  costEgp: number;
}

export type ProjectPdfGroup = 'exhibition' | 'logbook';

export interface ProjectPdfDocument {
  id: string;
  title: string;
  shortTitle: string;
  category: string;
  group: ProjectPdfGroup;
  pageCount: number;
  meta: string;
  description: string;
  filePath: string;
  previewImagePath?: string;
}

export interface TeamMemberProfile {
  key: 'salem' | 'hamdy' | 'anas';
  fullName: string;
  studentId: string;
  focusArea: string;
  logbookId: string;
}

export const KEY_METRICS: ShowcaseMetric[] = [
  {
    value: '92.63',
    unit: '%',
    label: 'System Accuracy',
    detail: '86.67% AI · 8-fold leave-one-file-out CV',
  },
  {
    value: '3,200',
    unit: 'Hz',
    label: 'Capture Rate',
    detail: '3 s window · 9,600 samples per run',
  },
  {
    value: '1,979',
    unit: 'EGP',
    label: 'Prototype BOM',
    detail: 'Clip-on unit under 1 kg, zero rewiring',
  },
  {
    value: '3.63',
    unit: 's',
    label: 'Avg Fault Response',
    detail: '0.26 W peak power at 3.3 V',
  },
];

export const SIGNAL_PIPELINE_STEPS: SignalStep[] = [
  {
    index: '01',
    title: 'SCT-013 Current',
    detail: 'Non-invasive split-core motor current clamp via 3.5 mm AUX bias circuit',
  },
  {
    index: '02',
    title: 'ADXL345 Vibration',
    detail: '3-axis accelerometer (X / Y / Z) mounted directly on the motor housing',
  },
  {
    index: '03',
    title: 'Raspberry Pi Pico W',
    detail: 'Synchronized 3,200 Hz capture (3 s window, 9,600 samples) + 1.3" OLED readout',
  },
  {
    index: '04',
    title: '62 FFT Features',
    detail: '2,048-sample windows (512 step) extracting physical frequency & time descriptors',
  },
  {
    index: '05',
    title: 'Extra Trees Model',
    detail: 'T = 400 ensemble classifying Healthy, Bearing, Unbalance, or Misalignment',
  },
];

export const MODEL_BENCHMARKS: ModelBenchmark[] = [
  {
    id: 'extra-trees',
    name: 'Extra Trees (62 Features)',
    architecture: 'Tuned ensemble on physical time & FFT descriptors',
    accuracyPercent: 86.67,
    statusLabel: 'Best model',
    isBest: true,
    notes: 'Separates classes reliably on small real-motor datasets with 100% bearing fault F1.',
  },
  {
    id: 'finetuned-cnn',
    name: 'Fine-Tuned CNN',
    architecture: '1D CNN adapted across 8 real motor capture files',
    accuracyPercent: 71.67,
    statusLabel: 'Improved baseline',
    isBest: false,
    notes: 'Strong gain over the original CNN after real-file fine-tuning under LOFO validation.',
  },
  {
    id: 'hybrid-cnn',
    name: 'Hybrid CNN Comparison',
    architecture: 'Combined raw + feature CNN architecture',
    accuracyPercent: 52.5,
    statusLabel: 'Comparison only',
    isBest: false,
    notes: 'Reported honestly for comparison; lower generalization across unseen motor files.',
  },
  {
    id: 'original-cnn',
    name: 'Original CNN',
    architecture: 'Initial saved CNN evaluated without fine-tuning',
    accuracyPercent: 50.0,
    statusLabel: 'Unadapted baseline',
    isBest: false,
    notes: 'Demonstrates domain shift before real-file adaptation and physical feature extraction.',
  },
];

export const FAULT_CLASSES: FaultClassSpec[] = [
  {
    name: 'Healthy Operation',
    signature: 'Balanced current envelope and nominal triaxial RMS vibration across all harmonics.',
    highlight: 'Baseline reference',
  },
  {
    name: 'Bearing Fault',
    signature: 'Distinct low-RMS vibration profile and characteristic high-frequency impact bands.',
    highlight: '100% F1 score',
  },
  {
    name: 'Rotor Unbalance',
    signature: 'Dominant radial 1× shaft-speed vibration amplitude varying across load files.',
    highlight: 'Radial signature',
  },
  {
    name: 'Shaft Misalignment',
    signature: 'Elevated 2× harmonic energy with paired axial and radial phase distortion.',
    highlight: 'Axial / radial shift',
  },
];

export const BOM_ITEMS: BomLineItem[] = [
  {
    component: 'Raspberry Pi Pico W',
    specification: 'RP2040 dual-core microcontroller with 2.4 GHz Wi-Fi',
    costEgp: 950,
  },
  {
    component: 'ADXL345 Sensor',
    specification: '3-axis digital accelerometer for motor vibration capture',
    costEgp: 369,
  },
  {
    component: 'SCT-013 Clamp',
    specification: 'Non-invasive split-core AC current transformer (3.5 mm AUX)',
    costEgp: 350,
  },
  {
    component: '1.3" OLED Display',
    specification: 'On-box local health & diagnostic readout panel',
    costEgp: 220,
  },
  {
    component: '18650 Holder & HW-373',
    specification: '3.7 V rechargeable cell holder with USB-C charging module',
    costEgp: 90,
  },
];

export const PROJECT_PDF_DOCUMENTS: ProjectPdfDocument[] = [
  {
    id: 'portfolio',
    title: 'Team 10334 Capstone Portfolio',
    shortTitle: 'Portfolio',
    category: 'Research & Engineering Report',
    group: 'exhibition',
    pageCount: 64,
    meta: '64 pages · Chapters 1–4',
    description:
      'Complete technical portfolio covering Egypt Grand Challenges, prior solutions, prototype construction, LOFO validation results, FFT/Extra Trees analysis, and recommendations.',
    filePath: './assets/aistudio/Team_10334_Portofolio__fe0c1aeb.pdf',
  },
  {
    id: 'poster',
    title: 'Full-Size Exhibition Poster',
    shortTitle: 'Exhibition Poster',
    category: 'Capstone Exhibition Board',
    group: 'exhibition',
    pageCount: 1,
    meta: '1 page · Full-size layout',
    description:
      'Complete Team 10334 exhibition poster combining Abstract, Introduction, Materials & Methods, Results, Analysis, Conclusion, Recommendation, and Citations.',
    filePath: './assets/aistudio/Full_size_Team_10334__1__c3e8e908.pdf',
    previewImagePath: './assets/aistudio/team_10334_poster_preview.webp',
  },
  {
    id: 'handout',
    title: 'Judge & Visitor Handout',
    shortTitle: 'Handout',
    category: 'Exhibition Handout',
    group: 'exhibition',
    pageCount: 8,
    meta: '8 pages · Equations & calibration',
    description:
      'Concise visual handout featuring confusion matrices, response time chart, power consumption breakdown, ADXL345/SCT-013 calibration plots, and core formulas.',
    filePath: './assets/aistudio/Copy_of_Copy_of_handout_c7cb930f.pdf',
  },
  {
    id: 'logbook-anas',
    title: 'Logbook — Anas Hessen',
    shortTitle: 'Anas Hessen Logbook',
    category: 'Engineering Logbook',
    group: 'logbook',
    pageCount: 19,
    meta: '19 pages · Student 1024077',
    description:
      'Weeks 1–14 engineering notes covering Grand Challenges, Hawamdiya Sugar Refining Plant study, Extra Trees validation, TMCS1100 recommendations, poster, and references.',
    filePath: './assets/aistudio/Team10334_Logbook_Anas_Hessen_1024077_8476f9f8.pdf',
  },
  {
    id: 'logbook-hamdy',
    title: 'Logbook — Mohamed Hamdy',
    shortTitle: 'Mohamed Hamdy Logbook',
    category: 'Engineering Logbook',
    group: 'logbook',
    pageCount: 18,
    meta: '18 pages · Student 1024122',
    description:
      'Weeks 1–14 engineering notes covering problem definition, Paderborn prior solution, materials procurement, wiring assembly, test plan, LO table, and final portfolio curation.',
    filePath: './assets/aistudio/Team10334_Logbook_Mohamed_Hamdy_1024122_381fcd31.pdf',
  },
  {
    id: 'logbook-salem',
    title: 'Logbook — Salem Ahmed',
    shortTitle: 'Salem Ahmed Logbook',
    category: 'Engineering Logbook',
    group: 'logbook',
    pageCount: 28,
    meta: '28 pages · Student 1024090',
    description:
      'Weeks 1–14 engineering notes covering industrial research, ZZU-MCC5 dataset discovery, 1D-CNN & Extra Trees training, FFT analysis, ADXL356 study, and exhibition dashboard.',
    filePath: './assets/aistudio/Team10334_Logbook_Salem_Ahmed_1024090_a9e114da.pdf',
  },
];

export const TEAM_MEMBERS: TeamMemberProfile[] = [
  {
    key: 'salem',
    fullName: 'SALEM AHMED',
    studentId: '1024090',
    focusArea: 'Embedded sensing, dataset discovery & hardware integration',
    logbookId: 'logbook-salem',
  },
  {
    key: 'hamdy',
    fullName: 'MOHAMED HAMDY',
    studentId: '1024122',
    focusArea: 'Mechanical CAD enclosure, 3D fabrication & motor bench setup',
    logbookId: 'logbook-hamdy',
  },
  {
    key: 'anas',
    fullName: 'ANAS HESSEN',
    studentId: '1024077',
    focusArea: 'Machine learning pipeline, FFT extraction & web dashboard',
    logbookId: 'logbook-anas',
  },
];

export interface TargetFaultRole {
  id: 'bearing' | 'unbalance' | 'misalignment';
  tag: string;
  title: string;
  accentHex: string;
  description: string;
}

export interface OperatingModeSpec {
  id: 'live' | 'capture';
  tag: string;
  title: string;
  accentHex: string;
  description: string;
  specs: string[];
}

export interface PowerRow {
  component: string;
  voltage: string;
  currentMa: string;
  powerW: string;
  isTotal?: boolean;
}

export interface AdxlCalibrationPoint {
  position: string;
  beforeG: number;
  afterG: number;
  errorBeforePct: number;
}

export interface SctCalibrationPoint {
  windowLabel: string;
  beforeA: number;
  afterA: number;
}

export interface PicoEndpointSpec {
  method: 'GET' | 'POST';
  path: string;
  purpose: string;
  behavior: string;
}

export interface ConfusionMatrixModel {
  id: 'extra-trees' | 'finetuned-cnn' | 'hybrid-cnn' | 'original-cnn';
  label: string;
  accuracyPercent: number;
  macroF1Percent: number;
  note: string;
  /** Rows = true class [N, B, U, M], Cols = predicted class [N, B, U, M] */
  matrix: [
    [number, number, number, number],
    [number, number, number, number],
    [number, number, number, number],
    [number, number, number, number],
  ];
}

export interface PerClassMetricRow {
  className: string;
  precisionPct: number;
  recallPct: number;
  f1Pct: number;
  highlight?: boolean;
}

export interface TrainingClassCount {
  className: string;
  shortName: string;
  windows: number;
  accentHex: string;
}

export interface FftBandSpec {
  rangeHz: string;
  label: string;
  focus: string;
}

export const TARGET_FAULTS: TargetFaultRole[] = [
  {
    id: 'bearing',
    tag: 'BEARING',
    title: 'Bearing Faults',
    accentHex: '#F05A5A',
    description:
      'Pitting, wear, or a damaged cage creates repeating impact pulses in the vibration signal, while motor current can show small torque ripples at the same repeating rate.',
  },
  {
    id: 'unbalance',
    tag: 'UNBALANCE',
    title: 'Rotor Unbalance',
    accentHex: '#F5A623',
    description:
      'Extra mass on the rotor produces a strong once-per-revolution (1×) radial vibration whose amplitude rises with speed across the acceleration channels.',
  },
  {
    id: 'misalignment',
    tag: 'ALIGNMENT',
    title: 'Shaft Misalignment',
    accentHex: '#5EA8FF',
    description:
      'Offset or angled shafts create a characteristic 2× rotational frequency alongside elevated axial vibration, which is why the ADXL345 captures all three axes.',
  },
];

export const OPERATING_MODES: OperatingModeSpec[] = [
  {
    id: 'live',
    tag: 'LIVE · 1 HZ',
    title: 'Live Monitoring Mode',
    accentHex: '#4CC38A',
    description:
      'Updates once per second with RMS motor current, total vibration magnitude |a|, and individual X/Y/Z axes shown on the OLED and scrolling web graphs.',
    specs: [
      '1 Hz live telemetry & motor-off alarm (< 1.0 A threshold)',
      'Auto-evaluates the first 2 s (6,400 samples) of live data',
      'Retains rolling history for real-time trend inspection',
    ],
  },
  {
    id: 'capture',
    tag: 'CAPTURE · 3,200 HZ',
    title: 'Synchronized Capture Mode',
    accentHex: '#F5A623',
    description:
      'Records exactly 3 seconds (9,600 samples) or 5 seconds (when free RAM allows) with Wi-Fi paused during acquisition, then saves a 5-column CSV directly on the Pico.',
    specs: [
      'Schema: t_s, current_a, ax_g, ay_g, az_g',
      'Zero Wi-Fi jitter during high-speed SPI + ADC sampling',
      'Displays post-capture summary and two waveforms on OLED',
    ],
  },
];

export const POWER_CONSUMPTION: PowerRow[] = [
  { component: 'ADXL345 Accelerometer', voltage: '3.3 V', currentMa: '0.14 mA', powerW: '0.00046 W' },
  { component: 'SCT-013 Current Clamp', voltage: 'Passive', currentMa: '0 mA', powerW: '0 W' },
  { component: '1.3" OLED Display', voltage: '3.3 V', currentMa: '20–29 mA', powerW: '0.066–0.096 W' },
  { component: 'Raspberry Pi Pico W', voltage: '3.3 V', currentMa: '30–50 mA', powerW: '0.099–0.165 W' },
  {
    component: 'Total System Draw',
    voltage: '3.3 V',
    currentMa: '50.14–79.14 mA',
    powerW: '0.165–0.26 W',
    isTotal: true,
  },
];

export const RESPONSE_TIMES_S: number[] = [5.69, 3.75, 3.57, 4.35, 4.43, 2.51, 1.69, 3.02];

export const ADXL345_CALIBRATION: AdxlCalibrationPoint[] = [
  { position: '1 flat, chip up', beforeG: 0.9256, afterG: 1.0, errorBeforePct: -7.4 },
  { position: '2 flat, chip down', beforeG: 1.0418, afterG: 1.0, errorBeforePct: 4.2 },
  { position: '3 upright, +X up', beforeG: 1.0663, afterG: 1.0, errorBeforePct: 6.6 },
  { position: '4 upright, −Y up', beforeG: 1.0504, afterG: 1.0, errorBeforePct: 5.0 },
  { position: '5 upright, −X up', beforeG: 0.9719, afterG: 1.0, errorBeforePct: -2.8 },
  { position: '6 upright, +Y up', beforeG: 1.0322, afterG: 1.0, errorBeforePct: 3.2 },
];

export const SCT013_ZERO_CALIBRATION: SctCalibrationPoint[] = [
  { windowLabel: 'W1', beforeA: 0.094, afterA: 0.0 },
  { windowLabel: 'W2', beforeA: 0.084, afterA: 0.0 },
  { windowLabel: 'W3', beforeA: 0.085, afterA: 0.0 },
  { windowLabel: 'W4', beforeA: 0.089, afterA: 0.0 },
  { windowLabel: 'W5', beforeA: 0.087, afterA: 0.0 },
  { windowLabel: 'W6', beforeA: 0.09, afterA: 0.0 },
  { windowLabel: 'W7', beforeA: 0.08, afterA: 0.0 },
  { windowLabel: 'W8', beforeA: 0.084, afterA: 0.0 },
  { windowLabel: 'W9', beforeA: 0.101, afterA: 0.0 },
  { windowLabel: 'W10', beforeA: 0.096, afterA: 0.0 },
  { windowLabel: 'W11', beforeA: 0.079, afterA: 0.0 },
  { windowLabel: 'W12', beforeA: 0.079, afterA: 0.0 },
];

export const PICO_ENDPOINTS: PicoEndpointSpec[] = [
  {
    method: 'GET',
    path: '/status',
    purpose: 'Device health & readiness',
    behavior: 'Reports firmware state, Wi-Fi RSSI, free RAM/flash, ADXL345 SPI check (GP0–GP3, CS GP1), max capture seconds (3 s / 5 s), and motor-off alarm state.',
  },
  {
    method: 'GET',
    path: '/data',
    purpose: '1 Hz live telemetry',
    behavior: 'Returns RMS current (A), total vibration magnitude |a| (g), triaxial ax/ay/az (g), and motor_on flag against the 1.0 A running threshold.',
  },
  {
    method: 'GET',
    path: '/live_raw?sec=2',
    purpose: 'Rolling 2 s raw buffer',
    behavior: 'Streams up to 6,400 synchronized samples at 3,200 Hz for fast three-model majority-vote inference on the first 2 seconds after starting live mode.',
  },
  {
    method: 'POST',
    path: '/start · /stop',
    purpose: 'Live sampling control',
    behavior: 'Starts or halts the continuous 1 Hz acquisition loop on the Raspberry Pi Pico W while retaining the last reading on the 1.3" OLED.',
  },
  {
    method: 'POST',
    path: '/capture?sec=3|5',
    purpose: 'High-speed CSV recording',
    behavior: 'Pauses Wi-Fi for jitter-free 3,200 Hz recording (9,600 samples for 3 s), persists the newest two CSV files on flash, and returns peak current & vibration.',
  },
  {
    method: 'POST',
    path: '/reset',
    purpose: 'Heap cleanup (gc.collect)',
    behavior: 'Clears stored flash captures and frees MicroPython heap memory before attempting a longer 5-second synchronized run.',
  },
];

export const CONFUSION_CLASS_LABELS = ['N', 'B', 'U', 'M'] as const;
export const CONFUSION_CLASS_FULL = [
  'Normal',
  'Bearing Fault',
  'Rotor Unbalance',
  'Misalignment',
] as const;

export const CONFUSION_MATRICES: ConfusionMatrixModel[] = [
  {
    id: 'extra-trees',
    label: 'Extra Trees (62 Features)',
    accuracyPercent: 86.67,
    macroF1Percent: 85.35,
    note: 'Best performer: 104 / 120 correct windows. Perfect 30/30 recall & precision on Bearing Faults and 30/30 recall on Misalignment.',
    matrix: [
      [29, 0, 1, 0],
      [0, 30, 0, 0],
      [6, 0, 15, 9],
      [0, 0, 0, 30],
    ],
  },
  {
    id: 'finetuned-cnn',
    label: 'Fine-Tuned CNN',
    accuracyPercent: 71.67,
    macroF1Percent: 67.4,
    note: '86 / 120 correct windows (+21.67 pts over the unadapted CNN). Adapts well to Normal, Bearing, and Misalignment but struggles on Unbalance.',
    matrix: [
      [25, 0, 4, 1],
      [0, 30, 0, 0],
      [4, 3, 4, 19],
      [0, 0, 3, 27],
    ],
  },
  {
    id: 'hybrid-cnn',
    label: 'Hybrid CNN Comparison',
    accuracyPercent: 52.5,
    macroF1Percent: 51.6,
    note: '63 / 120 correct windows. Kept transparently as a failed experiment combining CNN embeddings with engineered features.',
    matrix: [
      [26, 0, 4, 0],
      [0, 30, 0, 0],
      [1, 0, 3, 26],
      [6, 0, 20, 4],
    ],
  },
  {
    id: 'original-cnn',
    label: 'Original CNN',
    accuracyPercent: 50.0,
    macroF1Percent: 37.5,
    note: '60 / 120 correct windows. Evaluates domain shift directly when the saved lab CNN is tested without adapting to real motor files.',
    matrix: [
      [0, 0, 0, 30],
      [0, 30, 0, 0],
      [0, 0, 0, 30],
      [0, 0, 0, 30],
    ],
  },
];

export const PER_CLASS_METRICS: PerClassMetricRow[] = [
  { className: 'Normal (Healthy)', precisionPct: 82.9, recallPct: 96.7, f1Pct: 89.2 },
  { className: 'Bearing Faults', precisionPct: 100.0, recallPct: 100.0, f1Pct: 100.0, highlight: true },
  { className: 'Rotor Unbalance', precisionPct: 93.8, recallPct: 50.0, f1Pct: 65.2 },
  { className: 'Rotor Misalignment', precisionPct: 76.9, recallPct: 100.0, f1Pct: 87.0 },
];

export const TRAINING_DISTRIBUTION: TrainingClassCount[] = [
  { className: 'Normal (Healthy)', shortName: 'Normal', windows: 4721, accentHex: '#5EA8FF' },
  { className: 'Bearing Fault', shortName: 'Bearing', windows: 4721, accentHex: '#4CC38A' },
  { className: 'Rotor Unbalance', shortName: 'Unbalance', windows: 4720, accentHex: '#F5A623' },
  { className: 'Rotor Misalignment', shortName: 'Misalign.', windows: 4721, accentHex: '#F05A5A' },
];

export const FFT_BANDS: FftBandSpec[] = [
  { rangeHz: '0–50 Hz', label: 'Low Frequency', focus: 'Line frequency, rotor speed & unbalance' },
  { rangeHz: '50–150 Hz', label: 'Lower-Middle', focus: '2× shaft harmonics & misalignment' },
  { rangeHz: '150–400 Hz', label: 'Middle', focus: 'Structural looseness & coupling energy' },
  { rangeHz: '400–700 Hz', label: 'Higher', focus: 'Early bearing resonance & friction' },
  { rangeHz: '700–1,600 Hz', label: 'Highest (Nyquist)', focus: 'High-frequency bearing impact bursts' },
];

export const TIME_DOMAIN_MAG_FEATURES_COUNT = 6;
export const PER_CHANNEL_TIME_AND_SPEC_COUNT = 9;
export const CHANNEL_COUNT = 4;

export function computeTotalFeatureCount(): number {
  return (
    TIME_DOMAIN_MAG_FEATURES_COUNT +
    CHANNEL_COUNT * (PER_CHANNEL_TIME_AND_SPEC_COUNT + FFT_BANDS.length)
  );
}

export function computeTotalTrainingWindows(
  dist: TrainingClassCount[] = TRAINING_DISTRIBUTION
): number {
  return dist.reduce((sum, item) => sum + item.windows, 0);
}

export function computeTotalBomEgp(items: BomLineItem[] = BOM_ITEMS): number {
  return items.reduce((sum, item) => sum + item.costEgp, 0);
}
