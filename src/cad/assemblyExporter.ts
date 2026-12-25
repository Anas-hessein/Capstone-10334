import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { BuiltEnclosureParts } from './enclosureBuilder';
import { EnclosureSpec } from './enclosureSpec';
import { buildHardwareMockup } from './hardwareMockup';
import { FINISH_PRESETS, FinishId } from './materials';
import { StlMeshInput } from './stlExporter';

export interface FullAssemblyGroupHandle {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  lidGroup: THREE.Group;
  dispose: () => void;
}

export interface FullAssemblyStlCollection {
  items: StlMeshInput[];
  meshCount: number;
  triangleCount: number;
  dispose: () => void;
}

export interface FullGlbExportResult {
  buffer: ArrayBuffer;
  meshCount: number;
  triangleCount: number;
}

/**
 * Builds a complete, named Three.js assembly group containing the PLA enclosure
 * Body & Lid plus all internal electronics (400-pin breadboard, Pico W,
 * 3.5mm AUX breakout & conditioning passives, HW-373, 18650 holder & cell,
 * wiring, ADXL345 & SCT-013 probes, 1.3" OLED display, and M3 corner bolts).
 */
export function buildFullAssemblyGroup(params: {
  spec: EnclosureSpec;
  builtParts: BuiltEnclosureParts;
  finishId?: FinishId;
  explodedFactor?: number;
  maxAnisotropy?: number;
}): FullAssemblyGroupHandle {
  const {
    spec,
    builtParts,
    finishId = 'slate-industrial',
    explodedFactor = 0,
    maxAnisotropy = 4,
  } = params;

  const preset =
    FINISH_PRESETS.find((f) => f.id === finishId) ?? FINISH_PRESETS[0];

  const bodyMat = new THREE.MeshStandardMaterial({
    name: `PLA_Body_${preset.id}`,
    color: preset.color,
    roughness: preset.roughness,
    metalness: preset.metalness,
  });

  const lidMat = new THREE.MeshStandardMaterial({
    name: `PLA_Lid_${preset.id}`,
    color: preset.lidColor ?? preset.color,
    roughness: preset.roughness,
    metalness: preset.metalness,
  });

  // Pass isSoftwareGl=true so windowGlass exports with standard alpha blending
  // instead of transmission, keeping the 1.3" OLED clearly visible across all GLB viewers.
  const hardware = buildHardwareMockup(spec, maxAnisotropy, true);

  const root = new THREE.Group();
  root.name = 'IoT_Junction_Box_Full_Assembly';

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'Body_Assembly';
  const bodyMesh = new THREE.Mesh(builtParts.bodyGeometry, bodyMat);
  bodyMesh.name = 'Enclosure_Body';
  bodyGroup.add(bodyMesh, hardware.internalsGroup);

  const lidGroup = new THREE.Group();
  lidGroup.name = 'Lid_Assembly';
  lidGroup.position.set(0, spec.bodyHeight + explodedFactor * 52, 0);
  const lidMesh = new THREE.Mesh(builtParts.lidGeometry, lidMat);
  lidMesh.name = 'Enclosure_Lid';
  lidGroup.add(lidMesh, hardware.lidHardwareGroup);

  root.add(bodyGroup, lidGroup);
  root.updateMatrixWorld(true);

  return {
    root,
    bodyGroup,
    lidGroup,
    dispose: () => {
      bodyMat.dispose();
      lidMat.dispose();
      hardware.dispose();
    },
  };
}

function countGeometryTriangles(geo: THREE.BufferGeometry): number {
  const pos = geo.getAttribute('position');
  if (!pos) return 0;
  const idx = geo.getIndex();
  return idx ? idx.count / 3 : pos.count / 3;
}

/**
 * Collects world-transformed BufferGeometries for every solid mesh in the full
 * assembly (Body + Lid + all internal components & external probes) so STL export
 * preserves exact 3D placement and orientation.
 */
export function collectFullAssemblyStlInputs(params: {
  spec: EnclosureSpec;
  builtParts: BuiltEnclosureParts;
  explodedFactor?: number;
}): FullAssemblyStlCollection {
  const assembly = buildFullAssemblyGroup({
    spec: params.spec,
    builtParts: params.builtParts,
    explodedFactor: params.explodedFactor ?? 0,
    maxAnisotropy: 1,
  });

  const clonedGeometries: THREE.BufferGeometry[] = [];
  const items: StlMeshInput[] = [];
  let triangleCount = 0;

  assembly.root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData.stlExclude === true) return;
    const worldGeo = obj.geometry.clone();
    worldGeo.applyMatrix4(obj.matrixWorld);
    clonedGeometries.push(worldGeo);
    items.push({ geometry: worldGeo });
    triangleCount += countGeometryTriangles(worldGeo);
  });

  return {
    items,
    meshCount: items.length,
    triangleCount,
    dispose: () => {
      clonedGeometries.forEach((g) => g.dispose());
      assembly.dispose();
    },
  };
}

/**
 * Exports the entire 3D model (enclosure + all internal electronics, textures,
 * colors, wires, OLED, and external sensor probes) as a single Binary glTF (.GLB).
 */
export async function exportFullAssemblyToGLB(params: {
  spec: EnclosureSpec;
  builtParts: BuiltEnclosureParts;
  finishId: FinishId;
  explodedFactor: number;
  maxAnisotropy?: number;
}): Promise<FullGlbExportResult> {
  const assembly = buildFullAssemblyGroup({
    spec: params.spec,
    builtParts: params.builtParts,
    finishId: params.finishId,
    explodedFactor: params.explodedFactor,
    maxAnisotropy: params.maxAnisotropy ?? 4,
  });

  let meshCount = 0;
  let triangleCount = 0;
  assembly.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount++;
      triangleCount += countGeometryTriangles(obj.geometry);
    }
  });

  try {
    const exporter = new GLTFExporter();
    const result = await exporter.parseAsync(assembly.root, {
      binary: true,
      onlyVisible: true,
    });

    if (!(result instanceof ArrayBuffer)) {
      throw new Error('Expected binary GLB ArrayBuffer from GLTFExporter');
    }

    return {
      buffer: result,
      meshCount,
      triangleCount,
    };
  } finally {
    assembly.dispose();
  }
}
