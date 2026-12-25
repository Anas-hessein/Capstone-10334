import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EnclosureSpec } from './enclosureSpec';
import {
  buildHelicalThreadGeometry,
  buildLoftedPlateGeometry,
  buildZExtrudedWallPlate,
  createCirclePoints,
  createHexagonPoints,
  createOpenWallRingPoints,
  createRectHolePoints,
  createRoundedRectPoints,
  ensureCCW,
  Vec2,
} from './geometryPrimitives';

export interface BuiltEnclosureParts {
  bodyGeometry: THREE.BufferGeometry;
  lidGeometry: THREE.BufferGeometry;
  bodySubGeometries: THREE.BufferGeometry[];
  lidSubGeometries: THREE.BufferGeometry[];
}

function normalizeForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  if (g.getAttribute('uv')) {
    g.deleteAttribute('uv');
  }
  return g;
}

/**
 * Builds an ear-tab side mounting flange (matching the reference CAD silhouette)
 * on -X (side = -1) or +X (side = +1) centered at Z = 0.
 */
function createMountingEarFlange(
  side: -1 | 1,
  spec: EnclosureSpec
): THREE.BufferGeometry {
  const hw = spec.outerWidth / 2;
  const xBase = side * (hw - 0.1);
  const tipCenterX = side * (hw + spec.flangeWidth - spec.flangeTipRadius);
  const tipR = spec.flangeTipRadius;
  const rootHalfZ = spec.flangeTabSpan / 2;

  const makeEarContour = (inset: number): Vec2[] => {
    const r = Math.max(2.0, tipR - inset);
    const rz = Math.max(4.0, rootHalfZ - inset);
    const pts: Vec2[] = [];
    if (side === -1) {
      pts.push({ x: xBase, y: rz });
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI * 0.5 + (Math.PI * i) / 12;
        pts.push({
          x: tipCenterX + Math.cos(a) * r,
          y: Math.sin(a) * r,
        });
      }
      pts.push({ x: xBase, y: -rz });
    } else {
      pts.push({ x: xBase, y: -rz });
      for (let i = 0; i <= 12; i++) {
        const a = -Math.PI * 0.5 + (Math.PI * i) / 12;
        pts.push({
          x: tipCenterX + Math.cos(a) * r,
          y: Math.sin(a) * r,
        });
      }
      pts.push({ x: xBase, y: rz });
    }
    return ensureCCW(pts);
  };

  const holeX = tipCenterX;
  const holes = [
    createCirclePoints(holeX, 0, spec.flangeHoleDiameter / 2, 24, false),
  ];

  const bevel = Math.min(0.85, spec.flangeThickness * 0.24);
  return buildLoftedPlateGeometry(
    [
      { y: 0, outer: makeEarContour(0) },
      { y: spec.flangeThickness - bevel, outer: makeEarContour(0) },
      { y: spec.flangeThickness, outer: makeEarContour(bevel) },
    ],
    holes
  );
}

function createCylindricalStandoff(
  cx: number,
  cz: number,
  yBottom: number,
  yTop: number,
  outerRadius: number,
  innerRadius: number,
  segments = 18
): THREE.BufferGeometry {
  const shapeY = -cz;
  const outer = createCirclePoints(cx, shapeY, outerRadius, segments, true);
  const holes =
    innerRadius > 0.1
      ? [createCirclePoints(cx, shapeY, innerRadius, segments, false)]
      : [];
  return buildLoftedPlateGeometry(
    [
      { y: yBottom, outer },
      { y: yTop, outer },
    ],
    holes
  );
}

/**
 * Builds a horizontal M12x1.5 threaded sensor gland port protruding outward along -Z
 * (rotated to +X or -X depending on spec.sensorSide).
 */
