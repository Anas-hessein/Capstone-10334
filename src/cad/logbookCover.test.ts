import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_LOGBOOK_COVER_CONTENT,
  LOGBOOK_VIEWBOX_HEIGHT,
  LOGBOOK_VIEWBOX_WIDTH,
  validateLogbookCoverContent,
} from './logbookCoverData';
import {
  A4_PORTRAIT_HEIGHT_PT,
  A4_PORTRAIT_WIDTH_PT,
  buildSinglePageA4PortraitPdf,
} from './pdfWrapper';

test('default logbook cover preserves Anas Hessen identity and Team 10334 M.P.D.S metadata', () => {
  assert.equal(validateLogbookCoverContent(DEFAULT_LOGBOOK_COVER_CONTENT).length, 0);
  assert.match(DEFAULT_LOGBOOK_COVER_CONTENT.teamNumber, /10334/);
  assert.match(DEFAULT_LOGBOOK_COVER_CONTENT.projectAcronym, /M\.P\.D\.S/);
  assert.equal(DEFAULT_LOGBOOK_COVER_CONTENT.studentName, 'Anas Hessen');
  assert.match(DEFAULT_LOGBOOK_COVER_CONTENT.studentNo, /1024077/);
  assert.ok(DEFAULT_LOGBOOK_COVER_CONTENT.leftCardItems.length === 4);
});

test('logbook cover viewBox matches A4 portrait aspect ratio', () => {
  const svgRatio = LOGBOOK_VIEWBOX_WIDTH / LOGBOOK_VIEWBOX_HEIGHT;
  const pdfRatio = A4_PORTRAIT_WIDTH_PT / A4_PORTRAIT_HEIGHT_PT;
  assert.ok(Math.abs(svgRatio - pdfRatio) < 0.002);
});

test('buildSinglePageA4PortraitPdf writes exact 595.5 x 842.25 pt MediaBox', () => {
  const minimalJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pdf = buildSinglePageA4PortraitPdf(minimalJpeg, 2480, 3508);
  const text = Buffer.from(pdf).toString('latin1');
  assert.match(text, /\/MediaBox \[0 0 595\.5 842\.25\]/);
  assert.match(text, /\/Width 2480 \/Height 3508/);
});
