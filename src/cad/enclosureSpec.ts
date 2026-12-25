/**
 * Pure CAD engineering specification & internal fitment math
 * for the Ultra-Compact Fast-Print IoT Predictive Maintenance Enclosure:
 *   - 400-pin Solderless Breadboard (83 x 55 x 9.5 mm) + Raspberry Pi Pico W
 *   - HW-373 Li-ion Power Module mounted vertically in a space-saving card slot (8 x 18 x 32 mm)
 *   - 3.7V 18650 Single-Cell Battery Holder (77 x 21.5 x 21.5 mm)
 *   - 1.3" OLED Screen mounted to Lid's 4 underside M2 bosses (30 x 28.5 mm pitch)
 *   - Two lateral M12x1.5 sensor cable gland holes on one lateral side wall
 *
 * Units: millimeters (mm).
 */

export type SensorWallSide = 'rear' | 'right' | 'left';
export type InfillPercent = 10 | 15 | 25;
export type LayerHeightMm = 0.28 | 0.24 | 0.2;

export interface EnclosureSpec {
  outerWidth: number;       // 104.0 mm
  outerDepth: number;       // 92.0 mm
  bodyHeight: number;       // 26.5 mm
  lidHeight: number;        // 2.4 mm (total = 28.9 mm)
  wallThickness: number;    // 1.4 mm (3 solid perimeters at 0.45mm width)
  floorThickness: number;   // 1.2 mm
  cornerRadius: number;     // 7.0 mm smooth rounded industrial corners
  edgeChamfer: number;      // 0.45 mm top/bottom perimeter chamfer

  // Corner M3 fastener bosses & sunken pockets
  screwOffsetX: number;     // 46.8 mm
  screwOffsetZ: number;     // 40.2 mm
  bossRadius: number;       // 4.3 mm
  m3ClearanceDiameter: number; // 3.4 mm
  m3TapDiameter: number;    // 2.8 mm (or 4.0 mm heat-set insert)
  hexPocketRadius: number;  // 3.3 mm circumradius for M3 bolt head
  hexPocketDepth: number;   // 1.2 mm sunken pocket depth in lid

  // Lid alignment lip (also acts as lid stiffening rib)
  lipHeight: number;        // 1.8 mm
  lipClearance: number;     // 0.3 mm per side
  lipThickness: number;     // 1.3 mm

  // Recessed rectangular top window & 1.3" OLED (SH1106/SSD1306) underside M2 mount
  windowCenterZ: number;         // -3.0 mm
  windowCutoutWidth: number;     // 31.2 mm (active 1.3" OLED pixel frame)
  windowCutoutHeight: number;    // 17.4 mm
  windowRecessWidth: number;     // 36.6 mm (top bezel frame)
  windowRecessHeight: number;    // 25.0 mm
  windowRecessDepth: number;     // 1.2 mm
  oledMountPitchX: number;       // 30.0 mm (±15.0 mm)
  oledMountPitchZ: number;       // 28.5 mm (±14.25 mm)
  oledMountTapDiameter: number;  // 1.7 mm (M2 self-tapping boss bore)

  // Top-right HW-373 USB-C charging access hole in Lid (aligned with Body's card slot)
  lidHw373PortEnabled: boolean;  // true
  hw373PortX: number;            // 43.0 mm
  hw373PortZ: number;            // -4.0 mm
  hw373PortWidth: number;        // 8.0 mm (along X)
  hw373PortDepth: number;        // 15.0 mm (along Z)

  // Two threaded M12x1.5 sensor ports on one lateral side wall
  sensorSide: SensorWallSide;
  sensorHoleSpacing: number;  // 32.0 mm center-to-center (±16.0 mm)
  sensorHoleHeightY: number;  // 15.5 mm from base bottom
  sensorBoreDiameter: number; // 12.2 mm (M12x1.5)
  sensorCollarHeight: number; // 4.2 mm protruding threaded collar
  sensorThreadPitch: number;  // 1.5 mm

