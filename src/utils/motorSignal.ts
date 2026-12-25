/**
 * Pure TypeScript motor signal parser, sliding-window slicer, 2048-point FFT,
 * and 62-feature extractor matching Team 10334's M.P.D.S Python pipeline.
 */

export const SAMPLE_RATE_HZ = 3200;
export const WINDOW_SIZE = 2048;
export const DEFAULT_STEP = 512;
export const BLOCK_STEP = 2048;
export const MAX_WINDOWS_CAP = 500;

export const FFT_BAND_EDGES: { id: string; label: string; lowHz: number; highHz: number }[] = [
  { id: 'band0', label: '0–50 Hz', lowHz: 0, highHz: 50 },
  { id: 'band1', label: '50–150 Hz', lowHz: 50, highHz: 150 },
  { id: 'band2', label: '150–400 Hz', lowHz: 150, highHz: 400 },
  { id: 'band3', label: '400–700 Hz', lowHz: 400, highHz: 700 },
  { id: 'band4', label: '700–1,600 Hz', lowHz: 700, highHz: 1600 },
];

export type SignalFormat = 'raw' | 'window-rows';

export interface SignalWindow {
  index: number;
  startSample: number;
  endSample: number;
  current: Float64Array;
  ax: Float64Array;
  ay: Float64Array;
  az: Float64Array;
}

export interface ParsedMotorCsv {
  filename: string;
  format: SignalFormat;
  totalRows: number;
  maxPossibleWindows: number;
  defaultStep: number;
  isCombinedTestFile: boolean;
  ignoredLabelColumn?: string;
  /** Raw contiguous channels (present when format === 'raw'). */
  raw?: {
    timeS: Float64Array;
    current: Float64Array;
    ax: Float64Array;
    ay: Float64Array;
    az: Float64Array;
  };
  /** Pre-reshaped windows (present when format === 'window-rows'). */
  windowRows?: SignalWindow[];
}

export interface ChannelStats {
  channel: 'current_a' | 'ax_g' | 'ay_g' | 'az_g';
  label: string;
  unit: string;
  min: number;
  mean: number;
  max: number;
  rms: number;
}

export interface ChannelFeatureSummary {
  channel: 'current_a' | 'ax_g' | 'ay_g' | 'az_g';
  label: string;
  mean: number;
  std: number;
  rms: number;
  peak: number;
  kurtosis: number;
  skewness: number;
  crestFactor: number;
  dominantFreqHz: number;
  spectralCentroidHz: number;
  bandEnergies: [number, number, number, number, number];
}

export interface WindowFeatures62 {
  magnitude: {
    mean: number;
    std: number;
    rms: number;
    peak: number;
    kurtosis: number;
    crestFactor: number;
  };
  channels: [
    ChannelFeatureSummary,
    ChannelFeatureSummary,
    ChannelFeatureSummary,
    ChannelFeatureSummary,
  ];
  vector: number[];
}

export function countPossibleWindows(totalSamples: number, step: number): number {
  if (totalSamples < WINDOW_SIZE || step <= 0) return 0;
  return Math.floor((totalSamples - WINDOW_SIZE) / step) + 1;
}

export function resolveWindowCount(
  maxPossible: number,
  requested: number | 'all'
): { used: number; message: string | null; isError: boolean } {
  if (maxPossible < 1) {
    return {
      used: 0,
      isError: true,
      message: `ERROR: this file cannot make even ONE window. A window needs ${WINDOW_SIZE} samples/rows.`,
    };
  }
  const cappedMax = Math.min(maxPossible, MAX_WINDOWS_CAP);
  if (requested === 'all') {
    const capNote =
      maxPossible > MAX_WINDOWS_CAP
        ? `Capped at ${MAX_WINDOWS_CAP} windows (file supports ${maxPossible}) to keep the browser responsive.`
        : null;
    return { used: cappedMax, message: capNote, isError: false };
  }
  const cleanReq = Math.max(1, Math.floor(requested));
  if (cleanReq > cappedMax) {
    return {
      used: cappedMax,
      isError: false,
      message: `You asked for ${cleanReq} windows, but this file can only make ${cappedMax}. Using ${cappedMax}.`,
    };
  }
  return { used: cleanReq, message: null, isError: false };
}

