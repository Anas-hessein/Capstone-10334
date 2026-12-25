import * as THREE from 'three';

export interface StlMeshInput {
  geometry: THREE.BufferGeometry;
  offsetY?: number;
  offsetX?: number;
  offsetZ?: number;
  /** Rotates 180° around X in local Three.js space (x, -y, -z), preserving outward winding. */
  flipUpsideDown?: boolean;
}

export interface SlicerPrintOptions {
  infillPercent?: number;   // 10, 15, or 25
  layerHeightMm?: number;   // 0.28, 0.24, or 0.20
}

export interface MeshIntegrityReport {
  triangleCount: number;
  boundsMm: {
    width: number;
    depth: number;
    height: number;
  };
  volumeCm3: number;
  estimatedMassGrams: number;
  estimatedPrintMinutes: number;
  boundaryEdgeCount: number;
  degenerateTriangleCount: number;
  isWatertight: boolean;
  hasPositiveVolume: boolean;
}

/**
 * Transforms a Three.js Y-up coordinate (x, y, z) with optional upside-down flip
 * and world offsets into CAD/Slicer Z-up coordinate: (x, -z, y).
 * Determinant is +1 (even with flipUpsideDown), preserving outward triangle winding.
 */
function toSlicerCoords(
  x: number,
  y: number,
  z: number,
  ox: number,
  oy: number,
  oz: number,
  flipUpsideDown = false
): [number, number, number] {
  const lx = x;
  const ly = flipUpsideDown ? -y : y;
  const lz = flipUpsideDown ? -z : z;
  const wx = lx + ox;
  const wy = ly + oy;
  const wz = lz + oz;
  return [wx, -wz, wy];
}

function collectTriangles(
  items: StlMeshInput[],
  seatOnBedZero = true
): {
  triangles: Float32Array; // 9 floats per tri: v0(3), v1(3), v2(3)
  normals: Float32Array;   // 3 floats per tri
  triangleCount: number;
} {
  let totalTris = 0;
  for (const item of items) {
    const pos = item.geometry.getAttribute('position');
    if (!pos) continue;
    const idx = item.geometry.getIndex();
    totalTris += idx ? idx.count / 3 : pos.count / 3;
  }

  const triangles = new Float32Array(totalTris * 9);
  const normals = new Float32Array(totalTris * 3);

  let minZ = Infinity;
  let triOffset = 0;

  for (const item of items) {
    const pos = item.geometry.getAttribute('position');
    if (!pos) continue;
    const idx = item.geometry.getIndex();
    const ox = item.offsetX ?? 0;
    const oy = item.offsetY ?? 0;
    const oz = item.offsetZ ?? 0;
    const flip = Boolean(item.flipUpsideDown);

    const count = idx ? idx.count : pos.count;
    for (let i = 0; i < count; i += 3) {
      const i0 = idx ? idx.getX(i) : i;
      const i1 = idx ? idx.getX(i + 1) : i + 1;
      const i2 = idx ? idx.getX(i + 2) : i + 2;

      const [ax, ay, az] = toSlicerCoords(
        pos.getX(i0),
        pos.getY(i0),
        pos.getZ(i0),
        ox,
        oy,
        oz,
        flip
      );
      const [bx, by, bz] = toSlicerCoords(
        pos.getX(i1),
        pos.getY(i1),
        pos.getZ(i1),
        ox,
        oy,
        oz,
        flip
      );
      const [cx, cy, cz] = toSlicerCoords(
        pos.getX(i2),
        pos.getY(i2),
        pos.getZ(i2),
        ox,
        oy,
        oz,
        flip
      );

      if (az < minZ) minZ = az;
      if (bz < minZ) minZ = bz;
      if (cz < minZ) minZ = cz;

      // Face normal = normalize((b - a) x (c - a))
      const ux = bx - ax;
      const uy = by - ay;
      const uz = bz - az;
      const vx = cx - ax;
      const vy = cy - ay;
      const vz = cz - az;

      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-12) {
        nx /= len;
        ny /= len;
        nz /= len;
      } else {
        nx = 0;
        ny = 0;
        nz = 1;
      }

      const base = triOffset * 9;
      triangles[base] = ax;
      triangles[base + 1] = ay;
      triangles[base + 2] = az;
      triangles[base + 3] = bx;
      triangles[base + 4] = by;
      triangles[base + 5] = bz;
      triangles[base + 6] = cx;
      triangles[base + 7] = cy;
      triangles[base + 8] = cz;

      const nBase = triOffset * 3;
      normals[nBase] = nx;
      normals[nBase + 1] = ny;
      normals[nBase + 2] = nz;

      triOffset++;
    }
  }

  // Seat lowest vertex at Z = 0.0 mm for direct slicer build-plate placement
  if (seatOnBedZero && Number.isFinite(minZ) && Math.abs(minZ) > 1e-6) {
    for (let i = 0; i < totalTris; i++) {
      const base = i * 9;
      triangles[base + 2] -= minZ;
      triangles[base + 5] -= minZ;
      triangles[base + 8] -= minZ;
    }
  }

  return { triangles, normals, triangleCount: totalTris };
}