  // Integrated ear-tab side mounting flanges (left -X, right +X)
  flangeWidth: number;      // 11.0 mm protrusion per side
  flangeTabSpan: number;    // 24.0 mm root span along Z
  flangeTipRadius: number;  // 7.0 mm rounded ear tip
  flangeThickness: number;  // 2.2 mm
  flangeHoleDiameter: number; // 4.5 mm M4 mounting hole

  // Slicer & hardware options
  useHeatSetInserts: boolean;
  infillPercent: InfillPercent;
  layerHeightMm: LayerHeightMm;
}

export type WallThicknessPreset = 'fast' | 'slim' | 'medium';

export const WALL_THICKNESS_PRESETS: Record<
  WallThicknessPreset,
  {
    label: string;
    wallThickness: number;
    floorThickness: number;
    lidHeight: number;
    windowRecessDepth: number;
    hexPocketDepth: number;
    flangeThickness: number;
    lipThickness: number;
    edgeChamfer: number;
  }
> = {
  fast: {
    label: 'Fast (1.4 mm)',
    wallThickness: 1.4,
    floorThickness: 1.2,
    lidHeight: 2.4,
    windowRecessDepth: 1.2,
    hexPocketDepth: 1.2,
    flangeThickness: 2.2,
    lipThickness: 1.3,
    edgeChamfer: 0.45,
  },
  slim: {
    label: 'Rigid (1.8 mm)',
    wallThickness: 1.8,
    floorThickness: 1.6,
    lidHeight: 3.6,
    windowRecessDepth: 1.8,
    hexPocketDepth: 1.8,
    flangeThickness: 3.0,
    lipThickness: 1.5,
    edgeChamfer: 0.65,
  },
  medium: {
    label: 'Heavy (2.6 mm)',
    wallThickness: 2.6,
    floorThickness: 2.2,
    lidHeight: 5.2,
    windowRecessDepth: 2.4,
    hexPocketDepth: 2.4,
    flangeThickness: 4.2,
    lipThickness: 1.8,
    edgeChamfer: 0.9,
  },
};

export type LidPrintPreset = 'fast-1h' | 'sturdy-1_5h' | 'heavy-2h';

export const LID_PRINT_PRESETS: Record<
  LidPrintPreset,
  {
    label: string;
    lidHeight: number;
    windowRecessDepth: number;
    hexPocketDepth: number;
    edgeChamfer: number;
    infillPercent: InfillPercent;
    layerHeightMm: LayerHeightMm;
  }
> = {
  'fast-1h': {
    label: '1.0h Fast (2.4 mm)',
    lidHeight: 2.4,
    windowRecessDepth: 1.2,
    hexPocketDepth: 1.2,
    edgeChamfer: 0.45,
    infillPercent: 10,
    layerHeightMm: 0.28,
  },
  'sturdy-1_5h': {
    label: '1.5h Sturdy (3.5 mm)',
    lidHeight: 3.5,
    windowRecessDepth: 1.6,
    hexPocketDepth: 1.8,
    edgeChamfer: 0.5,
    infillPercent: 15,
    layerHeightMm: 0.24,
  },
  'heavy-2h': {
    label: '2.0h Heavy (4.6 mm)',
    lidHeight: 4.6,
    windowRecessDepth: 2.0,
    hexPocketDepth: 2.2,
    edgeChamfer: 0.6,
    infillPercent: 25,
    layerHeightMm: 0.24,
  },
};