function normalizeHeader(name: string): string {
  return name.trim().toLowerCase().replace(/^["']|["']$/g, '').replace(/[\s-]+/g, '_');
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const cand of candidates) {
    const idx = headers.indexOf(cand);
    if (idx !== -1) return idx;
  }
  return -1;
}

function parseNumeric(raw: string | undefined): number {
  if (raw === undefined) return NaN;
  const trimmed = raw.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return NaN;
  return Number(trimmed);
}

/**
 * Parses either a raw 5-column capture CSV (`t_s, current_a, ax_g, ay_g, az_g`)
 * or an exported window-row CSV (`s0000_current ... s2047_az`).
 * Non-numeric label columns (e.g. `Normal`) are safely ignored.
 */
export function parseMotorCsv(csvText: string, filename = 'capture.csv'): ParsedMotorCsv {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.');
  }

  const rawHeaders = lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''));
  const headers = rawHeaders.map(normalizeHeader);
  const isCombinedTestFile = filename.toLowerCase().includes('combined_test_windows');

  // Detect exported window-row format: s0000_current ... s2047_az
  const hasWindowCols =
    headers.includes('s0000_current') ||
    headers.includes('s0000_current_a') ||
    headers.includes('s0000_ax');

  if (hasWindowCols) {
    const cPrefix = headers.includes('s0000_current_a') ? 'current_a' : 'current';
    const axPrefix = headers.includes('s0000_ax_g') ? 'ax_g' : 'ax';
    const ayPrefix = headers.includes('s0000_ay_g') ? 'ay_g' : 'ay';
    const azPrefix = headers.includes('s0000_az_g') ? 'az_g' : 'az';

    const colIdx = (sample: number, suffix: string) =>
      headers.indexOf(`s${String(sample).padStart(4, '0')}_${suffix}`);

    const cIndices = new Int32Array(WINDOW_SIZE);
    const axIndices = new Int32Array(WINDOW_SIZE);
    const ayIndices = new Int32Array(WINDOW_SIZE);
    const azIndices = new Int32Array(WINDOW_SIZE);

    for (let s = 0; s < WINDOW_SIZE; s++) {
      cIndices[s] = colIdx(s, cPrefix);
      axIndices[s] = colIdx(s, axPrefix);
      ayIndices[s] = colIdx(s, ayPrefix);
      azIndices[s] = colIdx(s, azPrefix);
    }

    const rowLimit = Math.min(lines.length - 1, MAX_WINDOWS_CAP);
    const windowRows: SignalWindow[] = [];
    for (let r = 0; r < rowLimit; r++) {
      const cells = lines[r + 1].split(',');
      const current = new Float64Array(WINDOW_SIZE);
      const ax = new Float64Array(WINDOW_SIZE);
      const ay = new Float64Array(WINDOW_SIZE);
      const az = new Float64Array(WINDOW_SIZE);
      for (let s = 0; s < WINDOW_SIZE; s++) {
        current[s] = cIndices[s] >= 0 ? parseNumeric(cells[cIndices[s]]) || 0 : 0;
        ax[s] = axIndices[s] >= 0 ? parseNumeric(cells[axIndices[s]]) || 0 : 0;
        ay[s] = ayIndices[s] >= 0 ? parseNumeric(cells[ayIndices[s]]) || 0 : 0;
        az[s] = azIndices[s] >= 0 ? parseNumeric(cells[azIndices[s]]) || 0 : 0;
      }
      windowRows.push({
        index: r,
        startSample: r * WINDOW_SIZE,
        endSample: (r + 1) * WINDOW_SIZE - 1,
        current,
        ax,
        ay,
        az,
      });
    }

    const labelIdx = findColumnIndex(headers, ['label', 'class', 'fault', 'target']);
    return {
      filename,
      format: 'window-rows',
      totalRows: lines.length - 1,
      maxPossibleWindows: lines.length - 1,
      defaultStep: BLOCK_STEP,
      isCombinedTestFile,
      ignoredLabelColumn: labelIdx >= 0 ? rawHeaders[labelIdx] : undefined,
      windowRows,
    };
  }

  // Raw contiguous sample CSV
  const timeIdx = findColumnIndex(headers, ['t_s', 'time_s', 'time', 't']);
  const cIdx = findColumnIndex(headers, ['current_a', 'current', 'i_a', 'amps']);
  const axIdx = findColumnIndex(headers, ['ax_g', 'ax', 'acc_x', 'x']);
  const ayIdx = findColumnIndex(headers, ['ay_g', 'ay', 'acc_y', 'y']);
  const azIdx = findColumnIndex(headers, ['az_g', 'az', 'acc_z', 'z']);

  if (cIdx === -1 || axIdx === -1 || ayIdx === -1 || azIdx === -1) {
    throw new Error(
      'Missing required columns. Expected current_a, ax_g, ay_g, az_g (or s0000_current…s2047_az window rows).'
    );
  }

  const labelIdx = findColumnIndex(headers, ['label', 'class', 'fault', 'target']);
  const maxRowsToRead = Math.min(lines.length - 1, WINDOW_SIZE + MAX_WINDOWS_CAP * DEFAULT_STEP);

  const timeArr: number[] = [];
  const cArr: number[] = [];
  const axArr: number[] = [];
  const ayArr: number[] = [];
  const azArr: number[] = [];

  for (let i = 1; i <= maxRowsToRead; i++) {
    const cells = lines[i].split(',');
    const c = parseNumeric(cells[cIdx]);
    const ax = parseNumeric(cells[axIdx]);
    const ay = parseNumeric(cells[ayIdx]);
    const az = parseNumeric(cells[azIdx]);
    if (!Number.isFinite(c) || !Number.isFinite(ax) || !Number.isFinite(ay) || !Number.isFinite(az)) {
      continue;
    }
    const tVal = timeIdx >= 0 ? parseNumeric(cells[timeIdx]) : NaN;
    timeArr.push(Number.isFinite(tVal) ? tVal : timeArr.length / SAMPLE_RATE_HZ);
    cArr.push(c);
    axArr.push(ax);
    ayArr.push(ay);
    azArr.push(az);
  }

  const totalRows = cArr.length;
  const defaultStep = isCombinedTestFile ? BLOCK_STEP : DEFAULT_STEP;

  return {
    filename,
    format: 'raw',
    totalRows,
    maxPossibleWindows: countPossibleWindows(totalRows, defaultStep),
    defaultStep,
    isCombinedTestFile,
    ignoredLabelColumn: labelIdx >= 0 ? rawHeaders[labelIdx] : undefined,
    raw: {
      timeS: Float64Array.from(timeArr),
      current: Float64Array.from(cArr),
      ax: Float64Array.from(axArr),
      ay: Float64Array.from(ayArr),
      az: Float64Array.from(azArr),
    },
  };
}

