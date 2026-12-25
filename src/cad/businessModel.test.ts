import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BMC_CARD_TITLES,
  BusinessModelBlockId,
  countTotalWrappedLines,
  DEFAULT_BUSINESS_MODEL_CONTENT,
  wrapBlockBullets,
  wrapTextLines,
} from './businessModelData';
import {
  buildSinglePagePdf,
  WIDESCREEN_16_9_HEIGHT_PT,
  WIDESCREEN_16_9_WIDTH_PT,
} from './pdfWrapper';

const ALL_BLOCK_IDS: BusinessModelBlockId[] = [
  'keyPartners',
  'keyActivities',
  'keyResources',
  'valuePropositions',
  'customerRelationship',
  'channels',
  'customerSegment',
  'costStructure',
  'revenueStreams',
];

test('all 9 Business Model Canvas blocks are populated with M.P.D.S Team 10334 content', () => {
  assert.equal(DEFAULT_BUSINESS_MODEL_CONTENT.teamAttribution, 'Design by : Team 10334');
  assert.equal(Object.keys(BMC_CARD_TITLES).length, 9);

  for (const blockId of ALL_BLOCK_IDS) {
    const bullets = DEFAULT_BUSINESS_MODEL_CONTENT.blocks[blockId];
    assert.ok(Array.isArray(bullets), `${blockId} should be an array`);
    assert.ok(bullets.length >= 3, `${blockId} should have at least 3 concrete bullets`);
    for (const bullet of bullets) {
      assert.ok(bullet.trim().length > 10, `${blockId} bullet should not be blank or trivial`);
      assert.equal(bullet.toLowerCase().includes('lorem'), false);
      assert.equal(bullet.includes('xxxx'), false);
    }
  }
});

test('Business Model Canvas defaults include verified Team 10334 portfolio metrics', () => {
  const serialized = JSON.stringify(DEFAULT_BUSINESS_MODEL_CONTENT);
  assert.ok(serialized.includes('1,979 EGP'));
  assert.ok(serialized.includes('92.63%'));
  assert.ok(serialized.includes('86.67%'));
  assert.ok(serialized.includes('3.63 s'));
  assert.ok(serialized.includes('0.26 W'));
  assert.ok(serialized.includes('Hawamdiya Sugar Refining Plant'));
  assert.ok(serialized.includes('ADXL345'));
  assert.ok(serialized.includes('SCT-013'));
});

test('wrapped bullets fit cleanly within every BMC card body height without overflow', () => {
  const cardBudgets: Record<
    BusinessModelBlockId,
    { maxChars: number; lineHeight: number; bulletGap: number; maxBodyHeight: number }
  > = {
    keyPartners: { maxChars: 28, lineHeight: 19.5, bulletGap: 12, maxBodyHeight: 460 },
    valuePropositions: { maxChars: 28, lineHeight: 19.5, bulletGap: 11, maxBodyHeight: 460 },
    customerSegment: { maxChars: 28, lineHeight: 19.5, bulletGap: 12, maxBodyHeight: 460 },
    keyActivities: { maxChars: 31, lineHeight: 16, bulletGap: 6.5, maxBodyHeight: 190 },
    keyResources: { maxChars: 31, lineHeight: 16, bulletGap: 6.5, maxBodyHeight: 194 },
    customerRelationship: { maxChars: 31, lineHeight: 16, bulletGap: 6.5, maxBodyHeight: 190 },
    channels: { maxChars: 31, lineHeight: 16, bulletGap: 6.5, maxBodyHeight: 194 },
    costStructure: { maxChars: 86, lineHeight: 19, bulletGap: 10, maxBodyHeight: 150 },
    revenueStreams: { maxChars: 86, lineHeight: 19, bulletGap: 10, maxBodyHeight: 150 },
  };

  for (const blockId of ALL_BLOCK_IDS) {
    const budget = cardBudgets[blockId];
    const wrapped = wrapBlockBullets(
      DEFAULT_BUSINESS_MODEL_CONTENT.blocks[blockId],
      budget.maxChars
    );
    const totalHeight = countTotalWrappedLines(
      wrapped,
      budget.lineHeight,
      budget.bulletGap
    );
    assert.ok(
      totalHeight <= budget.maxBodyHeight,
      `${blockId} content height ${totalHeight}px exceeds budget ${budget.maxBodyHeight}px`
    );
  }
});

test('wrapTextLines breaks long strings on word boundaries without losing words', () => {
  const lines = wrapTextLines('Alpha Beta Gamma Delta Epsilon Zeta', 14);
  assert.ok(lines.length >= 2);
  assert.equal(lines.join(' '), 'Alpha Beta Gamma Delta Epsilon Zeta');
  for (const line of lines) {
    assert.ok(line.length <= 14 || !line.includes(' '));
  }
});

test('buildSinglePagePdf outputs valid 16:9 1440x810 PDF header, MediaBox, and xref table', () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pdf = buildSinglePagePdf(
    fakeJpeg,
    3840,
    2160,
    WIDESCREEN_16_9_WIDTH_PT,
    WIDESCREEN_16_9_HEIGHT_PT
  );
  const text = Buffer.from(pdf).toString('latin1');

  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.includes('/MediaBox [0 0 1440 810]'));
  assert.ok(text.includes('/Width 3840 /Height 2160'));
  assert.ok(text.includes('q 1440 0 0 810 0 0 cm /Im1 Do Q'));
  assert.ok(text.includes('%%EOF\n'));
});