function createLateralSensorCollar(
  offsetAlongWall: number,
  spec: EnclosureSpec
): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const boreR = spec.sensorBoreDiameter / 2;
  const boreHole = createCirclePoints(0, 0, boreR, 24, false);

  // Build vertically along local +Y from 0 to sensorCollarHeight, then rotate -90 deg X so +Y -> -Z!
  const hexBase = createHexagonPoints(0, 0, 8.6, true);
  const hexTop = createHexagonPoints(0, 0, 8.0, true);
  const hexShoulder = buildLoftedPlateGeometry(
    [
      { y: -0.05, outer: hexBase },
      { y: 1.0, outer: hexBase },
      { y: 1.3, outer: hexTop },
    ],
    [boreHole]
  );

  const neckOuter = createCirclePoints(0, 0, 7.5, 24, true);
  const neckTop = createCirclePoints(0, 0, 7.0, 24, true);
  const neck = buildLoftedPlateGeometry(
    [
      { y: 1.25, outer: neckOuter },
      { y: spec.sensorCollarHeight - 0.45, outer: neckOuter },
      { y: spec.sensorCollarHeight, outer: neckTop },
    ],
    [boreHole]
  );

  const extThread = buildHelicalThreadGeometry({
    cx: 0,
    cz: 0,
    baseRadius: 7.45,
    threadDepth: 0.58,
    pitch: spec.sensorThreadPitch,
    yStart: 1.4,
    yEnd: spec.sensorCollarHeight - 0.4,
    direction: 1,
    radialSegments: 20,
  });

  const intThread = buildHelicalThreadGeometry({
    cx: 0,
    cz: 0,
    baseRadius: boreR + 0.05,
    threadDepth: 0.5,
    pitch: spec.sensorThreadPitch,
    yStart: 0.2,
    yEnd: spec.sensorCollarHeight - 0.3,
    direction: -1,
    radialSegments: 20,
  });

  const collarSub = [hexShoulder, neck, extThread, intThread];

  for (const g of collarSub) {
    // Rotate -90 deg X: local +Y points along world -Z
    g.rotateX(-Math.PI / 2);

    if (spec.sensorSide === 'rear') {
      g.translate(offsetAlongWall, spec.sensorHoleHeightY, -spec.outerDepth / 2);
    } else if (spec.sensorSide === 'right') {
      // Rotate -90 deg Y so -Z points along +X
      g.rotateY(-Math.PI / 2);
      g.translate(spec.outerWidth / 2, spec.sensorHoleHeightY, offsetAlongWall);
    } else {
      // Rotate +90 deg Y so -Z points along -X
      g.rotateY(Math.PI / 2);
      g.translate(-spec.outerWidth / 2, spec.sensorHoleHeightY, offsetAlongWall);
    }

    parts.push(g);
  }

  return parts;
}

/**
 * Builds Part 1: Enclosure Body Base (118 x 114 x 43 mm + side mounting ears)
 * featuring TWO threaded M12 sensor holes through ONE lateral side wall.
 */