export function sliceWindows(
  parsed: ParsedMotorCsv,
  step: number,
  requested: number | 'all'
): { windows: SignalWindow[]; message: string | null; isError: boolean; maxPossible: number } {
  if (parsed.format === 'window-rows' && parsed.windowRows) {
    const maxPossible = parsed.windowRows.length;
    const res = resolveWindowCount(maxPossible, requested);
    if (res.isError) return { windows: [], message: res.message, isError: true, maxPossible };
    return {
      windows: parsed.windowRows.slice(0, res.used),
      message: res.message,
      isError: false,
      maxPossible,
    };
  }

  if (!parsed.raw) {
    return { windows: [], message: 'No raw signal samples available.', isError: true, maxPossible: 0 };
  }

  const maxPossible = countPossibleWindows(parsed.raw.current.length, step);
  const res = resolveWindowCount(maxPossible, requested);
  if (res.isError) return { windows: [], message: res.message, isError: true, maxPossible };

  const windows: SignalWindow[] = [];
  for (let i = 0; i < res.used; i++) {
    const start = i * step;
    const end = start + WINDOW_SIZE;
    windows.push({
      index: i,
      startSample: start,
      endSample: end - 1,
      current: parsed.raw.current.subarray(start, end),
      ax: parsed.raw.ax.subarray(start, end),
      ay: parsed.raw.ay.subarray(start, end),
      az: parsed.raw.az.subarray(start, end),
    });
  }

  return { windows, message: res.message, isError: false, maxPossible };
}

function meanOf(arr: Float64Array): number {
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i];
  return s / (arr.length || 1);
}

function rmsOf(arr: Float64Array): number {
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i] * arr[i];
  return Math.sqrt(s / (arr.length || 1));
}

export function computeChannelStats(win: SignalWindow): ChannelStats[] {
  const defs: { channel: ChannelStats['channel']; label: string; unit: string; data: Float64Array }[] = [
    { channel: 'current_a', label: 'Current', unit: 'A', data: win.current },
    { channel: 'ax_g', label: 'Vibration X', unit: 'g', data: win.ax },
    { channel: 'ay_g', label: 'Vibration Y', unit: 'g', data: win.ay },
    { channel: 'az_g', label: 'Vibration Z', unit: 'g', data: win.az },
  ];

  return defs.map(({ channel, label, unit, data }) => {
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    let sq = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i];
      if (v < min) min = v;
      if (v > max) max = v;
      sum += v;
      sq += v * v;
    }
    const n = data.length || 1;
    return {
      channel,
      label,
      unit,
      min: Number.isFinite(min) ? min : 0,
      mean: sum / n,
      max: Number.isFinite(max) ? max : 0,
      rms: Math.sqrt(sq / n),
    };
  });
}

/**
 * In-place iterative radix-2 Cooley-Tukey FFT.
 * `re` and `im` must have identical power-of-2 length (e.g. 2048).
 */
export function fftRadix2(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  // Bit-reversal permutation
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }

  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (-2 * Math.PI) / len;
    const wlenRe = Math.cos(ang);
    const wlenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
        const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nextWRe = wRe * wlenRe - wIm * wlenIm;
        wIm = wRe * wlenIm + wIm * wlenRe;
        wRe = nextWRe;
      }
    }
  }
}

