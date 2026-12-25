import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BROCHURE_CONTENT,
  findRemainingTemplatePlaceholders,
} from './brochureData';
import {
  A4_LANDSCAPE_HEIGHT_PT,
  A4_LANDSCAPE_WIDTH_PT,
  buildSinglePageA4LandscapePdf,
} from './pdfWrapper';

test('default brochure content replaces all Canva template placeholders and includes Team 10334 specs', () => {
  const remaining = findRemainingTemplatePlaceholders(DEFAULT_BROCHURE_CONTENT);
  assert.deepEqual(remaining, []);
  assert.equal(DEFAULT_BROCHURE_CONTENT.teamNumber, 'Team 10334');
  assert.match(DEFAULT_BROCHURE_CONTENT.footerLine1, /92\.63%/);
  assert.match(DEFAULT_BROCHURE_CONTENT.footerLine1, /86\.67%/);
  assert.match(DEFAULT_BROCHURE_CONTENT.contactRow4Value, /Hawamdiya/i);
});

test('buildSinglePageA4LandscapePdf outputs valid PDF 1.4 with exact A4 landscape MediaBox and xref table', () => {
  const dummyJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);
  const pdf = buildSinglePageA4LandscapePdf(dummyJpeg, 3508, 2480);
  const text = Buffer.from(pdf).toString('latin1');

  assert.ok(text.startsWith('%PDF-1.4\n'), 'Should start with %PDF-1.4');
  assert.ok(
    text.includes(`/MediaBox [0 0 ${A4_LANDSCAPE_WIDTH_PT} ${A4_LANDSCAPE_HEIGHT_PT}]`),
    'Should include exact A4 landscape MediaBox'
  );
  assert.ok(text.includes('/Width 3508 /Height 2480'), 'Should embed image width and height');
  assert.ok(text.includes('/Filter /DCTDecode'), 'Should declare DCTDecode JPEG stream');
  assert.ok(text.endsWith('%%EOF\n'), 'Should terminate cleanly with %%EOF');

  // Verify every xref byte offset actually points to "<id> 0 obj"
  const xrefMatch = text.match(/startxref\n(\d+)\n%%EOF/);
  assert.ok(xrefMatch, 'Should contain startxref offset');
  const startXref = Number(xrefMatch[1]);
  assert.equal(text.slice(startXref, startXref + 4), 'xref');

  const objMatches = [...text.slice(startXref).matchAll(/(\d{10}) 00000 n /g)];
  assert.equal(objMatches.length, 5, 'Should index 5 objects');
  objMatches.forEach((m, idx) => {
    const off = Number(m[1]);
    assert.ok(
      text.slice(off, off + 12).startsWith(`${idx + 1} 0 obj`),
      `Object ${idx + 1} offset ${off} should point to "${idx + 1} 0 obj"`
    );
  });
});
