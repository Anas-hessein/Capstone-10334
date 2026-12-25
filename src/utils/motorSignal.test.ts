import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOCK_STEP,
  computeChannelStats,
  countPossibleWindows,
  DEFAULT_STEP,
  extract62Features,
  parseMotorCsv,
  resolveWindowCount,
  SAMPLE_RATE_HZ,
  sliceWindows,
  WINDOW_SIZE,
} from './motorSignal';
import { normalizePicoBaseUrl } from './picoClient';

function buildSyntheticRawCsv(rows: number, withLabel = false): string {
  const header = withLabel
    ? 't_s,current_a,ax_g,ay_g,az_g,label'
    : 't_s,current_a,ax_g,ay_g,az_g';
  const out = [header];
  for (let i = 0; i < rows; i++) {
    const t = i / SAMPLE_RATE_HZ;
    const cur = 2.0 * Math.sin(2 * Math.PI * 50 * t);
    const ax = 0.25 * Math.sin(2 * Math.PI * 100 * t);
    const ay = 0.12 * Math.cos(2 * Math.PI * 25 * t);
    const az = 1.0 + 0.05 * Math.sin(2 * Math.PI * 500 * t);
    out.push(
      withLabel
        ? `${t.toFixed(6)},${cur.toFixed(5)},${ax.toFixed(5)},${ay.toFixed(5)},${az.toFixed(5)},Normal`
        : `${t.toFixed(6)},${cur.toFixed(5)},${ax.toFixed(5)},${ay.toFixed(5)},${az.toFixed(5)}`
    );
  }
  return out.join('\n');
}

test('countPossibleWindows matches 9,600 samples → 15 windows with step 512', () => {
  assert.equal(countPossibleWindows(9600, DEFAULT_STEP), 15);
  assert.equal(countPossibleWindows(8192, BLOCK_STEP), 4);
  assert.equal(countPossibleWindows(1000, DEFAULT_STEP), 0);
});

test('resolveWindowCount adapts down cleanly and reports insufficient rows', () => {
  const tooMany = resolveWindowCount(15, 20);
  assert.equal(tooMany.used, 15);
  assert.equal(tooMany.isError, false);
  assert.ok(tooMany.message?.includes('Using 15'));

  const zero = resolveWindowCount(0, 1);
  assert.equal(zero.isError, true);
  assert.equal(zero.used, 0);
});

test('parseMotorCsv ignores text label column and slices 62 exact FFT features', () => {
  const csv = buildSyntheticRawCsv(9600, true);
  const parsed = parseMotorCsv(csv, 'fold_01_TEST.csv');
  assert.equal(parsed.format, 'raw');
  assert.equal(parsed.totalRows, 9600);
  assert.equal(parsed.maxPossibleWindows, 15);
  assert.equal(parsed.ignoredLabelColumn, 'label');

  const sliced = sliceWindows(parsed, DEFAULT_STEP, 2);
  assert.equal(sliced.windows.length, 2);
  assert.equal(sliced.windows[0].current.length, WINDOW_SIZE);

  const feats = extract62Features(sliced.windows[0], SAMPLE_RATE_HZ);
  assert.equal(feats.vector.length, 62);
  assert.ok(feats.vector.every((v) => Number.isFinite(v)));

  // Current sine at 50 Hz should put dominant frequency near 50 Hz (Δf = 1.5625 Hz)
  const domCurrent = feats.channels[0].dominantFreqHz;
  assert.ok(Math.abs(domCurrent - 50) <= 3.2, `Expected ~50 Hz, got ${domCurrent}`);

  // Accelerometer X sine at 100 Hz should dominate the 50–150 Hz band (band1)
  const axBands = feats.channels[1].bandEnergies;
  assert.ok(axBands[1] > 0.9, `Expected band1 energy > 0.9, got ${axBands[1]}`);
  const bandSum = axBands.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(bandSum - 1) < 1e-6);

  const stats = computeChannelStats(sliced.windows[0]);
  assert.equal(stats.length, 4);
  assert.ok(stats[3].mean > 0.9 && stats[3].mean < 1.1);
});

test('parseMotorCsv auto-detects combined_test_windows filename for block step 2048', () => {
  const csv = buildSyntheticRawCsv(8192, false);
  const parsed = parseMotorCsv(csv, 'combined_test_windows.csv');
  assert.equal(parsed.isCombinedTestFile, true);
  assert.equal(parsed.defaultStep, 2048);
  assert.equal(parsed.maxPossibleWindows, 4);
});

test('normalizePicoBaseUrl preserves scheme or adds http://', () => {
  assert.equal(normalizePicoBaseUrl('10.190.9.190'), 'http://10.190.9.190');
  assert.equal(normalizePicoBaseUrl(' http://192.168.4.1/ '), 'http://192.168.4.1');
});