export function buildBodyGeometries(spec: EnclosureSpec): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];

  const outerBottom = createRoundedRectPoints(
    spec.outerWidth - 2 * spec.edgeChamfer,
    spec.outerDepth - 2 * spec.edgeChamfer,
    Math.max(2.0, spec.cornerRadius - spec.edgeChamfer),
    12
  );
  const outerFull = createRoundedRectPoints(
    spec.outerWidth,
    spec.outerDepth,
    spec.cornerRadius,
    12
  );

  // 1. Solid chamfered bottom floor (y = 0 to floorThickness)
  parts.push(
    buildLoftedPlateGeometry([
      { y: 0, outer: outerBottom },
      { y: spec.edgeChamfer, outer: outerFull },
      { y: spec.floorThickness, outer: outerFull },
    ])
  );

  // 2. C-shaped main walls (leaving one lateral span open for the 2-hole sensor wall)
  const panelHalfSpan =
    spec.sensorSide === 'rear'
      ? Math.min(36.0, spec.screwOffsetX - spec.bossRadius - 2.0)
      : Math.min(32.0, spec.screwOffsetZ - spec.bossRadius - 2.0);
  const openWallOuter = createOpenWallRingPoints({
    outerWidth: spec.outerWidth,
    outerDepth: spec.outerDepth,
    cornerRadius: spec.cornerRadius,
    wallThickness: spec.wallThickness,
    bossOffsetX: spec.screwOffsetX,
    bossOffsetY: spec.screwOffsetZ,
    bossRadius: spec.bossRadius,
    openSide: spec.sensorSide,
    panelHalfSpan,
  });

  const pilotSplitY = Math.max(spec.floorThickness + 2.0, spec.bodyHeight - 11.5);

  // Lower C-wall (solid corner pillars)
  parts.push(
    buildLoftedPlateGeometry([
      { y: spec.floorThickness, outer: openWallOuter },
      { y: pilotSplitY, outer: openWallOuter },
    ])
  );

  // Upper C-wall + 4 corner M3 pilot / heat-set insert bores
  const tapRadius = (spec.useHeatSetInserts ? 4.0 : spec.m3TapDiameter) / 2;
  const cornerSigns: [number, number][] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const cornerHoles = cornerSigns.map(([sx, sz]) =>
    createCirclePoints(
      sx * spec.screwOffsetX,
      -sz * spec.screwOffsetZ,
      tapRadius,
      20,
      false
    )
  );

  parts.push(
    buildLoftedPlateGeometry(
      [
        { y: pilotSplitY, outer: openWallOuter },
        { y: spec.bodyHeight, outer: openWallOuter },
      ],
      cornerHoles
    )
  );

  // 3. Perforated Lateral Wall Panel with 2 circular sensor holes (Ø12.2 mm)
  const holeHalfSpacing =
    spec.sensorSide === 'rear' ? spec.sensorHoleSpacing / 2 : 22.0; // ±22mm clears central mounting ear on left/right!
  const panelOuterXY = ensureCCW([
    { x: -panelHalfSpan, y: spec.floorThickness },
    { x: panelHalfSpan, y: spec.floorThickness },
    { x: panelHalfSpan, y: spec.bodyHeight },
    { x: -panelHalfSpan, y: spec.bodyHeight },
  ]);
  const sensorHolesXY = [
    createCirclePoints(
      -holeHalfSpacing,
      spec.sensorHoleHeightY,
      spec.sensorBoreDiameter / 2,
      24,
      false
    ),
    createCirclePoints(
      holeHalfSpacing,
      spec.sensorHoleHeightY,
      spec.sensorBoreDiameter / 2,
      24,
      false
    ),
  ];

  const lateralWallPanel = buildZExtrudedWallPlate(
    panelOuterXY,
    sensorHolesXY,
    0,
    spec.wallThickness
  );
  if (spec.sensorSide === 'rear') {
    lateralWallPanel.translate(0, 0, -spec.outerDepth / 2);
  } else if (spec.sensorSide === 'right') {
    lateralWallPanel.rotateY(-Math.PI / 2);
    lateralWallPanel.translate(spec.outerWidth / 2, 0, 0);
  } else {
    lateralWallPanel.rotateY(Math.PI / 2);
    lateralWallPanel.translate(-spec.outerWidth / 2, 0, 0);
  }
  parts.push(lateralWallPanel);

  // Add the 2 threaded M12x1.5 sensor gland collars onto the outside of that lateral wall
  parts.push(...createLateralSensorCollar(-holeHalfSpacing, spec));
  parts.push(...createLateralSensorCollar(holeHalfSpacing, spec));

  // 4. Integrated Left & Right Ear-Tab Side Mounting Flanges
  parts.push(createMountingEarFlange(-1, spec));
  parts.push(createMountingEarFlange(1, spec));

  // 5. Internal Mounting & Retention Features:
  //    - 400-Pin Breadboard corner retention guide tabs (X=-3.5, Z=-7.5, 83 x 55 mm)
  const bbCx = -3.5;
  const bbCz = -7.5;
  const bbHalfW = 41.7;
  const bbHalfD = 27.7;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const gx = bbCx + sx * (bbHalfW + 0.8);
      const gz = bbCz + sz * (bbHalfD + 0.8);
      const guideOuter = ensureCCW([
        { x: gx - 0.9, y: -gz - 0.9 },
        { x: gx + 0.9, y: -gz - 0.9 },
        { x: gx + 0.9, y: -gz + 0.9 },
        { x: gx - 0.9, y: -gz + 0.9 },
      ]);
      parts.push(
        buildLoftedPlateGeometry([
          { y: spec.floorThickness - 0.05, outer: guideOuter },
          { y: spec.floorThickness + 3.0, outer: guideOuter },
        ])
      );
    }
  }

  //    - HW-373 Vertical Card-Slot Cradle Rails (right bay X=+44.5, Z=-4.0, holds 1.6mm PCB upright)
  for (const zOff of [-7.0, 12.5]) {
    for (const dx of [-1.8, 1.8]) {
      const slotWall = ensureCCW([
        { x: 44.5 + dx - 0.75, y: -(-4.0 + zOff) - 2.2 },
        { x: 44.5 + dx + 0.75, y: -(-4.0 + zOff) - 2.2 },
        { x: 44.5 + dx + 0.75, y: -(-4.0 + zOff) + 2.2 },
        { x: 44.5 + dx - 0.75, y: -(-4.0 + zOff) + 2.2 },
      ]);
      parts.push(
        buildLoftedPlateGeometry([
          { y: spec.floorThickness - 0.05, outer: slotWall },
          { y: spec.floorThickness + 8.5, outer: slotWall },
        ])
      );
    }
  }

  //    - 3.7V 18650 Battery Holder retention cradle ribs (front bay X=-3.0, Z=+32.5)
  for (const xPos of [-28.0, 22.0]) {
    const ribOuter = ensureCCW([
      { x: xPos - 1.6, y: -(32.5 + 12.0) },
      { x: xPos + 1.6, y: -(32.5 + 12.0) },
      { x: xPos + 1.6, y: -(32.5 + 10.8) },
      { x: xPos - 1.6, y: -(32.5 + 10.8) },
    ]);
    const ribInner = ensureCCW([
      { x: xPos - 1.6, y: -(32.5 - 10.8) },
      { x: xPos + 1.6, y: -(32.5 - 10.8) },
      { x: xPos + 1.6, y: -(32.5 - 12.0) },
      { x: xPos - 1.6, y: -(32.5 - 12.0) },
    ]);
    parts.push(
      buildLoftedPlateGeometry([
        { y: spec.floorThickness - 0.05, outer: ribOuter },
        { y: spec.floorThickness + 4.5, outer: ribOuter },
      ]),
      buildLoftedPlateGeometry([
        { y: spec.floorThickness - 0.05, outer: ribInner },
        { y: spec.floorThickness + 4.5, outer: ribInner },
      ])
    );
  }

  return parts;
}

