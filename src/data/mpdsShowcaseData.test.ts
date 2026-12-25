import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADXL345_CALIBRATION,
  BOM_ITEMS,
  computeTotalBomEgp,
  computeTotalFeatureCount,
  computeTotalTrainingWindows,
  CONFUSION_MATRICES,
  FAULT_CLASSES,
  FFT_BANDS,
  KEY_METRICS,
  MODEL_BENCHMARKS,
  OPERATING_MODES,
  PER_CLASS_METRICS,
  PICO_ENDPOINTS,
  POWER_CONSUMPTION,
  PROJECT_PDF_DOCUMENTS,
  RESPONSE_TIMES_S,
  SCT013_ZERO_CALIBRATION,
  SIGNAL_PIPELINE_STEPS,
  TARGET_FAULTS,
  TEAM_MEMBERS,
  TRAINING_DISTRIBUTION,
} from './mpdsShowcaseData';

test('BOM total matches verified 1,979 EGP prototype cost', () => {
  assert.equal(computeTotalBomEgp(BOM_ITEMS), 1979);
});

test('Model benchmarks are sorted highest-to-lowest with Extra Trees best at 86.67%', () => {
  assert.equal(MODEL_BENCHMARKS.length, 4);
  assert.equal(MODEL_BENCHMARKS[0].isBest, true);
  assert.equal(MODEL_BENCHMARKS[0].accuracyPercent, 86.67);
  for (let i = 1; i < MODEL_BENCHMARKS.length; i++) {
    assert.ok(
      MODEL_BENCHMARKS[i - 1].accuracyPercent >= MODEL_BENCHMARKS[i].accuracyPercent,
      'Benchmarks should be ordered descending by accuracy'
    );
  }
});

test('Showcase covers all 4 motor classes, 4 KPI metrics, 5 pipeline steps, 3 team members, and 6 PDFs', () => {
  assert.equal(KEY_METRICS.length, 4);
  assert.equal(FAULT_CLASSES.length, 4);
  assert.equal(SIGNAL_PIPELINE_STEPS.length, 5);
  assert.equal(TEAM_MEMBERS.length, 3);
  assert.equal(PROJECT_PDF_DOCUMENTS.length, 6);
  for (const member of TEAM_MEMBERS) {
    assert.ok(
      PROJECT_PDF_DOCUMENTS.some((doc) => doc.id === member.logbookId),
      `Missing logbook PDF for ${member.fullName}`
    );
  }
});

test('All PDF paths use relative ./assets/aistudio/ prefix for GitHub Pages', () => {
  for (const doc of PROJECT_PDF_DOCUMENTS) {
    assert.ok(
      doc.filePath.startsWith('./assets/aistudio/') && doc.filePath.endsWith('.pdf'),
      `Invalid GitHub Pages PDF path: ${doc.filePath}`
    );
  }
});

test('Showcase copy contains zero Spaces, Streamlit, or empty placeholder references', () => {
  const combined = JSON.stringify({
    KEY_METRICS,
    SIGNAL_PIPELINE_STEPS,
    MODEL_BENCHMARKS,
    FAULT_CLASSES,
    BOM_ITEMS,
    PROJECT_PDF_DOCUMENTS,
    TEAM_MEMBERS,
    TARGET_FAULTS,
    OPERATING_MODES,
    POWER_CONSUMPTION,
    PICO_ENDPOINTS,
    CONFUSION_MATRICES,
    PER_CLASS_METRICS,
    TRAINING_DISTRIBUTION,
    FFT_BANDS,
  }).toLowerCase();

  for (const banned of [
    'streamlit',
    'run_site.bat',
    'huggingface',
    'spaces',
    'ready for your pictures',
    'placeholder',
  ]) {
    assert.equal(combined.includes(banned), false, `Unexpected token in showcase copy: ${banned}`);
  }
});

test('Confusion matrices each sum to 120 windows (30/class) and match reported accuracies', () => {
  assert.equal(CONFUSION_MATRICES.length, 4);
  for (const cm of CONFUSION_MATRICES) {
    let diag = 0;
    let total = 0;
    for (let r = 0; r < 4; r++) {
      const rowSum = cm.matrix[r].reduce((a, b) => a + b, 0);
      assert.equal(rowSum, 30, `${cm.id} row ${r} must sum to 30`);
      diag += cm.matrix[r][r];
      total += rowSum;
    }
    assert.equal(total, 120);
    const computedAcc = Number(((diag / total) * 100).toFixed(2));
    assert.equal(computedAcc, cm.accuracyPercent, `${cm.id} diagonal accuracy mismatch`);
    const benchmark = MODEL_BENCHMARKS.find((b) => b.id === cm.id);
    assert.ok(benchmark, `Missing benchmark match for ${cm.id}`);
    assert.equal(benchmark.accuracyPercent, cm.accuracyPercent);
  }
});

test('Training distribution, feature count, response times, and calibration series match verified files', () => {
  assert.equal(computeTotalTrainingWindows(TRAINING_DISTRIBUTION), 18883);
  assert.equal(computeTotalFeatureCount(), 62);
  assert.equal(RESPONSE_TIMES_S.length, 8);
  const mean = RESPONSE_TIMES_S.reduce((a, b) => a + b, 0) / RESPONSE_TIMES_S.length;
  assert.ok(Math.abs(mean - 3.62625) < 0.01);
  assert.equal(Math.min(...RESPONSE_TIMES_S), 1.69);
  assert.equal(Math.max(...RESPONSE_TIMES_S), 5.69);
  assert.equal(ADXL345_CALIBRATION.length, 6);
  assert.equal(SCT013_ZERO_CALIBRATION.length, 12);
  assert.equal(PER_CLASS_METRICS.length, 4);
});
