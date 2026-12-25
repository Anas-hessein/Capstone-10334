import * as THREE from 'three';

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Signed 2D polygon area (> 0 means CCW, < 0 means CW).
 */
export function signedArea2D(pts: Vec2[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

export function ensureCCW(pts: Vec2[]): Vec2[] {
  return signedArea2D(pts) < 0 ? [...pts].reverse() : pts;
}

export function ensureCW(pts: Vec2[]): Vec2[] {
  return signedArea2D(pts) > 0 ? [...pts].reverse() : pts;
}

/**
 * Creates a chamfered-corner rectangle contour centered at (0, 0) in CCW order.
 */
export function createChamferedRectPoints(
  width: number,
  depth: number,
  chamfer: number
): Vec2[] {
  const hw = width / 2;
  const hd = depth / 2;
  const c = Math.max(0, Math.min(chamfer, hw - 0.1, hd - 0.1));
  if (c <= 1e-5) {
    return [
      { x: -hw, y: -hd },
      { x: hw, y: -hd },
      { x: hw, y: hd },
      { x: -hw, y: hd },
    ];
  }
  return [
    { x: -hw + c, y: -hd },
    { x: hw - c, y: -hd },
    { x: hw, y: -hd + c },
    { x: hw, y: hd - c },
    { x: hw - c, y: hd },
    { x: -hw + c, y: hd },
    { x: -hw, y: hd - c },
    { x: -hw, y: -hd + c },
  ];
}

/**
 * Creates a circle polygon centered at (cx, cy).
 */
export function createCirclePoints(
  cx: number,
  cy: number,
  radius: number,
  segments = 32,
  ccw = true
): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const angle = ccw ? a : -a;
    pts.push({
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    });
  }
  return pts;
}

/**
 * Creates a regular 6-sided hexagon polygon centered at (cx, cy) for M3 hex bolt pockets.
 */
export function createHexagonPoints(
  cx: number,
  cy: number,
  circumRadius: number,
  ccw = true
): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const angle = ccw ? a : -a;
    pts.push({
      x: cx + Math.cos(angle) * circumRadius,
      y: cy + Math.sin(angle) * circumRadius,
    });
  }
  return pts;
}

/**
 * Creates a rectangular hole contour centered at (cx, cy) with optional corner chamfer.
 */
export function createRectHolePoints(
  cx: number,
  cy: number,
  width: number,
  height: number,
  chamfer = 0
): Vec2[] {
  const base = createChamferedRectPoints(width, height, chamfer).map((p) => ({
    x: p.x + cx,
    y: p.y + cy,
  }));
  return ensureCW(base);
}

/**
 * Creates the inner cavity boundary of the junction box with integrated rounded
 * corner screw bosses at (±bossOffsetX, ±bossOffsetY) so bosses are monolithic with walls.
 */
