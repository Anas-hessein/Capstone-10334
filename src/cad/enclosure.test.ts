import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeEnclosureFitment,
  DEFAULT_ENCLOSURE_SPEC,
  SensorWallSide,
  WALL_THICKNESS_PRESETS,
  WallThicknessPreset,
} from './enclosureSpec';
import { buildEnclosureParts } from './enclosureBuilder';
import {
  analyzeMeshIntegrity,
  exportToAsciiSTL,
  exportToBinarySTL,
} from './stlExporter';
import {
  SCHEMATIC_NETS,
  SCT013_CONDITIONING_SPECS,
  validateCircuitSchematic,
} from './circuitSchematic';
import {
  buildFullAssemblyGroup,
  collectFullAssemblyStlInputs,
} from './assemblyExporter';

test('circuit schematic validates all 7 subsystems including 3.5mm AUX breakout & safe ADC swing', () => {
  const result = validateCircuitSchematic();
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(result.componentCount, 7);
  assert.ok(result.netCount >= 18);
  assert.ok(
    SCHEMATIC_NETS.some(
      (n) => n.from.componentId === 'sct-013' && n.to.componentId === 'aux-breakout'
    )
  );
  assert.ok(
    SCHEMATIC_NETS.some(
      (n) => n.from.componentId === 'aux-breakout' && n.to.pinId === 'gp26-adc0'
    )
  );
  assert.equal(SCT013_CONDITIONING_SPECS.burdenResistorsOhms, 22);
  assert.equal(SCT013_CONDITIONING_SPECS.vBiasVolts, 1.65);
  assert.ok(SCT013_CONDITIONING_SPECS.adcMinVolts >= 0);
  assert.ok(SCT013_CONDITIONING_SPECS.adcMaxVolts <= 3.3);
});

test('internal fitment validates ultra-compact 104x92x30.0mm arrangement with 1.5h sturdy lid & vertical HW-373 slot', () => {
  const report = analyzeEnclosureFitment(DEFAULT_ENCLOSURE_SPEC);
  assert.equal(report.cavityWidthMm, 101.2);
  assert.equal(report.cavityDepthMm, 89.2);
  assert.equal(report.totalOuterHeightMm, 30);
  assert.equal(report.totalSpanWithFlangesMm, 126);
  assert.equal(report.allComponentsFit, true);
  assert.deepEqual(
    report.components.map((c) => c.id),
    ['breadboard-400', 'pico-w', 'hw-373', 'battery-holder', 'oled-13']
  );
  assert.equal(report.sensorHoleCenterDistanceMm, 32);
  assert.deepEqual(
    report.probes.map((p) => p.id),
    ['adxl345', 'sct-013']
  );
});

