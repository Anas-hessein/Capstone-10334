import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMotorGraphicsPackSvg,
  buildOutlinedMotorSvg,
  buildRotorWheelSvg,
  buildSolidMotorSvg,
  getMotorSvgAssets,
} from './motorSvgAssets';

test('motor SVG assets return 4 complete transparent-background SVG documents', () => {
  const assets = getMotorSvgAssets();
  assert.equal(assets.length, 4);

  for (const asset of assets) {
    assert.ok(asset.filename.endsWith('.svg'), `${asset.id} must have .svg filename`);
    assert.ok(
      asset.svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'),
      `${asset.id} must include SVG namespace`
    );
    assert.ok(asset.svg.trim().endsWith('</svg>'), `${asset.id} must close </svg>`);
    assert.ok(asset.svg.includes('fill="none"'), `${asset.id} must default root fill to transparent`);
    assert.equal(asset.svg.includes('#FBC125'), false, `${asset.id} must not hardcode yellow background`);
  }
});

test('outlined motor SVG contains cooling fins, junction box, shaft, and vibration arcs', () => {
  const svg = buildOutlinedMotorSvg('#0F0F0F');
  assert.ok(svg.includes('Cooling Fins'));
  assert.ok(svg.includes('Diagnostic Vibration Signal Waves'));
  assert.ok(svg.includes('stroke="#0F0F0F"'));
  const linesCount = (svg.match(/<line /g) || []).length;
  assert.ok(linesCount >= 7, 'outlined motor should draw cooling fins, keyway, and vents');
});

test('rotor wheel uses evenodd transparent center cutout and solid motor contains stator & feet', () => {
  const rotor = buildRotorWheelSvg('#0F0F0F');
  assert.ok(rotor.includes('fill-rule="evenodd"'));
  assert.ok(rotor.includes('fill="#0F0F0F"'));

  const solid = buildSolidMotorSvg('#0F0F0F');
  assert.ok(solid.includes('Main Stator Body'));
  assert.ok(solid.includes('Mounting Feet'));

  const pack = buildMotorGraphicsPackSvg('#0F0F0F');
  assert.ok(pack.includes('viewBox="0 0 560 190"'));
});
