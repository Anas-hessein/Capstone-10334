import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildCanvaEditablePptx,
  PPTX_SLIDE_HEIGHT_EMU,
  PPTX_SLIDE_WIDTH_EMU,
} from './pptxIdExporter';
import { DEFAULT_TEAM_MEMBER_IDS } from './teamIdsData';

// Minimal valid 1x1 transparent PNG
const DUMMY_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
  0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
  0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

test('buildCanvaEditablePptx emits complete OpenXML 3-slide archive with Canva-safe preset shapes', async () => {
  const pptx = await buildCanvaEditablePptx(
    DEFAULT_TEAM_MEMBER_IDS.map((card) => ({
      card,
      portraitPng: DUMMY_PNG,
    })),
    {
      stemLogoPng: DUMMY_PNG,
      cadGridPng: DUMMY_PNG,
      sashMotorsPng: DUMMY_PNG,
      headerSignalPng: DUMMY_PNG,
      footerSignalPng: DUMMY_PNG,
    }
  );

  const tmpPath = path.join(os.tmpdir(), `team-10334-ids-${Date.now()}.pptx`);
  fs.writeFileSync(tmpPath, pptx);
  try {
    const testOut = execFileSync('unzip', ['-t', tmpPath], { encoding: 'utf8' });
    assert.match(testOut, /No errors detected/);

    const listOut = execFileSync('unzip', ['-l', tmpPath], { encoding: 'utf8' });
    for (const expectedPart of [
      '[Content_Types].xml',
      '_rels/.rels',
      'docProps/app.xml',
      'docProps/core.xml',
      'ppt/presentation.xml',
      'ppt/presProps.xml',
      'ppt/tableStyles.xml',
      'ppt/viewProps.xml',
      'ppt/slideMasters/slideMaster1.xml',
      'ppt/slides/slide1.xml',
      'ppt/slides/slide2.xml',
      'ppt/slides/slide3.xml',
    ]) {
      assert.ok(listOut.includes(expectedPart), `Missing PPTX entry: ${expectedPart}`);
    }

    const presXml = execFileSync('unzip', ['-p', tmpPath, 'ppt/presentation.xml'], {
      encoding: 'utf8',
    });
    assert.ok(
      presXml.includes(
        `<p:sldSz cx="${PPTX_SLIDE_WIDTH_EMU}" cy="${PPTX_SLIDE_HEIGHT_EMU}"`
      ),
      'Slide size should match 2x badge EMU dimensions'
    );

    DEFAULT_TEAM_MEMBER_IDS.forEach((member, idx) => {
      const slideNum = idx + 1;
      const slideXml = execFileSync(
        'unzip',
        ['-p', tmpPath, `ppt/slides/slide${slideNum}.xml`],
        { encoding: 'utf8' }
      );
      const slideRels = execFileSync(
        'unzip',
        ['-p', tmpPath, `ppt/slides/_rels/slide${slideNum}.xml.rels`],
        { encoding: 'utf8' }
      );

      // Must NOT contain custom geometry paths that Canva flattens or rejects
      assert.equal(slideXml.includes('custGeom'), false);
      // Every shape and pic cNvPr (id > 1) must have a non-empty name for Canva
      const emptyShapeNames = [
        ...slideXml.matchAll(/<p:nv(?:Sp|Pic)Pr><p:cNvPr id="\d+" name=""/g),
      ];
      assert.equal(emptyShapeNames.length, 0);

      assert.ok(slideXml.includes('typeface="Anton"'));
      assert.ok(slideXml.includes('typeface="IBM Plex Mono"'));
      assert.ok(slideXml.includes(`<a:t>${member.fullName}</a:t>`));
      assert.ok(slideXml.includes(`<a:t>ID · ${member.studentId}</a:t>`));

      const embeds = [...slideXml.matchAll(/r:embed="(rId\d+)"/g)].map((m) => m[1]);
      assert.ok(embeds.length >= 2);
      for (const rId of embeds) {
        assert.ok(
          slideRels.includes(`Id="${rId}"`),
          `Missing rel ${rId} in slide${slideNum}.xml.rels`
        );
      }
    });
  } finally {
    fs.unlinkSync(tmpPath);
  }
});

test('buildCanvaEditablePptx omits sash motor watermark when showMotorAccents is false', async () => {
  const custom = { ...DEFAULT_TEAM_MEMBER_IDS[0], showMotorAccents: false };
  const pptx = await buildCanvaEditablePptx(
    [{ card: custom, portraitPng: DUMMY_PNG }],
    {
      stemLogoPng: DUMMY_PNG,
      sashMotorsPng: DUMMY_PNG,
    }
  );
  const tmpPath = path.join(os.tmpdir(), `team-10334-nomotor-${Date.now()}.pptx`);
  fs.writeFileSync(tmpPath, pptx);
  try {
    const slideXml = execFileSync(
      'unzip',
      ['-p', tmpPath, 'ppt/slides/slide1.xml'],
      { encoding: 'utf8' }
    );
    assert.equal(slideXml.includes('MotorWatermarks'), false);
  } finally {
    fs.unlinkSync(tmpPath);
  }
});