/**
 * Builds Part 2: Matching Lid (118 x 114 x 9 mm + alignment lip) with
 * recessed central window cutout and 4 corner sunken M3 hex bolt pockets.
 */
export function buildLidGeometries(spec: EnclosureSpec): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const lowerH = spec.lidHeight - spec.windowRecessDepth; // 5.2 mm

  const outerFull = createRoundedRectPoints(
    spec.outerWidth,
    spec.outerDepth,
    spec.cornerRadius,
    12
  );
  const outerTopChamfer = createRoundedRectPoints(
    spec.outerWidth - 2 * spec.edgeChamfer,
    spec.outerDepth - 2 * spec.edgeChamfer,
    Math.max(2.0, spec.cornerRadius - spec.edgeChamfer),
    12
  );

  const cornerSigns: [number, number][] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const winY = -spec.windowCenterZ;

  // 1. Lower Lid Structural Plate (y = 0 to lowerH)
  const lowerHoles: Vec2[][] = [
    createRectHolePoints(0, winY, spec.windowCutoutWidth, spec.windowCutoutHeight, 1.0),
  ];
  if (spec.lidHw373PortEnabled) {
    lowerHoles.push(
      createRectHolePoints(
        spec.hw373PortX,
        -spec.hw373PortZ,
        spec.hw373PortWidth,
        spec.hw373PortDepth,
        1.6
      )
    );
  }
  for (const [sx, sz] of cornerSigns) {
    lowerHoles.push(
      createCirclePoints(
        sx * spec.screwOffsetX,
        -sz * spec.screwOffsetZ,
        spec.m3ClearanceDiameter / 2,
        20,
        false
      )
    );
  }

  parts.push(
    buildLoftedPlateGeometry(
      [
        { y: 0, outer: outerFull },
        { y: lowerH, outer: outerFull },
      ],
      lowerHoles
    )
  );

  // 2. Upper Lid Chamfered Facia Plate (y = lowerH to lidHeight) with sunken M3 hex pockets,
  // recessed rectangular 1.3" OLED bezel pocket, and chamfered HW-373 USB-C charging access hole
  const upperHoles: Vec2[][] = [
    createRectHolePoints(0, winY, spec.windowRecessWidth, spec.windowRecessHeight, 2.0),
  ];
  if (spec.lidHw373PortEnabled) {
    upperHoles.push(
      createRectHolePoints(
        spec.hw373PortX,
        -spec.hw373PortZ,
        spec.hw373PortWidth + 0.6,
        spec.hw373PortDepth + 0.6,
        1.9
      )
    );
  }
  for (const [sx, sz] of cornerSigns) {
    upperHoles.push(
      createHexagonPoints(
        sx * spec.screwOffsetX,
        -sz * spec.screwOffsetZ,
        spec.hexPocketRadius,
        false
      )
    );
  }

  parts.push(
    buildLoftedPlateGeometry(
      [
        { y: lowerH, outer: outerFull },
        { y: spec.lidHeight - spec.edgeChamfer, outer: outerFull },
        { y: spec.lidHeight, outer: outerTopChamfer },
      ],
      upperHoles
    )
  );

  // 3. Internal Alignment Lip Rails (y = -lipHeight to 0, clear of corner bosses & lateral holes)
  const halfCavX = spec.outerWidth / 2 - spec.wallThickness - spec.lipClearance;
  const halfCavZ = spec.outerDepth / 2 - spec.wallThickness - spec.lipClearance;
  const railSpanX = (spec.screwOffsetX - spec.bossRadius - 3.5) * 2;
  const railSpanZ = (spec.screwOffsetZ - spec.bossRadius - 3.5) * 2;
  const lipT = spec.lipThickness;
  const lipChamfer = Math.min(0.5, lipT * 0.35);

  // North & South alignment rails (along X)
  for (const sz of [-1, 1]) {
    const cz = sz * (halfCavZ - lipT / 2);
    const railBase = ensureCCW([
      { x: -railSpanX / 2, y: -cz - lipT / 2 },
      { x: railSpanX / 2, y: -cz - lipT / 2 },
      { x: railSpanX / 2, y: -cz + lipT / 2 },
      { x: -railSpanX / 2, y: -cz + lipT / 2 },
    ]);
    const railTip = ensureCCW([
      { x: -railSpanX / 2 + 0.6, y: -cz - (lipT - lipChamfer) / 2 },
      { x: railSpanX / 2 - 0.6, y: -cz - (lipT - lipChamfer) / 2 },
      { x: railSpanX / 2 - 0.6, y: -cz + (lipT - lipChamfer) / 2 },
      { x: -railSpanX / 2 + 0.6, y: -cz + (lipT - lipChamfer) / 2 },
    ]);
    parts.push(
      buildLoftedPlateGeometry([
        { y: -spec.lipHeight, outer: railTip },
        { y: -spec.lipHeight + lipChamfer, outer: railBase },
        { y: 0.02, outer: railBase },
      ])
    );
  }

  // West & East alignment rails (along Z)
  for (const sx of [-1, 1]) {
    const cx = sx * (halfCavX - lipT / 2);
    const railBase = ensureCCW([
      { x: cx - lipT / 2, y: -railSpanZ / 2 },
      { x: cx + lipT / 2, y: -railSpanZ / 2 },
      { x: cx + lipT / 2, y: railSpanZ / 2 },
      { x: cx - lipT / 2, y: railSpanZ / 2 },
    ]);
    const railTip = ensureCCW([
      { x: cx - (lipT - lipChamfer) / 2, y: -railSpanZ / 2 + 0.6 },
      { x: cx + (lipT - lipChamfer) / 2, y: -railSpanZ / 2 + 0.6 },
      { x: cx + (lipT - lipChamfer) / 2, y: railSpanZ / 2 - 0.6 },
      { x: cx - (lipT - lipChamfer) / 2, y: railSpanZ / 2 - 0.6 },
    ]);
    parts.push(
      buildLoftedPlateGeometry([
        { y: -spec.lipHeight, outer: railTip },
        { y: -spec.lipHeight + lipChamfer, outer: railBase },
        { y: 0.02, outer: railBase },
      ])
    );
  }

  // 4. Four Underside M2 Mounting Standoff Bosses for 1.3" OLED PCB (30.0 x 28.5 mm pitch)
  // Flush with alignment lip height (-spec.lipHeight) so Lid prints flat upside-down with 0 supports
  const oledHalfX = spec.oledMountPitchX / 2;
  const oledHalfZ = spec.oledMountPitchZ / 2;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push(
        createCylindricalStandoff(
          sx * oledHalfX,
          spec.windowCenterZ + sz * oledHalfZ,
          -spec.lipHeight,
          0.02,
          2.4,
          spec.oledMountTapDiameter / 2,
          16
        )
      );
    }
  }

  return parts;
}

export function buildEnclosureParts(spec: EnclosureSpec): BuiltEnclosureParts {
  const bodySubGeometries = buildBodyGeometries(spec);
  const lidSubGeometries = buildLidGeometries(spec);

  const bodyGeometry = mergeGeometries(
    bodySubGeometries.map(normalizeForMerge),
    false
  );
  const lidGeometry = mergeGeometries(
    lidSubGeometries.map(normalizeForMerge),
    false
  );

  if (!bodyGeometry || !lidGeometry) {
    throw new Error('Failed to merge enclosure geometries');
  }

  bodyGeometry.computeBoundingBox();
  bodyGeometry.computeBoundingSphere();
  lidGeometry.computeBoundingBox();
  lidGeometry.computeBoundingSphere();

  return {
    bodyGeometry,
    lidGeometry,
    bodySubGeometries,
    lidSubGeometries,
  };
}
