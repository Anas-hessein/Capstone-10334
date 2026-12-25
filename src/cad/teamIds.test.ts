import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TEAM_MEMBER_IDS,
  getMemberNameFontSize,
  ID_CARD_VIEWBOX_HEIGHT,
  ID_CARD_VIEWBOX_WIDTH,
  validateTeamMemberIdCard,
} from './teamIdsData';
import {
  buildMultiPagePdf,
  ID_CARD_HEIGHT_PT,
  ID_CARD_WIDTH_PT,
} from './pdfWrapper';

test('default team IDs preserve all 3 Team 10334 members and exact ID numbers', () => {
  assert.equal(DEFAULT_TEAM_MEMBER_IDS.length, 3);
  assert.deepEqual(
    DEFAULT_TEAM_MEMBER_IDS.map((m) => [m.fullName, m.studentId]),
    [
      ['SALEM AHMED', '1024090'],
      ['MOHAMED HAMDY', '1024122'],
      ['ANAS HESSEN', '1024077'],
    ]
  );

  for (const member of DEFAULT_TEAM_MEMBER_IDS) {
    assert.deepEqual(validateTeamMemberIdCard(member), []);
  }
});

test('ID card SVG viewBox matches the reference badge aspect ratio (198.75 × 283.5 pt)', () => {
  const pdfRatio = ID_CARD_WIDTH_PT / ID_CARD_HEIGHT_PT;
  const svgRatio = ID_CARD_VIEWBOX_WIDTH / ID_CARD_VIEWBOX_HEIGHT;
  assert.ok(Math.abs(pdfRatio - svgRatio) < 1e-6);
});

test('name font scaling shrinks gracefully for longer names', () => {
  assert.ok(getMemberNameFontSize('ANAS HESSEN') >= getMemberNameFontSize('MOHAMED HAMDY'));
  assert.ok(getMemberNameFontSize('MOHAMED HAMDY') > getMemberNameFontSize('VERY LONG STUDENT NAME HERE'));
});

test('buildMultiPagePdf outputs a valid 3-page PDF with matching MediaBoxes', () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);
  const pdf = buildMultiPagePdf(
    [0, 1, 2].map(() => ({
      jpegBytes: fakeJpeg,
      imgWidth: 1590,
      imgHeight: 2268,
      pageWidthPt: ID_CARD_WIDTH_PT,
      pageHeightPt: ID_CARD_HEIGHT_PT,
    }))
  );
  const text = Buffer.from(pdf).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.includes('/Count 3'));
  assert.ok(text.includes('/Kids [3 0 R 6 0 R 9 0 R]'));
  assert.ok(text.includes(`/MediaBox [0 0 ${ID_CARD_WIDTH_PT} ${ID_CARD_HEIGHT_PT}]`));
  assert.ok(text.endsWith('%%EOF\n'));
});