export function createBodyCavityPoints(
  cavityWidth: number,
  cavityDepth: number,
  bossOffsetX: number,
  bossOffsetY: number,
  bossRadius: number,
  arcSegments = 10
): Vec2[] {
  const hw = cavityWidth / 2;
  const hd = cavityDepth / 2;

  // Sweep around the cavity perimeter in CW order (since it is an inner hole)
  // Corner bosses project inward from the corners.
  const pts: Vec2[] = [];

  // Top-right corner boss (+X, +Y): arc from (hw, bossOffsetY - r) around to (bossOffsetX - r, hd)
  // Actually let's build in CCW first and reverse to CW for guaranteed accuracy!
  const addCorner = (
    sx: number,
    sy: number,
    startWall: Vec2,
    endWall: Vec2,
    startAngle: number,
    endAngle: number
  ) => {
    const bx = sx * bossOffsetX;
    const by = sy * bossOffsetY;
    pts.push(startWall);
    for (let i = 0; i <= arcSegments; i++) {
      const t = i / arcSegments;
      const a = startAngle + (endAngle - startAngle) * t;
      pts.push({
        x: bx + Math.cos(a) * bossRadius,
        y: by + Math.sin(a) * bossRadius,
      });
    }
    pts.push(endWall);
  };

  // Bottom-left (-X, -Y) -> Bottom-right (+X, -Y) -> Top-right (+X, +Y) -> Top-left (-X, +Y)
  // Using inner boss center (±bx, ±by) and sweeping quarter-circle inward facing cavity center:
  // Corner (-1, -1): arc from angle pi/2 (top of boss, facing +Y) to 0 (right of boss, facing +X)
  addCorner(
    -1,
    -1,
    { x: -hw, y: -bossOffsetY + bossRadius },
    { x: -bossOffsetX + bossRadius, y: -hd },
    Math.PI * 0.5,
    0
  );

  // Corner (+1, -1): arc from angle pi (left of boss) to pi/2 (top of boss)
  addCorner(
    1,
    -1,
    { x: bossOffsetX - bossRadius, y: -hd },
    { x: hw, y: -bossOffsetY + bossRadius },
    Math.PI,
    Math.PI * 0.5
  );

  // Corner (+1, +1): arc from 3*pi/2 (bottom of boss) to pi (left of boss)
  addCorner(
    1,
    1,
    { x: hw, y: bossOffsetY - bossRadius },
    { x: bossOffsetX - bossRadius, y: hd },
    Math.PI * 1.5,
    Math.PI
  );

  // Corner (-1, +1): arc from 0 (right of boss) to -pi/2 (bottom of boss)
  addCorner(
    -1,
    1,
    { x: bossOffsetX * -1 + bossRadius, y: hd },
    { x: -hw, y: bossOffsetY - bossRadius },
    0,
    -Math.PI * 0.5
  );

  // Deduplicate near-identical adjacent points
  const cleaned: Vec2[] = [];
  for (const p of pts) {
    const prev = cleaned[cleaned.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-4) {
      cleaned.push(p);
    }
  }
  if (
    cleaned.length > 2 &&
    Math.hypot(
      cleaned[0].x - cleaned[cleaned.length - 1].x,
      cleaned[0].y - cleaned[cleaned.length - 1].y
    ) < 1e-4
  ) {
    cleaned.pop();
  }

  return ensureCW(cleaned);
}

/**
 * Builds a single closed, watertight, manifold BufferGeometry from a multi-tier
 * outer profile and straight vertical hole profiles.
 *
 * tiers: array of { y: number, outer: Vec2[] } sorted from lowest y to highest y.
 * Every outer tier must have the exact same vertex count and CCW winding.
 * holes: CW polygons extending vertically from tiers[0].y to tiers[last].y.
 */
