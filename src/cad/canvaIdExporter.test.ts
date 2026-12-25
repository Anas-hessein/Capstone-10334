import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCanvaReadyIdSvg,
  buildEditableCanvaIdsPdf,
  encodeWinAnsiBytes,
  measureType1TextWidthPt,
  PdfImageWithAlpha,
} from './canvaIdExporter';
import { DEFAULT_TEAM_MEMBER_IDS } from './teamIdsData';
import { ID_CARD_HEIGHT_PT, ID_CARD_WIDTH_PT } from './pdfWrapper';

function makeStubImage(size = 64): PdfImageWithAlpha {
  return {
    rgbJpegBytes: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0xff, 0xd9]),
    alphaMaskBytes: new Uint8Array(size * size).fill(255),
    alphaCompressed: false,
    width: size,
    height: size,
  };
}

test('encodeWinAnsiBytes maps middle dot cleanly to 0xB7 for editable PDF text', () => {
  const bytes = encodeWinAnsiBytes('ID · 1024090');
  assert.equal(bytes[3], 0xb7);
  assert.ok(measureType1TextWidthPt('SALEM AHMED', 'helvetica-bold', 20) > 50);
  assert.equal(
    measureType1TextWidthPt('1024090', 'courier-bold', 10),
    7 * 0.6 * 10
  );
});

test('buildEditableCanvaIdsPdf emits a 3-page vector+text PDF with Type1 fonts and /SMask images', () => {
  const pdf = buildEditableCanvaIdsPdf(
    DEFAULT_TEAM_MEMBER_IDS.map((card) => ({
      card,
      portrait: makeStubImage(64),
    })),
    makeStubImage(48)
  );
  const latin = Buffer.from(pdf).toString('latin1');
  assert.ok(latin.startsWith('%PDF-1.4\n'));
  assert.ok(latin.includes('/Count 3'));
  assert.ok(latin.includes('/BaseFont /Helvetica-Bold'));
  assert.ok(latin.includes('/BaseFont /Courier-Bold'));
  assert.ok(latin.includes('/WinAnsiEncoding'));
  assert.ok(latin.includes(`/MediaBox [0 0 ${ID_CARD_WIDTH_PT} ${ID_CARD_HEIGHT_PT}]`));
  assert.ok(latin.includes('(SALEM AHMED) Tj'));
  assert.ok(latin.includes('(MOHAMED HAMDY) Tj'));
  assert.ok(latin.includes('(ANAS HESSEN) Tj'));
  assert.ok(latin.includes('(ID \xb7 1024090) Tj'));
  assert.ok(latin.includes('/SMask 5 0 R'));
  assert.ok(latin.endsWith('%%EOF\n'));
});

test('buildCanvaReadyIdSvg strips <pattern> and @font-face while preserving editable <text> layers', () => {
  const svg = buildCanvaReadyIdSvg({
    card: DEFAULT_TEAM_MEMBER_IDS[0],
    portraitDataUri: 'data:image/png;base64,AAAA',
    stemLogoDataUri: 'data:image/png;base64,BBBB',
  });
  assert.ok(!svg.includes('<pattern'));
  assert.ok(!svg.includes('@font-face'));
  assert.ok(!svg.includes('<clipPath'));
  assert.ok(svg.includes('<text'));
  assert.ok(svg.includes('SALEM AHMED'));
  assert.ok(svg.includes('ID · 1024090'));
  assert.ok(svg.includes('id="motor-accents"'));
});