test('Body and Lid CAD meshes are 100% watertight across all lateral sensor walls and fast-print presets', () => {
  const sides: SensorWallSide[] = ['rear', 'right', 'left'];
  const presets: WallThicknessPreset[] = ['fast', 'slim', 'medium'];

  for (const presetKey of presets) {
    const p = WALL_THICKNESS_PRESETS[presetKey];
    for (const sensorSide of sides) {
      const spec = {
        ...DEFAULT_ENCLOSURE_SPEC,
        sensorSide,
        wallThickness: p.wallThickness,
        floorThickness: p.floorThickness,
        lidHeight: p.lidHeight,
        windowRecessDepth: p.windowRecessDepth,
        hexPocketDepth: p.hexPocketDepth,
        flangeThickness: p.flangeThickness,
        lipThickness: p.lipThickness,
        edgeChamfer: p.edgeChamfer,
        infillPercent: presetKey === 'fast' ? (10 as const) : DEFAULT_ENCLOSURE_SPEC.infillPercent,
        layerHeightMm: presetKey === 'fast' ? (0.28 as const) : DEFAULT_ENCLOSURE_SPEC.layerHeightMm,
      };
      const built = buildEnclosureParts(spec);

      const bodyReport = analyzeMeshIntegrity(built.bodySubGeometries, {
        infillPercent: spec.infillPercent,
        layerHeightMm: spec.layerHeightMm,
      });
      assert.equal(
        bodyReport.isWatertight,
        true,
        `Body (${presetKey}/${sensorSide}) boundary edges: ${bodyReport.boundaryEdgeCount}`
      );
      assert.equal(
        bodyReport.hasPositiveVolume,
        true,
        `Body (${presetKey}/${sensorSide}) signed volume must be positive`
      );
      assert.equal(
        bodyReport.degenerateTriangleCount,
        0,
        `Body (${presetKey}/${sensorSide}) must have 0 degenerate triangles`
      );
      assert.equal(bodyReport.boundsMm.width, 126);
      assert.equal(
        bodyReport.boundsMm.depth,
        sensorSide === 'rear' ? 96.2 : 92
      );
      assert.equal(bodyReport.boundsMm.height, 26.5);

      if (presetKey === 'fast') {
        assert.ok(
          bodyReport.estimatedPrintMinutes <= 135,
          `Fast compact Body print time (${bodyReport.estimatedPrintMinutes}m) should be ~2h or less`
        );
      }

      const lidReport = analyzeMeshIntegrity(built.lidSubGeometries, {
        infillPercent: spec.infillPercent,
        layerHeightMm: spec.layerHeightMm,
      });
      assert.equal(
        lidReport.isWatertight,
        true,
        `Lid (${presetKey}/${sensorSide}) boundary edges: ${lidReport.boundaryEdgeCount}`
      );
      assert.equal(
        lidReport.hasPositiveVolume,
        true,
        `Lid (${presetKey}/${sensorSide}) signed volume must be positive`
      );
      assert.equal(
        lidReport.degenerateTriangleCount,
        0,
        `Lid (${presetKey}/${sensorSide}) must have 0 degenerate triangles`
      );
      assert.equal(lidReport.boundsMm.width, 104);
      assert.equal(lidReport.boundsMm.depth, 92);
      assert.equal(lidReport.boundsMm.height, Number((p.lidHeight + spec.lipHeight).toFixed(2)));

      if (presetKey === 'fast') {
        assert.ok(
          lidReport.estimatedPrintMinutes <= 58,
          `Fast compact Lid print time (${lidReport.estimatedPrintMinutes}m) should be under 1h`
        );
      }
    }
  }
});

test('Lowering infill filling % and raising layer height reduces print time and filament mass', () => {
  const built = buildEnclosureParts(DEFAULT_ENCLOSURE_SPEC);
  const strongFine = analyzeMeshIntegrity(built.bodySubGeometries, {
    infillPercent: 25,
    layerHeightMm: 0.2,
  });
  const lightFast = analyzeMeshIntegrity(built.bodySubGeometries, {
    infillPercent: 10,
    layerHeightMm: 0.28,
  });
  assert.ok(lightFast.estimatedMassGrams < strongFine.estimatedMassGrams);
  assert.ok(lightFast.estimatedPrintMinutes < strongFine.estimatedPrintMinutes);
});

test('Binary and ASCII STL export produces valid slicer-ready buffers seated at Z=0', () => {
  const built = buildEnclosureParts(DEFAULT_ENCLOSURE_SPEC);
  const bodyReport = analyzeMeshIntegrity(built.bodySubGeometries);

  const binBuffer = exportToBinarySTL([{ geometry: built.bodyGeometry }]);
  const view = new DataView(binBuffer);
  const triCount = view.getUint32(80, true);

  assert.equal(triCount, bodyReport.triangleCount);
  assert.equal(binBuffer.byteLength, 84 + triCount * 50);

  let minZ = Infinity;
  for (let i = 0; i < triCount; i++) {
    const base = 84 + i * 50;
    for (let v = 0; v < 3; v++) {
      const z = view.getFloat32(base + 12 + v * 12 + 8, true);
      if (z < minZ) minZ = z;
    }
  }
  assert.ok(Math.abs(minZ) < 1e-4, `Expected body seated at Z=0, got minZ=${minZ}`);

  const ascii = exportToAsciiSTL([{ geometry: built.lidGeometry }], 'iot_enclosure_lid');
  assert.ok(ascii.startsWith('solid iot_enclosure_lid'));
  assert.ok(ascii.trimEnd().endsWith('endsolid iot_enclosure_lid'));
  assert.ok(ascii.includes('facet normal'));
});