function summarizeMoments(arr: Float64Array) {
  const n = arr.length || 1;
  const mean = meanOf(arr);
  const rms = rmsOf(arr);
  let peak = 0;
  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  for (let i = 0; i < n; i++) {
    const absV = Math.abs(arr[i]);
    if (absV > peak) peak = absV;
    const d = arr[i] - mean;
    const d2 = d * d;
    m2 += d2;
    m3 += d2 * d;
    m4 += d2 * d2;
  }
  const variance = m2 / n;
  const std = Math.sqrt(variance);
  const eps = 1e-12;
  const skewness = std > eps ? m3 / n / (std * std * std) : 0;
  const kurtosis = variance > eps ? m4 / n / (variance * variance) - 3 : 0;
  const crestFactor = rms > eps ? peak / rms : 0;
  return { mean, std, rms, peak, skewness, kurtosis, crestFactor };
}

function extractChannelFeatures(
  channel: ChannelFeatureSummary['channel'],
  label: string,
  arr: Float64Array,
  sampleRate: number
): ChannelFeatureSummary {
  const mom = summarizeMoments(arr);
  const n = arr.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    // Remove DC mean before spectral energy analysis
    re[i] = arr[i] - mom.mean;
  }
  fftRadix2(re, im);

  const half = n >> 1;
  const df = sampleRate / n;
  let totalPower = 0;
  let weightedFreq = 0;
  let domPower = -1;
  let dominantFreqHz = 0;
  const bandPower = [0, 0, 0, 0, 0];

  for (let k = 1; k <= half; k++) {
    const freq = k * df;
    const magSq = re[k] * re[k] + im[k] * im[k];
    totalPower += magSq;
    weightedFreq += freq * magSq;
    if (magSq > domPower) {
      domPower = magSq;
      dominantFreqHz = freq;
    }
    for (let b = 0; b < FFT_BAND_EDGES.length; b++) {
      const edge = FFT_BAND_EDGES[b];
      if (freq >= edge.lowHz && (b === FFT_BAND_EDGES.length - 1 ? freq <= edge.highHz : freq < edge.highHz)) {
        bandPower[b] += magSq;
        break;
      }
    }
  }

  const denom = totalPower > 1e-18 ? totalPower : 1;
  const bandEnergies: [number, number, number, number, number] = [
    bandPower[0] / denom,
    bandPower[1] / denom,
    bandPower[2] / denom,
    bandPower[3] / denom,
    bandPower[4] / denom,
  ];
  const spectralCentroidHz = totalPower > 1e-18 ? weightedFreq / totalPower : 0;

  return {
    channel,
    label,
    mean: mom.mean,
    std: mom.std,
    rms: mom.rms,
    peak: mom.peak,
    kurtosis: mom.kurtosis,
    skewness: mom.skewness,
    crestFactor: mom.crestFactor,
    dominantFreqHz,
    spectralCentroidHz,
    bandEnergies,
  };
}

/**
 * Computes the exact 62-feature physical vector per 2,048-sample window:
 *   - 6 vibration magnitude |a| features (mean, std, RMS, peak, kurtosis, crest)
 *   - 4 channels × (9 time & spectral + 5 FFT relative energy bands) = 56 features
 */
export function extract62Features(
  win: SignalWindow,
  sampleRate = SAMPLE_RATE_HZ
): WindowFeatures62 {
  const n = win.current.length;
  const mag = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    mag[i] = Math.sqrt(win.ax[i] * win.ax[i] + win.ay[i] * win.ay[i] + win.az[i] * win.az[i]);
  }
  const magMom = summarizeMoments(mag);

  const cFeat = extractChannelFeatures('current_a', 'Current (A)', win.current, sampleRate);
  const axFeat = extractChannelFeatures('ax_g', 'Accel X (g)', win.ax, sampleRate);
  const ayFeat = extractChannelFeatures('ay_g', 'Accel Y (g)', win.ay, sampleRate);
  const azFeat = extractChannelFeatures('az_g', 'Accel Z (g)', win.az, sampleRate);

  const channels: WindowFeatures62['channels'] = [cFeat, axFeat, ayFeat, azFeat];
  const vector: number[] = [
    magMom.mean,
    magMom.std,
    magMom.rms,
    magMom.peak,
    magMom.kurtosis,
    magMom.crestFactor,
  ];
  for (const ch of channels) {
    vector.push(
      ch.mean,
      ch.std,
      ch.rms,
      ch.peak,
      ch.kurtosis,
      ch.skewness,
      ch.crestFactor,
      ch.dominantFreqHz,
      ch.spectralCentroidHz,
      ...ch.bandEnergies
    );
  }

  return {
    magnitude: {
      mean: magMom.mean,
      std: magMom.std,
      rms: magMom.rms,
      peak: magMom.peak,
      kurtosis: magMom.kurtosis,
      crestFactor: magMom.crestFactor,
    },
    channels,
    vector,
  };
}