export function buildLoftedPlateGeometry(
  tiers: { y: number; outer: Vec2[] }[],
  holes: Vec2[][] = []
): THREE.BufferGeometry {
  if (tiers.length < 2) {
    throw new Error('buildLoftedPlateGeometry requires at least 2 tiers');
  }

  const bottomTier = tiers[0];
  const topTier = tiers[tiers.length - 1];
  const outerBottom = ensureCCW(bottomTier.outer);
  const outerTop = ensureCCW(topTier.outer);
  const cwHoles = holes.map((h) => ensureCW(h));

  const positions: number[] = [];

  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  // Helper to convert (x, shapeY, yHeight) -> Three.js (x, yHeight, -shapeY)
  // Bottom cap (-Y normal)
  const bottomPts = outerBottom.map((p) => new THREE.Vector2(p.x, p.y));
  const holeVecs = cwHoles.map((h) => h.map((p) => new THREE.Vector2(p.x, p.y)));
  const bottomTris = THREE.ShapeUtils.triangulateShape(bottomPts, holeVecs);
  const bottomAll = [...outerBottom, ...cwHoles.flat()];

  for (const [i0, i1, i2] of bottomTris) {
    const a = bottomAll[i0];
    const b = bottomAll[i1];
    const c = bottomAll[i2];
    // Reversed (a, c, b) for downward -Y normal
    pushTri(
      a.x,
      bottomTier.y,
      -a.y,
      c.x,
      bottomTier.y,
      -c.y,
      b.x,
      bottomTier.y,
      -b.y
    );
  }

  // Top cap (+Y normal)
  const topPts = outerTop.map((p) => new THREE.Vector2(p.x, p.y));
  const topTris = THREE.ShapeUtils.triangulateShape(topPts, holeVecs);
  const topAll = [...outerTop, ...cwHoles.flat()];

  for (const [i0, i1, i2] of topTris) {
    const a = topAll[i0];
    const b = topAll[i1];
    const c = topAll[i2];
    pushTri(a.x, topTier.y, -a.y, b.x, topTier.y, -b.y, c.x, topTier.y, -c.y);
  }

  // Outer perimeter side walls between consecutive tiers
  for (let t = 0; t < tiers.length - 1; t++) {
    const lo = ensureCCW(tiers[t].outer);
    const hi = ensureCCW(tiers[t + 1].outer);
    const y0 = tiers[t].y;
    const y1 = tiers[t + 1].y;
    const n = lo.length;
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      const p0 = lo[i];
      const p1 = lo[next];
      const q1 = hi[next];
      const q0 = hi[i];
      pushTri(p0.x, y0, -p0.y, p1.x, y0, -p1.y, q1.x, y1, -q1.y);
      pushTri(p0.x, y0, -p0.y, q1.x, y1, -q1.y, q0.x, y1, -q0.y);
    }
  }

  // Vertical inner hole walls from bottomTier.y to topTier.y
  for (const hole of cwHoles) {
    const n = hole.length;
    const y0 = bottomTier.y;
    const y1 = topTier.y;
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      const p0 = hole[i];
      const p1 = hole[next];
      pushTri(p0.x, y0, -p0.y, p1.x, y0, -p1.y, p1.x, y1, -p1.y);
      pushTri(p0.x, y0, -p0.y, p1.x, y1, -p1.y, p0.x, y1, -p0.y);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Builds a closed watertight helical V-thread coil around center (cx, cz)
 * spanning [yStart, yEnd] for ISO M12x1.5 cable gland ports.
 *
 * direction: +1 for external thread (crests protrude outward from baseRadius),
 *            -1 for internal thread (crests protrude inward from baseRadius).
 */
export function buildHelicalThreadGeometry(params: {
  cx: number;
  cz: number;
  baseRadius: number;
  threadDepth: number;
  pitch: number;
  yStart: number;
  yEnd: number;
  direction: 1 | -1;
  radialSegments?: number;
}): THREE.BufferGeometry {
  const {
    cx,
    cz,
    baseRadius,
    threadDepth,
    pitch,
    yStart,
    yEnd,
    direction,
    radialSegments = 28,
  } = params;

  const height = yEnd - yStart;
  const turns = height / pitch;
  const totalSteps = Math.max(12, Math.round(turns * radialSegments));
  const halfPitch = pitch * 0.42; // slight root gap so turns never self-intersect
  const crestFlat = pitch * 0.08;

  // 4-point cross-section profile along the helix in (radialOffset, axialOffset)
  // Ordered so outward normals point radially away from the solid material.
  const profile: [number, number][] =
    direction === 1
      ? [
          [0, halfPitch],
          [threadDepth, crestFlat],
          [threadDepth, -crestFlat],
          [0, -halfPitch],
        ]
      : [
          [0, -halfPitch],
          [-threadDepth, -crestFlat],
          [-threadDepth, crestFlat],
          [0, halfPitch],
        ];

  const ringPoints: [number, number, number][][] = [];

  for (let s = 0; s <= totalSteps; s++) {
    const t = s / totalSteps;
    const angle = t * turns * Math.PI * 2;
    const centerY = yStart + halfPitch + t * (height - 2 * halfPitch);

    // Taper thread lead-in and lead-out smoothly over the first/last 20% of a turn
    const taperSteps = radialSegments * 0.25;
    let depthScale = 1.0;
    if (s < taperSteps) {
      depthScale = 0.08 + 0.92 * (s / taperSteps);
    } else if (s > totalSteps - taperSteps) {
      depthScale = 0.08 + 0.92 * ((totalSteps - s) / taperSteps);
    }

    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    const ring: [number, number, number][] = profile.map(([dr, dy]) => {
      const r = baseRadius + dr * depthScale;
      return [cx + cosA * r, centerY + dy, cz - sinA * r];
    });
    ringPoints.push(ring);
  }

  const positions: number[] = [];
  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number]
  ) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  // Side quads along the helix
  for (let s = 0; s < totalSteps; s++) {
    const r0 = ringPoints[s];
    const r1 = ringPoints[s + 1];
    for (let j = 0; j < 4; j++) {
      const jNext = (j + 1) % 4;
      const a = r0[j];
      const b = r0[jNext];
      const c = r1[jNext];
      const d = r1[j];
      pushTri(a, b, c);
      pushTri(a, c, d);
    }
  }

  // Start cap (s = 0)
  {
    const r = ringPoints[0];
    pushTri(r[0], r[2], r[1]);
    pushTri(r[0], r[3], r[2]);
  }

  // End cap (s = totalSteps)
  {
    const r = ringPoints[totalSteps];
    pushTri(r[0], r[1], r[2]);
    pushTri(r[0], r[2], r[3]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Creates a smooth rounded-corner rectangle contour centered at (0, 0) in CCW order.
 */
export function createRoundedRectPoints(
  width: number,
  depth: number,
  radius: number,
  arcSegments = 8
): Vec2[] {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.max(0.1, Math.min(radius, hw - 0.1, hd - 0.1));
  const pts: Vec2[] = [];

  const corners: { cx: number; cy: number; start: number; end: number }[] = [
    { cx: hw - r, cy: -hd + r, start: -Math.PI * 0.5, end: 0 },
    { cx: hw - r, cy: hd - r, start: 0, end: Math.PI * 0.5 },
    { cx: -hw + r, cy: hd - r, start: Math.PI * 0.5, end: Math.PI },
    { cx: -hw + r, cy: -hd + r, start: Math.PI, end: Math.PI * 1.5 },
  ];

  for (const c of corners) {
    for (let i = 0; i <= arcSegments; i++) {
      const a = c.start + ((c.end - c.start) * i) / arcSegments;
      const p = {
        x: c.cx + Math.cos(a) * r,
        y: c.cy + Math.sin(a) * r,
      };
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-4) {
        pts.push(p);
      }
    }
  }
  if (
    pts.length > 2 &&
    Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 1e-4
  ) {
    pts.pop();
  }

  return ensureCCW(pts);
}

/**
 * Builds a single closed C-shaped wall polygon (CCW) leaving one lateral wall span open
 * so a perforated lateral sensor wall plate can mate flush with zero overlap.
 */
export function createOpenWallRingPoints(params: {
  outerWidth: number;
  outerDepth: number;
  cornerRadius: number;
  wallThickness: number;
  bossOffsetX: number;
  bossOffsetY: number;
  bossRadius: number;
  openSide: 'rear' | 'right' | 'left';
  panelHalfSpan: number;
}): Vec2[] {
  const {
    outerWidth,
    outerDepth,
    cornerRadius,
    wallThickness,
    bossOffsetX,
    bossOffsetY,
    bossRadius,
    openSide,
    panelHalfSpan,
  } = params;

  const hw = outerWidth / 2;
  const hd = outerDepth / 2;
  const chW = hw - wallThickness;
  const chD = hd - wallThickness;
  const outer = ensureCCW(
    createRoundedRectPoints(outerWidth, outerDepth, cornerRadius, 12)
  );
  const inner = ensureCW(
    createBodyCavityPoints(
      outerWidth - 2 * wallThickness,
      outerDepth - 2 * wallThickness,
      bossOffsetX,
      bossOffsetY,
      bossRadius,
      12
    )
  );

  // Slices a closed polygon by removing the straight edge matching `matchEdge(a, b)`
  // and capping the open ends with `cutStartPt` (after edge) and `cutEndPt` (before edge).
  const sliceAtStraightEdge = (
    loop: Vec2[],
    matchEdge: (a: Vec2, b: Vec2) => boolean,
    cutStartPt: Vec2,
    cutEndPt: Vec2
  ): Vec2[] => {
    const n = loop.length;
    const edgeIdx = loop.findIndex((p, i) => matchEdge(p, loop[(i + 1) % n]));
    if (edgeIdx === -1) {
      throw new Error(`createOpenWallRingPoints: failed to locate cut edge for ${openSide}`);
    }
    const ordered: Vec2[] = [];
    for (let k = 1; k <= n; k++) {
      ordered.push(loop[(edgeIdx + k) % n]);
    }
    return [cutStartPt, ...ordered, cutEndPt];
  };

  if (openSide === 'rear') {
    const outerArc = sliceAtStraightEdge(
      outer,
      (a, b) => Math.abs(a.y - hd) < 1e-2 && Math.abs(b.y - hd) < 1e-2 && a.x > b.x,
      { x: -panelHalfSpan, y: hd },
      { x: panelHalfSpan, y: hd }
    );
    const innerArc = sliceAtStraightEdge(
      inner,
      (a, b) => Math.abs(a.y - chD) < 1e-2 && Math.abs(b.y - chD) < 1e-2 && a.x < b.x,
      { x: panelHalfSpan, y: chD },
      { x: -panelHalfSpan, y: chD }
    );
    return ensureCCW([...outerArc, ...innerArc]);
  }

  if (openSide === 'right') {
    const outerArc = sliceAtStraightEdge(
      outer,
      (a, b) => Math.abs(a.x - hw) < 1e-2 && Math.abs(b.x - hw) < 1e-2 && a.y < b.y,
      { x: hw, y: panelHalfSpan },
      { x: hw, y: -panelHalfSpan }
    );
    const innerArc = sliceAtStraightEdge(
      inner,
      (a, b) => Math.abs(a.x - chW) < 1e-2 && Math.abs(b.x - chW) < 1e-2 && a.y > b.y,
      { x: chW, y: -panelHalfSpan },
      { x: chW, y: panelHalfSpan }
    );
    return ensureCCW([...outerArc, ...innerArc]);
  }

  // openSide === 'left'
  const outerArc = sliceAtStraightEdge(
    outer,
    (a, b) => Math.abs(a.x + hw) < 1e-2 && Math.abs(b.x + hw) < 1e-2 && a.y > b.y,
    { x: -hw, y: -panelHalfSpan },
    { x: -hw, y: panelHalfSpan }
  );
  const innerArc = sliceAtStraightEdge(
    inner,
    (a, b) => Math.abs(a.x + chW) < 1e-2 && Math.abs(b.x + chW) < 1e-2 && a.y < b.y,
    { x: -chW, y: panelHalfSpan },
    { x: -chW, y: -panelHalfSpan }
  );
  return ensureCCW([...outerArc, ...innerArc]);
}

/**
 * Extrudes a 2D (X, Y) wall panel with circular lateral sensor holes along Z in [zBack, zFront].
 * Produces a 100% closed, watertight manifold solid.
 */
export function buildZExtrudedWallPlate(
  outerXY: Vec2[],
  holesXY: Vec2[][],
  zBack: number,
  zFront: number
): THREE.BufferGeometry {
  const outerCCW = ensureCCW(outerXY);
  const holesCW = holesXY.map((h) => ensureCW(h));

  const outerVecs = outerCCW.map((p) => new THREE.Vector2(p.x, p.y));
  const holeVecs = holesCW.map((h) => h.map((p) => new THREE.Vector2(p.x, p.y)));
  const tris = THREE.ShapeUtils.triangulateShape(outerVecs, holeVecs);
  const allPts = [...outerCCW, ...holesCW.flat()];

  const positions: number[] = [];
  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  // Front cap at zFront (+Z normal)
  for (const [i0, i1, i2] of tris) {
    const a = allPts[i0], b = allPts[i1], c = allPts[i2];
    pushTri(a.x, a.y, zFront, b.x, b.y, zFront, c.x, c.y, zFront);
  }

  // Back cap at zBack (-Z normal)
  for (const [i0, i1, i2] of tris) {
    const a = allPts[i0], b = allPts[i1], c = allPts[i2];
    pushTri(a.x, a.y, zBack, c.x, c.y, zBack, b.x, b.y, zBack);
  }

  // Side walls (outer CCW + holes CW)
  const stitchLoop = (loop: Vec2[]) => {
    const n = loop.length;
    for (let i = 0; i < n; i++) {
      const p0 = loop[i];
      const p1 = loop[(i + 1) % n];
      pushTri(p0.x, p0.y, zBack, p1.x, p1.y, zBack, p1.x, p1.y, zFront);
      pushTri(p0.x, p0.y, zBack, p1.x, p1.y, zFront, p0.x, p0.y, zFront);
    }
  };

  stitchLoop(outerCCW);
  for (const hole of holesCW) {
    stitchLoop(hole);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