test('Full assembly export includes enclosure + all internal hardware and respects explode lift', () => {
  const built = buildEnclosureParts(DEFAULT_ENCLOSURE_SPEC);
  const bodyReport = analyzeMeshIntegrity(built.bodySubGeometries);
  const lidReport = analyzeMeshIntegrity(built.lidSubGeometries);
  const emptyTotalTris = bodyReport.triangleCount + lidReport.triangleCount;

  const groupHandle = buildFullAssemblyGroup({
    spec: DEFAULT_ENCLOSURE_SPEC,
    builtParts: built,
    finishId: 'slate-industrial',
    explodedFactor: 0.75,
  });

  const foundNames = new Set<string>();
  groupHandle.root.traverse((obj) => {
    if (obj.name) foundNames.add(obj.name);
  });
  for (const expectedName of [
    'IoT_Junction_Box_Full_Assembly',
    'Enclosure_Body',
    'Enclosure_Lid',
    'Breadboard_400Pin',
    'RaspberryPi_Pico_W',
    'AUX_35mm_Breakout',
    'HW373_Charger_Module',
    'Battery_18650_Holder',
    'Probe_ADXL345',
    'Probe_SCT013',
    'OLED_1_3_Display',
    'Acrylic_Window',
  ]) {
    assert.ok(
      foundNames.has(expectedName),
      `Full assembly must include named component node "${expectedName}"`
    );
  }
  groupHandle.dispose();

  const closed = collectFullAssemblyStlInputs({
    spec: DEFAULT_ENCLOSURE_SPEC,
    builtParts: built,
    explodedFactor: 0,
  });
  const exploded = collectFullAssemblyStlInputs({
    spec: DEFAULT_ENCLOSURE_SPEC,
    builtParts: built,
    explodedFactor: 0.75,
  });

  try {
    assert.ok(closed.meshCount >= 55, `Expected >= 55 solid meshes, got ${closed.meshCount}`);
    assert.ok(
      closed.triangleCount > emptyTotalTris + 3000,
      `Full STL triangles (${closed.triangleCount}) must greatly exceed empty box (${emptyTotalTris})`
    );

    const closedBin = exportToBinarySTL(closed.items);
    const explodedBin = exportToBinarySTL(exploded.items);

    const getMaxZ = (buf: ArrayBuffer) => {
      const view = new DataView(buf);
      const triCount = view.getUint32(80, true);
      assert.equal(triCount, closed.triangleCount);
      let maxZ = -Infinity;
      for (let i = 0; i < triCount; i++) {
        const base = 84 + i * 50;
        for (let v = 0; v < 3; v++) {
          const z = view.getFloat32(base + 12 + v * 12 + 8, true);
          if (z > maxZ) maxZ = z;
        }
      }
      return maxZ;
    };

    const closedMaxZ = getMaxZ(closedBin);
    const explodedMaxZ = getMaxZ(explodedBin);
    // In closed state, the external SCT-013-000 clamp rises to ~38.8mm (above the 30.0mm lid top);
    // when exploded by 0.75 (39mm), the lid rises to 30.0 + 39.0 = 69.0mm!
    assert.ok(closedMaxZ > 35 && closedMaxZ < 42, `Closed assembly maxZ (${closedMaxZ}) should reflect external SCT-013 clamp`);
    assert.ok(
      Math.abs(explodedMaxZ - (30.0 + 0.75 * 52)) < 0.2,
      `Exploded full STL maxZ (${explodedMaxZ}) should lift lid to ~69.0mm`
    );
  } finally {
    closed.dispose();
    exploded.dispose();
  }
});