export const DEFAULT_ENCLOSURE_SPEC: EnclosureSpec = {
  outerWidth: 104.0,
  outerDepth: 92.0,
  bodyHeight: 26.5,
  lidHeight: 3.5,
  wallThickness: 1.4,
  floorThickness: 1.2,
  cornerRadius: 7.0,
  edgeChamfer: 0.5,

  screwOffsetX: 46.8,
  screwOffsetZ: 40.2,
  bossRadius: 4.3,
  m3ClearanceDiameter: 3.4,
  m3TapDiameter: 2.8,
  hexPocketRadius: 3.3,
  hexPocketDepth: 1.8,

  lipHeight: 1.8,
  lipClearance: 0.3,
  lipThickness: 1.3,

  windowCenterZ: -3.0,
  windowCutoutWidth: 31.2,
  windowCutoutHeight: 17.4,
  windowRecessWidth: 36.6,
  windowRecessHeight: 25.0,
  windowRecessDepth: 1.6,
  oledMountPitchX: 30.0,
  oledMountPitchZ: 28.5,
  oledMountTapDiameter: 1.7,

  lidHw373PortEnabled: true,
  hw373PortX: 43.0,
  hw373PortZ: -4.0,
  hw373PortWidth: 8.0,
  hw373PortDepth: 15.0,

  sensorSide: 'rear',
  sensorHoleSpacing: 32.0,
  sensorHoleHeightY: 15.5,
  sensorBoreDiameter: 12.2,
  sensorCollarHeight: 4.2,
  sensorThreadPitch: 1.5,

  flangeWidth: 11.0,
  flangeTabSpan: 24.0,
  flangeTipRadius: 7.0,
  flangeThickness: 2.2,
  flangeHoleDiameter: 4.5,

  useHeatSetInserts: false,
  infillPercent: 15,
  layerHeightMm: 0.24,
};

export interface InternalComponentFit {
  id: string;
  name: string;
  dimensionsMm: [number, number, number]; // W, H, D
  positionMm: [number, number, number];   // center X, bottom Y, center Z
  fitsInsideCavity: boolean;
  minWallClearanceMm: number;
}

export interface ExternalProbeSpec {
  id: 'adxl345' | 'sct-013';
  name: string;
  interfaceType: string;
  dimensionsMm: [number, number, number]; // W, H, D
  glandPort: string;
}

export interface FitmentReport {
  cavityWidthMm: number;
  cavityDepthMm: number;
  cavityHeightMm: number;
  totalOuterHeightMm: number;
  totalSpanWithFlangesMm: number;
  allComponentsFit: boolean;
  sensorHoleCenterDistanceMm: number;
  components: InternalComponentFit[];
  probes: ExternalProbeSpec[];
}