/**
 * Generates a standard Binary .STL ArrayBuffer (Z-up, millimeters).
 */
export function exportToBinarySTL(
  items: StlMeshInput[],
  headerLabel = 'IoT Junction Box 90x90x45mm PLA CAD (mm, Z-up)',
  seatOnBedZero = true
): ArrayBuffer {
  const { triangles, normals, triangleCount } = collectTriangles(items, seatOnBedZero);
  const buffer = new ArrayBuffer(84 + triangleCount * 50);
  const view = new DataView(buffer);

  // 80-byte ASCII header
  const encoder = new TextEncoder();
  const headerBytes = encoder.encode(headerLabel.slice(0, 79));
  new Uint8Array(buffer, 0, 80).set(headerBytes);

  // Triangle count (uint32 little-endian)
  view.setUint32(80, triangleCount, true);

  let offset = 84;
  for (let i = 0; i < triangleCount; i++) {
    const nBase = i * 3;
    const vBase = i * 9;

    view.setFloat32(offset, normals[nBase], true);
    view.setFloat32(offset + 4, normals[nBase + 1], true);
    view.setFloat32(offset + 8, normals[nBase + 2], true);

    view.setFloat32(offset + 12, triangles[vBase], true);
    view.setFloat32(offset + 16, triangles[vBase + 1], true);
    view.setFloat32(offset + 20, triangles[vBase + 2], true);

    view.setFloat32(offset + 24, triangles[vBase + 3], true);
    view.setFloat32(offset + 28, triangles[vBase + 4], true);
    view.setFloat32(offset + 32, triangles[vBase + 5], true);

    view.setFloat32(offset + 36, triangles[vBase + 6], true);
    view.setFloat32(offset + 40, triangles[vBase + 7], true);
    view.setFloat32(offset + 44, triangles[vBase + 8], true);

    view.setUint16(offset + 48, 0, true);
    offset += 50;
  }

  return buffer;
}

/**
 * Generates a standard ASCII .STL string (Z-up, millimeters).
 */
export function exportToAsciiSTL(
  items: StlMeshInput[],
  solidName = 'iot_junction_box',
  seatOnBedZero = true
): string {
  const { triangles, normals, triangleCount } = collectTriangles(items, seatOnBedZero);
  const lines: string[] = [`solid ${solidName}`];

  for (let i = 0; i < triangleCount; i++) {
    const nBase = i * 3;
    const vBase = i * 9;
    lines.push(
      `  facet normal ${normals[nBase].toFixed(6)} ${normals[nBase + 1].toFixed(6)} ${normals[nBase + 2].toFixed(6)}`
    );
    lines.push('    outer loop');
    lines.push(
      `      vertex ${triangles[vBase].toFixed(5)} ${triangles[vBase + 1].toFixed(5)} ${triangles[vBase + 2].toFixed(5)}`
    );
    lines.push(
      `      vertex ${triangles[vBase + 3].toFixed(5)} ${triangles[vBase + 4].toFixed(5)} ${triangles[vBase + 5].toFixed(5)}`
    );
    lines.push(
      `      vertex ${triangles[vBase + 6].toFixed(5)} ${triangles[vBase + 7].toFixed(5)} ${triangles[vBase + 8].toFixed(5)}`
    );
    lines.push('    endloop');
    lines.push('  endfacet');
  }

  lines.push(`endsolid ${solidName}`);
  return lines.join('\n');
}

/**
 * Analyzes closed-manifold integrity, exact mm bounding box, signed volume, and PLA mass.
 */