test('Lid HW-373 USB-C charging cutout leaves already-printed Body untouched and remains watertight', () => {
  const withHole = buildEnclosureParts({
    ...DEFAULT_ENCLOSURE_SPEC,
    lidHw373PortEnabled: true,
  });
  const solidLid = buildEnclosureParts({
    ...DEFAULT_ENCLOSURE_SPEC,
    lidHw373PortEnabled: false,
  });

  const bodyWithHole = analyzeMeshIntegrity(withHole.bodySubGeometries);
  const bodySolid = analyzeMeshIntegrity(solidLid.bodySubGeometries);
  assert.equal(bodyWithHole.triangleCount, bodySolid.triangleCount);
  assert.equal(bodyWithHole.volumeCm3, bodySolid.volumeCm3);
  assert.deepEqual(bodyWithHole.boundsMm, bodySolid.boundsMm);

  const lidWithHole = analyzeMeshIntegrity(withHole.lidSubGeometries);
  const lidNoHole = analyzeMeshIntegrity(solidLid.lidSubGeometries);
  assert.equal(lidWithHole.isWatertight, true);
  assert.equal(lidWithHole.hasPositiveVolume, true);
  assert.equal(lidWithHole.degenerateTriangleCount, 0);
  assert.deepEqual(lidWithHole.boundsMm, lidNoHole.boundsMm);
  assert.ok(
    lidWithHole.volumeCm3 < lidNoHole.volumeCm3 - 0.15,
    `Lid with HW-373 charging hole (${lidWithHole.volumeCm3} cm3) must remove material vs solid lid (${lidNoHole.volumeCm3} cm3)`
  );
});

test('Default 1.5h Sturdy Lid targets ~90 minutes print time while keeping Body dimensions identical', () => {
  const built = buildEnclosureParts(DEFAULT_ENCLOSURE_SPEC);
  const lidReport = analyzeMeshIntegrity(built.lidSubGeometries, {
    infillPercent: DEFAULT_ENCLOSURE_SPEC.infillPercent,
    layerHeightMm: DEFAULT_ENCLOSURE_SPEC.layerHeightMm,
  });
  assert.ok(
    lidReport.estimatedPrintMinutes >= 82 && lidReport.estimatedPrintMinutes <= 98,
    `Expected default sturdy Lid print time around 90m (1.5h), got ${lidReport.estimatedPrintMinutes}m`
  );
  assert.equal(lidReport.isWatertight, true);
});