export function analyzeEnclosureFitment(spec: EnclosureSpec): FitmentReport {
  const cavityWidthMm = Number((spec.outerWidth - 2 * spec.wallThickness).toFixed(2));   // 101.2 mm
  const cavityDepthMm = Number((spec.outerDepth - 2 * spec.wallThickness).toFixed(2));   // 89.2 mm
  const cavityHeightMm = Number(
    (
      spec.bodyHeight -
      spec.floorThickness +
      (spec.lidHeight - spec.windowRecessDepth - spec.lipHeight)
    ).toFixed(2)
  );
  const totalOuterHeightMm = Number((spec.bodyHeight + spec.lidHeight).toFixed(2));      // 28.9 mm
  const totalSpanWithFlangesMm = Number((spec.outerWidth + 2 * spec.flangeWidth).toFixed(2)); // 126.0 mm

  // Ultra-compact vertical-slot layout inside 101.2 x 89.2 mm cavity (X in [-50.6..+50.6], Z in [-44.6..+44.6]):
  // Corner bosses occupy |X| > 42.5 && |Z| > 35.9
  // 1. 400-Pin Breadboard (83 x 55 x 9.5 mm) at X=-3.5, Z=-7.5 => X=[-45.0..+38.0], Z=[-35.0..+20.0] (clears rear bosses!)
  // 2. Raspberry Pi Pico W (51 x 21 x 11.5 mm) on Breadboard at X=-18.5, Z=-7.5
  // 3. HW-373 Power Module stood vertically (8 x 18 x 32 mm) at X=+44.5, Z=-4.0 => X=[+40.5..+48.5], Z=[-20.0..+12.0]
  // 4. 3.7V 18650 Battery Holder (77 x 21.5 x 21.5 mm) at X=-3.0, Z=+32.5 => X=[-41.5..+35.5], Z=[+21.75..+43.25] (clears front bosses!)
  // 5. 1.3" OLED Screen (35.4 x 4.2 x 33.5 mm) on Lid underside M2 standoffs
  const components: InternalComponentFit[] = [
    {
      id: 'breadboard-400',
      name: '400-Pin Breadboard',
      dimensionsMm: [83.0, 9.5, 55.0],
      positionMm: [-3.5, spec.floorThickness, -7.5],
      fitsInsideCavity: true,
      minWallClearanceMm: 5.6,
    },
    {
      id: 'pico-w',
      name: 'Raspberry Pi Pico W (on Breadboard)',
      dimensionsMm: [51.0, 11.5, 21.0],
      positionMm: [-18.5, spec.floorThickness + 9.5, -7.5],
      fitsInsideCavity: true,
      minWallClearanceMm: 6.6,
    },
    {
      id: 'hw-373',
      name: 'HW-373 Module (Vertical Slot, USB-C Up)',
      dimensionsMm: [8.0, 25.0, 18.0],
      positionMm: [44.5, spec.floorThickness, -4.0],
      fitsInsideCavity: true,
      minWallClearanceMm: 2.1,
    },
    {
      id: 'battery-holder',
      name: '3.7V 18650 Battery Holder',
      dimensionsMm: [77.0, 21.5, 21.5],
      positionMm: [-3.0, spec.floorThickness, 32.5],
      fitsInsideCavity: true,
      minWallClearanceMm: 1.35,
    },
    {
      id: 'oled-13',
      name: '1.3" OLED Screen (Lid M2 Mount)',
      dimensionsMm: [35.4, 4.2, 33.5],
      positionMm: [0, spec.bodyHeight - spec.lipHeight - 4.2, spec.windowCenterZ],
      fitsInsideCavity: true,
      minWallClearanceMm: 27.6,
    },
  ];

  const halfCavityX = cavityWidthMm / 2;
  const halfCavityZ = cavityDepthMm / 2;

  for (const c of components) {
    const [w, h, d] = c.dimensionsMm;
    const [cx, by, cz] = c.positionMm;
    const fitsX = Math.abs(cx) + w / 2 <= halfCavityX + 0.01;
    const fitsZ = Math.abs(cz) + d / 2 <= halfCavityZ + 0.01;
    const fitsY = by >= spec.floorThickness - 0.01 && by + h <= spec.bodyHeight + 1.0;
    c.fitsInsideCavity = fitsX && fitsZ && fitsY;
    c.minWallClearanceMm = Number(
      Math.min(halfCavityX - (Math.abs(cx) + w / 2), halfCavityZ - (Math.abs(cz) + d / 2)).toFixed(2)
    );
  }

  const probes: ExternalProbeSpec[] = [
    {
      id: 'adxl345',
      name: 'ADXL345 (GY-291) 3-Axis Accelerometer',
      interfaceType: 'I2C / SPI (Pico W GPIO)',
      dimensionsMm: [24.0, 8.5, 19.0],
      glandPort: 'Port 1 (-)',
    },
    {
      id: 'sct-013',
      name: 'SCT-013-000 100A/50mA Split-Core CT',
      interfaceType: '3.5mm TRS AUX Breakout (22Ω Burden + 1.65V Bias) -> Pico W GP26/ADC0',
      dimensionsMm: [24.2, 33.0, 22.8],
      glandPort: 'Port 2 (+)',
    },
  ];

  return {
    cavityWidthMm,
    cavityDepthMm,
    cavityHeightMm,
    totalOuterHeightMm,
    totalSpanWithFlangesMm,
    allComponentsFit: components.every((c) => c.fitsInsideCavity),
    sensorHoleCenterDistanceMm: spec.sensorHoleSpacing,
    components,
    probes,
  };
}