export function analyzeMeshIntegrity(
  geometries: THREE.BufferGeometry[],
  slicerOpts: SlicerPrintOptions = {}
): MeshIntegrityReport {
  let triangleCount = 0;
  let signedVolumeMm3 = 0;
  let degenerateTriangleCount = 0;
  let boundaryEdgeCount = 0;

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  const q = (v: number) => Math.round(v * 1000);
  const vKey = (x: number, y: number, z: number) => `${q(x)},${q(y)},${q(z)}`;

  for (const geo of geometries) {
    const pos = geo.getAttribute('position');
    if (!pos) continue;
    const idx = geo.getIndex();
    const count = idx ? idx.count : pos.count;

    // Check manifold edges per shell (directed edge counts)
    const edgeCounts = new Map<string, number>();

    for (let i = 0; i < count; i += 3) {
      const i0 = idx ? idx.getX(i) : i;
      const i1 = idx ? idx.getX(i + 1) : i + 1;
      const i2 = idx ? idx.getX(i + 2) : i + 2;

      const ax = pos.getX(i0), ay = pos.getY(i0), az = pos.getZ(i0);
      const bx = pos.getX(i1), by = pos.getY(i1), bz = pos.getZ(i1);
      const cx = pos.getX(i2), cy = pos.getY(i2), cz = pos.getZ(i2);

      minX = Math.min(minX, ax, bx, cx);
      minY = Math.min(minY, ay, by, cy);
      minZ = Math.min(minZ, az, bz, cz);
      maxX = Math.max(maxX, ax, bx, cx);
      maxY = Math.max(maxY, ay, by, cy);
      maxZ = Math.max(maxZ, az, bz, cz);

      // Cross product area check
      const ux = bx - ax, uy = by - ay, uz = bz - az;
      const vx = cx - ax, vy = cy - ay, vz = cz - az;
      const crossX = uy * vz - uz * vy;
      const crossY = uz * vx - ux * vz;
      const crossZ = ux * vy - uy * vx;
      if (Math.hypot(crossX, crossY, crossZ) < 1e-9) {
        degenerateTriangleCount++;
      }

      // Signed volume contribution: (a · (b x c)) / 6
      const bcx = by * cz - bz * cy;
      const bcy = bz * cx - bx * cz;
      const bcz = bx * cy - by * cx;
      signedVolumeMm3 += (ax * bcx + ay * bcy + az * bcz) / 6;

      // Half-edge tracking
      const ka = vKey(ax, ay, az);
      const kb = vKey(bx, by, bz);
      const kc = vKey(cx, cy, cz);

      const addEdge = (u: string, v: string) => {
        const fwd = `${u}->${v}`;
        const rev = `${v}->${u}`;
        const revCount = edgeCounts.get(rev) ?? 0;
        if (revCount > 0) {
          edgeCounts.set(rev, revCount - 1);
        } else {
          edgeCounts.set(fwd, (edgeCounts.get(fwd) ?? 0) + 1);
        }
      };

      addEdge(ka, kb);
      addEdge(kb, kc);
      addEdge(kc, ka);

      triangleCount++;
    }

    for (const remaining of edgeCounts.values()) {
      boundaryEdgeCount += remaining;
    }
  }

  const volumeCm3 = Number((signedVolumeMm3 / 1000).toFixed(2));
  const infill = slicerOpts.infillPercent ?? 10;
  const layerH = slicerOpts.layerHeightMm ?? 0.28;
  // Effective density factor scales with slicer infill (0.64 at 10% -> 0.72 at 15% -> 0.80 at 25%)
  const effectiveFactor = 0.56 + (infill / 100) * 0.96;
  const effectiveVolumeCm3 = Math.max(0, volumeCm3) * effectiveFactor;
  const estimatedMassGrams = Number((effectiveVolumeCm3 * 1.24).toFixed(1));
  // Volumetric print flow scales with layer height (0.28mm ~ 18.5 cm3/hr, 0.24mm ~ 15.8 cm3/hr, 0.20mm ~ 13.2 cm3/hr)
  const flowCm3PerHour = 18.5 * (layerH / 0.28);
  const heightMm = Math.max(0, maxY - minY);
  const layers = Math.ceil(heightMm / layerH);
  const estimatedPrintMinutes = Math.round((effectiveVolumeCm3 / flowCm3PerHour) * 60 + layers * 0.22);

  return {
    triangleCount,
    boundsMm: {
      width: Number((maxX - minX).toFixed(2)),
      depth: Number((maxZ - minZ).toFixed(2)),
      height: Number((maxY - minY).toFixed(2)),
    },
    volumeCm3,
    estimatedMassGrams,
    estimatedPrintMinutes,
    boundaryEdgeCount,
    degenerateTriangleCount,
    isWatertight: boundaryEdgeCount === 0,
    hasPositiveVolume: signedVolumeMm3 > 0,
  };
}