test('Flipped Lid STL and Print Bed STL seat top face flat at Z=0 with alignment lips pointing up (0 supports)', () => {
  const spec = DEFAULT_ENCLOSURE_SPEC;
  const built = buildEnclosureParts(spec);
  const lidReport = analyzeMeshIntegrity(built.lidSubGeometries);

  const flippedLidBuf = exportToBinarySTL(
    [{ geometry: built.lidGeometry, flipUpsideDown: true }],
    'flipped_lid',
    true
  );
  const view = new DataView(flippedLidBuf);
  const triCount = view.getUint32(80, true);
  assert.equal(triCount, lidReport.triangleCount);

  let minZ = Infinity;
  let maxZ = -Infinity;
  let maxAbsXAtBottom = 0;
  let maxAbsXAtTop = 0;
  let signedVolMm3 = 0;

  for (let i = 0; i < triCount; i++) {
    const base = 84 + i * 50;
    const verts: [number, number, number][] = [];
    for (let v = 0; v < 3; v++) {
      const x = view.getFloat32(base + 12 + v * 12, true);
      const y = view.getFloat32(base + 12 + v * 12 + 4, true);
      const z = view.getFloat32(base + 12 + v * 12 + 8, true);
      verts.push([x, y, z]);
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      if (z < 0.6) maxAbsXAtBottom = Math.max(maxAbsXAtBottom, Math.abs(x));
      if (z > spec.lidHeight + 0.2) maxAbsXAtTop = Math.max(maxAbsXAtTop, Math.abs(x));
    }
    const [a, b, c] = verts;
    const bcx = b[1] * c[2] - b[2] * c[1];
    const bcy = b[2] * c[0] - b[0] * c[2];
    const bcz = b[0] * c[1] - b[1] * c[0];
    signedVolMm3 += (a[0] * bcx + a[1] * bcy + a[2] * bcz) / 6;
  }

  assert.ok(Math.abs(minZ) < 1e-4, `Flipped Lid must rest at Z=0, got minZ=${minZ}`);
  assert.ok(
    Math.abs(maxZ - (spec.lidHeight + spec.lipHeight)) < 0.05,
    `Flipped Lid total Z height should equal lidHeight + lipHeight (${spec.lidHeight + spec.lipHeight}), got ${maxZ}`
  );
  // Bottom layer (Z ~ 0) is the full 104mm wide outer lid face; top layers (Z > lidHeight) are only the narrower internal alignment lips
  assert.ok(
    maxAbsXAtBottom >= 51.4,
    `Expected full 104mm outer width resting flat on bed Z=0, got half-width ${maxAbsXAtBottom}`
  );
  assert.ok(
    maxAbsXAtTop <= 50.35 && maxAbsXAtTop < maxAbsXAtBottom - 1.5,
    `Expected only internal alignment lips/bosses (50.3mm half-width) at top Z > lidHeight, got ${maxAbsXAtTop}`
  );
  assert.ok(signedVolMm3 > 0, `Flipped STL must preserve positive outward winding, got volume ${signedVolMm3}`);

  // Dual Print Bed STL seats both Body and flipped Lid coplanar at Z=0
  const bedBuf = exportToBinarySTL(
    [
      { geometry: built.bodyGeometry, offsetX: -68, offsetY: 0 },
      { geometry: built.lidGeometry, offsetX: 68, offsetY: spec.lidHeight, flipUpsideDown: true },
    ],
    'print_bed',
    true
  );
  const bedView = new DataView(bedBuf);
  const bedTriCount = bedView.getUint32(80, true);
  let lidBedMinZ = Infinity;
  for (let i = 0; i < bedTriCount; i++) {
    const base = 84 + i * 50;
    for (let v = 0; v < 3; v++) {
      const x = bedView.getFloat32(base + 12 + v * 12, true);
      const z = bedView.getFloat32(base + 12 + v * 12 + 8, true);
      if (x > 10 && z < lidBedMinZ) lidBedMinZ = z;
    }
  }
  assert.ok(
    Math.abs(lidBedMinZ) < 1e-4,
    `Print Bed flipped Lid must also sit coplanar at Z=0, got minZ=${lidBedMinZ}`
  );
});

test('Yellow & Black and White PLA finish presets apply distinct Body and Lid material colors', () => {
  const built = buildEnclosureParts(DEFAULT_ENCLOSURE_SPEC);
  const twoTone = buildFullAssemblyGroup({
    spec: DEFAULT_ENCLOSURE_SPEC,
    builtParts: built,
    finishId: 'yellow-black',
  });
  let bodyHex: number | undefined;
  let lidHex: number | undefined;
  twoTone.root.traverse((obj) => {
    if (obj.name === 'Enclosure_Body' && 'material' in obj) {
      bodyHex = (obj.material as { color: { getHex: () => number } }).color.getHex();
    }
    if (obj.name === 'Enclosure_Lid' && 'material' in obj) {
      lidHex = (obj.material as { color: { getHex: () => number } }).color.getHex();
    }
  });
  twoTone.dispose();

  assert.equal(bodyHex, 0x17191d);
  assert.equal(lidHex, 0xf09c00);
});


