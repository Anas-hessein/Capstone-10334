/**
 * Pure electrical netlist, pin mapping, and SCT-013 3.5mm AUX signal conditioning math
 * for the IoT Predictive Maintenance Enclosure:
 *   - 3.7V 18650 Li-ion Cell Holder
 *   - HW-373 Charger + 5V Boost Module
 *   - Raspberry Pi Pico W (RP2040, on 400-Pin Breadboard)
 *   - 1.3" I2C OLED Display (SH1106/SSD1306, addr 0x3C)
 *   - ADXL345 (GY-291) 3-Axis Accelerometer Probe (addr 0x53, M12 Port 1)
 *   - SCT-013-000 (100A/50mA) CT Probe -> 3.5mm TRS AUX Breakout + Burden/Bias Circuit (M12 Port 2)
 */

export type NetCategory = 'power' | 'ground' | 'i2c' | 'analog';

export interface SchematicPin {
  id: string;
  label: string;
  side: 'left' | 'right' | 'top' | 'bottom';
  offsetRatio: number; // 0..1 along that edge
}

export interface SchematicComponentNode {
  id:
    | 'battery-18650'
    | 'hw-373'
    | 'pico-w'
    | 'oled-13'
    | 'adxl345'
    | 'sct-013'
    | 'aux-breakout';
  title: string;
  subtitle: string;
  locationNote: string;
  x: number;
  y: number;
  width: number;
  height: number;
  accentColor: string;
  pins: SchematicPin[];
}

export interface SchematicNet {
  id: string;
  name: string;
  category: NetCategory;
  color: string;
  from: { componentId: SchematicComponentNode['id']; pinId: string };
  to: { componentId: SchematicComponentNode['id']; pinId: string };
  waypoints: [number, number][];
  note: string;
}

export const SCT013_CONDITIONING_SPECS = {
  ctRatio: '100A : 50mA RMS (2000:1)',
  auxPinout: 'Tip (T) = CT+ -> ADC0 · Ring (R) = NC · Sleeve (S) = CT- -> 1.65V Bias',
  burdenResistorsOhms: 22,
  biasDividerOhms: 10000,
  filterCapUf: 10,
  vBiasVolts: 1.65,
  peakSwingVolts: 1.56, // 50mA * sqrt(2) * 22 ohm = 1.556V
  adcMinVolts: 0.09,
  adcMaxVolts: 3.21,
};

export const SCHEMATIC_COMPONENTS: SchematicComponentNode[] = [
  {
    id: 'battery-18650',
    title: '3.7V 18650 Li-Ion',
    subtitle: 'Single-Cell Holder (3.0–4.2V)',
    locationNote: 'Front Body Bay (Z=+32.5mm)',
    x: 42,
    y: 72,
    width: 188,
    height: 112,
    accentColor: '#3b82f6',
    pins: [
      { id: 'bat-pos', label: 'BAT+', side: 'right', offsetRatio: 0.34 },
      { id: 'bat-neg', label: 'BAT-', side: 'right', offsetRatio: 0.72 },
    ],
  },
  {
    id: 'hw-373',
    title: 'HW-373 Charger/Boost',
    subtitle: 'TP4056 + 5V Step-Up (Vertical Slot)',
    locationNote: 'Right Body Card Slot (X=+44.5mm)',
    x: 286,
    y: 58,
    width: 204,
    height: 138,
    accentColor: '#6366f1',
    pins: [
      { id: 'b-pos', label: 'B+', side: 'left', offsetRatio: 0.32 },
      { id: 'b-neg', label: 'B-', side: 'left', offsetRatio: 0.7 },
      { id: 'out-pos', label: 'OUT+ (5V)', side: 'right', offsetRatio: 0.32 },
      { id: 'out-neg', label: 'OUT- (GND)', side: 'right', offsetRatio: 0.7 },
    ],
  },
  {
    id: 'pico-w',
    title: 'Raspberry Pi Pico W',
    subtitle: 'RP2040 + Wi-Fi (on 400-Pin Breadboard)',
    locationNote: 'Center Breadboard (X=-18.5mm)',
    x: 560,
    y: 52,
    width: 244,
    height: 296,
    accentColor: '#10b981',
    pins: [
      { id: 'vsys', label: 'P39 · VSYS', side: 'left', offsetRatio: 0.16 },
      { id: 'gnd-in', label: 'P38 · GND', side: 'left', offsetRatio: 0.32 },
      { id: 'v33', label: 'P36 · 3V3 OUT', side: 'left', offsetRatio: 0.5 },
      { id: 'gp4-sda', label: 'P6 · GP4 (SDA)', side: 'left', offsetRatio: 0.68 },
      { id: 'gp5-scl', label: 'P7 · GP5 (SCL)', side: 'left', offsetRatio: 0.84 },
      { id: 'v33-r', label: '3V3 RAIL', side: 'right', offsetRatio: 0.28 },
      { id: 'gnd-r', label: 'GND RAIL', side: 'right', offsetRatio: 0.52 },
      { id: 'gp26-adc0', label: 'P31 · GP26 (ADC0)', side: 'right', offsetRatio: 0.78 },
    ],
  },
  {
    id: 'oled-13',
    title: '1.3" OLED Display',
    subtitle: 'SH1106 / SSD1306 · I2C 0x3C',
    locationNote: 'Lid Underside M2 Standoffs',
    x: 42,
    y: 252,
    width: 206,
    height: 158,
    accentColor: '#0ea5e9',
    pins: [
      { id: 'vcc', label: 'VCC (3.3V)', side: 'right', offsetRatio: 0.34 },
      { id: 'gnd', label: 'GND', side: 'right', offsetRatio: 0.52 },
      { id: 'scl', label: 'SCL', side: 'right', offsetRatio: 0.7 },
      { id: 'sda', label: 'SDA', side: 'right', offsetRatio: 0.86 },
    ],
  },
  {
    id: 'adxl345',
    title: 'ADXL345 (GY-291)',
    subtitle: '3-Axis Accelerometer · I2C 0x53',
    locationNote: 'External Probe 1 · M12 Gland Port 1',
    x: 42,
    y: 440,
    width: 224,
    height: 188,
    accentColor: '#2563eb',
    pins: [
      { id: 'vcc', label: 'VCC (3.3V)', side: 'right', offsetRatio: 0.27 },
      { id: 'cs', label: 'CS (->3V3)', side: 'right', offsetRatio: 0.4 },
      { id: 'gnd', label: 'GND', side: 'right', offsetRatio: 0.53 },
      { id: 'sdo', label: 'SDO (->GND)', side: 'right', offsetRatio: 0.66 },
      { id: 'scl', label: 'SCL', side: 'right', offsetRatio: 0.79 },
      { id: 'sda', label: 'SDA', side: 'right', offsetRatio: 0.91 },
    ],
  },
  {
    id: 'aux-breakout',
    title: '3.5mm TRS AUX Breakout',
    subtitle: 'PJ-320A + 22Ω Burden & 1.65V Bias',
    locationNote: 'Breadboard Right Bay (X=+22.5mm)',
    x: 842,
    y: 416,
    width: 244,
    height: 210,
    accentColor: '#f59e0b',
    pins: [
      { id: 'v33', label: '+3.3V (R1)', side: 'top', offsetRatio: 0.18 },
      { id: 'gnd', label: 'GND (R2/C1)', side: 'top', offsetRatio: 0.5 },
      { id: 'adc-out', label: 'ADC OUT', side: 'top', offsetRatio: 0.84 },
      { id: 'tip', label: 'TIP (T)', side: 'left', offsetRatio: 0.36 },
      { id: 'ring', label: 'RING (R) NC', side: 'left', offsetRatio: 0.58 },
      { id: 'sleeve', label: 'SLEEVE (S)', side: 'left', offsetRatio: 0.8 },
    ],
  },
  {
    id: 'sct-013',
    title: 'SCT-013-000 CT Clamp',
    subtitle: '100A / 50mA · 3.5mm Male AUX Plug',
    locationNote: 'External Probe 2 · M12 Gland Port 2',
    x: 454,
    y: 446,
    width: 256,
    height: 172,
    accentColor: '#1d4ed8',
    pins: [
      { id: 'plug-tip', label: '3.5mm TIP (CT+)', side: 'right', offsetRatio: 0.34 },
      { id: 'plug-ring', label: '3.5mm RING (NC)', side: 'right', offsetRatio: 0.58 },
      { id: 'plug-sleeve', label: '3.5mm SLEEVE (CT-)', side: 'right', offsetRatio: 0.82 },
    ],
  },
];

export function getPinAnchor(
  node: SchematicComponentNode,
  pinId: string
): [number, number] {
  const pin = node.pins.find((p) => p.id === pinId);
  if (!pin) {
    return [node.x + node.width / 2, node.y + node.height / 2];
  }
  if (pin.side === 'left') {
    return [node.x, node.y + node.height * pin.offsetRatio];
  }
  if (pin.side === 'right') {
    return [node.x + node.width, node.y + node.height * pin.offsetRatio];
  }
  if (pin.side === 'top') {
    return [node.x + node.width * pin.offsetRatio, node.y];
  }
  return [node.x + node.width * pin.offsetRatio, node.y + node.height];
}

function nodeById(id: SchematicComponentNode['id']): SchematicComponentNode {
  const found = SCHEMATIC_COMPONENTS.find((c) => c.id === id);
  if (!found) throw new Error(`Missing schematic node ${id}`);
  return found;
}

function buildOrthogonalPath(
  from: [number, number],
  to: [number, number],
  midXs: number[],
  midYs: number[] = []
): [number, number][] {
  if (midYs.length > 0) {
    return [from, [from[0], midYs[0]], [to[0], midYs[0]], to];
  }
  if (midXs.length === 1) {
    return [from, [midXs[0], from[1]], [midXs[0], to[1]], to];
  }
  return [from, to];
}

const p = (id: SchematicComponentNode['id'], pinId: string): [number, number] =>
  getPinAnchor(nodeById(id), pinId);

export const SCHEMATIC_NETS: SchematicNet[] = [
  // 1. Battery -> HW-373
  {
    id: 'net-bat-pos',
    name: 'VBAT+ (3.7V)',
    category: 'power',
    color: '#ef4444',
    from: { componentId: 'battery-18650', pinId: 'bat-pos' },
    to: { componentId: 'hw-373', pinId: 'b-pos' },
    waypoints: buildOrthogonalPath(p('battery-18650', 'bat-pos'), p('hw-373', 'b-pos'), [258]),
    note: '18650 cell positive terminal to HW-373 B+ pad (22 AWG)',
  },
  {
    id: 'net-bat-neg',
    name: 'VBAT- (GND)',
    category: 'ground',
    color: '#94a3b8',
    from: { componentId: 'battery-18650', pinId: 'bat-neg' },
    to: { componentId: 'hw-373', pinId: 'b-neg' },
    waypoints: buildOrthogonalPath(p('battery-18650', 'bat-neg'), p('hw-373', 'b-neg'), [258]),
    note: '18650 cell negative terminal to HW-373 B- pad (22 AWG)',
  },

  // 2. HW-373 -> Pico W Power & Ground
  {
    id: 'net-5v-vsys',
    name: '+5V Boost -> VSYS',
    category: 'power',
    color: '#ef4444',
    from: { componentId: 'hw-373', pinId: 'out-pos' },
    to: { componentId: 'pico-w', pinId: 'vsys' },
    waypoints: buildOrthogonalPath(p('hw-373', 'out-pos'), p('pico-w', 'vsys'), [522]),
    note: 'HW-373 5V regulated output feeds Pico W Pin 39 VSYS (RT6150B input)',
  },
  {
    id: 'net-hw-gnd',
    name: 'Common GND Bus',
    category: 'ground',
    color: '#94a3b8',
    from: { componentId: 'hw-373', pinId: 'out-neg' },
    to: { componentId: 'pico-w', pinId: 'gnd-in' },
    waypoints: buildOrthogonalPath(p('hw-373', 'out-neg'), p('pico-w', 'gnd-in'), [522]),
    note: 'Ties HW-373 OUT- to Breadboard GND rail and Pico W Pin 38',
  },

  // 3. Pico W +3.3V & GND -> OLED & ADXL345
  {
    id: 'net-3v3-oled',
    name: '+3.3V -> OLED VCC',
    category: 'power',
    color: '#f59e0b',
    from: { componentId: 'pico-w', pinId: 'v33' },
    to: { componentId: 'oled-13', pinId: 'vcc' },
    waypoints: buildOrthogonalPath(p('pico-w', 'v33'), p('oled-13', 'vcc'), [428]),
    note: 'Pico W regulated 3.3V powers 1.3" OLED via breadboard +3V3 rail',
  },
  {
    id: 'net-gnd-oled',
    name: 'GND -> OLED GND',
    category: 'ground',
    color: '#94a3b8',
    from: { componentId: 'pico-w', pinId: 'gnd-in' },
    to: { componentId: 'oled-13', pinId: 'gnd' },
    waypoints: [
      p('pico-w', 'gnd-in'),
      [522, p('pico-w', 'gnd-in')[1]],
      [522, 222],
      [396, 222],
      [396, p('oled-13', 'gnd')[1]],
      p('oled-13', 'gnd'),
    ],
    note: 'Breadboard GND rail to OLED GND pin',
  },
  {
    id: 'net-3v3-adxl',
    name: '+3.3V -> ADXL345 VCC & CS',
    category: 'power',
    color: '#f59e0b',
    from: { componentId: 'pico-w', pinId: 'v33' },
    to: { componentId: 'adxl345', pinId: 'vcc' },
    waypoints: buildOrthogonalPath(p('pico-w', 'v33'), p('adxl345', 'vcc'), [428]),
    note: '3.3V logic power to ADXL345 VCC and CS pin (CS=HIGH enables I2C)',
  },
  {
    id: 'net-3v3-adxl-cs',
    name: '+3.3V -> ADXL345 CS (I2C Mode)',
    category: 'power',
    color: '#f59e0b',
    from: { componentId: 'pico-w', pinId: 'v33' },
    to: { componentId: 'adxl345', pinId: 'cs' },
    waypoints: buildOrthogonalPath(p('pico-w', 'v33'), p('adxl345', 'cs'), [428]),
    note: 'Pulls ADXL345 CS pin to 3.3V so module stays in I2C bus mode',
  },
  {
    id: 'net-gnd-adxl',
    name: 'GND -> ADXL345 GND & SDO',
    category: 'ground',
    color: '#94a3b8',
    from: { componentId: 'pico-w', pinId: 'gnd-in' },
    to: { componentId: 'adxl345', pinId: 'gnd' },
    waypoints: [
      p('pico-w', 'gnd-in'),
      [522, p('pico-w', 'gnd-in')[1]],
      [522, 222],
      [396, 222],
      [396, p('adxl345', 'gnd')[1]],
      p('adxl345', 'gnd'),
    ],
    note: 'Common ground through M12 Port 1 shielded cable',
  },
  {
    id: 'net-gnd-adxl-sdo',
    name: 'GND -> ADXL345 SDO (0x53)',
    category: 'ground',
    color: '#94a3b8',
    from: { componentId: 'pico-w', pinId: 'gnd-in' },
    to: { componentId: 'adxl345', pinId: 'sdo' },
    waypoints: [
      p('pico-w', 'gnd-in'),
      [522, p('pico-w', 'gnd-in')[1]],
      [522, 222],
      [396, 222],
      [396, p('adxl345', 'sdo')[1]],
      p('adxl345', 'sdo'),
    ],
    note: 'Pulling SDO LOW locks ADXL345 I2C address to 0x53',
  },

  // 4. Shared I2C0 Bus (GP4 SDA, GP5 SCL)
  {
    id: 'net-i2c-sda-oled',
    name: 'I2C0 SDA (GP4) -> OLED',
    category: 'i2c',
    color: '#38bdf8',
    from: { componentId: 'pico-w', pinId: 'gp4-sda' },
    to: { componentId: 'oled-13', pinId: 'sda' },
    waypoints: buildOrthogonalPath(p('pico-w', 'gp4-sda'), p('oled-13', 'sda'), [354]),
    note: 'Shared I2C0 Data line (GP4) to 1.3" OLED (0x3C)',
  },
  {
    id: 'net-i2c-scl-oled',
    name: 'I2C0 SCL (GP5) -> OLED',
    category: 'i2c',
    color: '#818cf8',
    from: { componentId: 'pico-w', pinId: 'gp5-scl' },
    to: { componentId: 'oled-13', pinId: 'scl' },
    waypoints: buildOrthogonalPath(p('pico-w', 'gp5-scl'), p('oled-13', 'scl'), [324]),
    note: 'Shared I2C0 Clock line (GP5) to 1.3" OLED (0x3C)',
  },
  {
    id: 'net-i2c-sda-adxl',
    name: 'I2C0 SDA (GP4) -> ADXL345',
    category: 'i2c',
    color: '#38bdf8',
    from: { componentId: 'pico-w', pinId: 'gp4-sda' },
    to: { componentId: 'adxl345', pinId: 'sda' },
    waypoints: buildOrthogonalPath(p('pico-w', 'gp4-sda'), p('adxl345', 'sda'), [354]),
    note: 'Shared I2C0 Data line (GP4) via M12 Port 1 to ADXL345 (0x53)',
  },
  {
    id: 'net-i2c-scl-adxl',
    name: 'I2C0 SCL (GP5) -> ADXL345',
    category: 'i2c',
    color: '#818cf8',
    from: { componentId: 'pico-w', pinId: 'gp5-scl' },
    to: { componentId: 'adxl345', pinId: 'scl' },
    waypoints: buildOrthogonalPath(p('pico-w', 'gp5-scl'), p('adxl345', 'scl'), [324]),
    note: 'Shared I2C0 Clock line (GP5) via M12 Port 1 to ADXL345 (0x53)',
  },

  // 5. Pico W <-> 3.5mm TRS AUX Breakout Conditioning Circuit
  {
    id: 'net-3v3-aux-bias',
    name: '+3.3V -> R1 Bias Divider',
    category: 'power',
    color: '#f59e0b',
    from: { componentId: 'pico-w', pinId: 'v33-r' },
    to: { componentId: 'aux-breakout', pinId: 'v33' },
    waypoints: [
      p('pico-w', 'v33-r'),
      [p('aux-breakout', 'v33')[0], p('pico-w', 'v33-r')[1]],
      p('aux-breakout', 'v33'),
    ],
    note: 'Feeds top of R1 (10 kΩ) to create 1.65V mid-rail DC bias',
  },
  {
    id: 'net-gnd-aux-bias',
    name: 'GND -> R2 Bias & 10µF Cap',
    category: 'ground',
    color: '#94a3b8',
    from: { componentId: 'pico-w', pinId: 'gnd-r' },
    to: { componentId: 'aux-breakout', pinId: 'gnd' },
    waypoints: [
      p('pico-w', 'gnd-r'),
      [p('aux-breakout', 'gnd')[0], p('pico-w', 'gnd-r')[1]],
      p('aux-breakout', 'gnd'),
    ],
    note: 'Feeds bottom of R2 (10 kΩ) and 10 µF bias smoothing capacitor',
  },
  {
    id: 'net-adc0-aux',
    name: '3.5mm AUX Tip (22Ω) -> GP26 ADC0',
    category: 'analog',
    color: '#10b981',
    from: { componentId: 'aux-breakout', pinId: 'adc-out' },
    to: { componentId: 'pico-w', pinId: 'gp26-adc0' },
    waypoints: [
      p('aux-breakout', 'adc-out'),
      [p('aux-breakout', 'adc-out')[0], p('pico-w', 'gp26-adc0')[1]],
      p('pico-w', 'gp26-adc0'),
    ],
    note: 'Biased AC current waveform (0.09V–3.21V at 100A RMS) into Pico W ADC0',
  },

  // 6. SCT-013-000 3.5mm Male TRS Plug <-> 3.5mm AUX Breakout Jack
  {
    id: 'net-sct-tip',
    name: 'SCT-013 CT+ (3.5mm Tip)',
    category: 'analog',
    color: '#10b981',
    from: { componentId: 'sct-013', pinId: 'plug-tip' },
    to: { componentId: 'aux-breakout', pinId: 'tip' },
    waypoints: buildOrthogonalPath(p('sct-013', 'plug-tip'), p('aux-breakout', 'tip'), [774]),
    note: '3.5mm TRS Tip carries secondary CT current across 22 Ω burden resistor',
  },
  {
    id: 'net-sct-sleeve',
    name: 'SCT-013 CT- (3.5mm Sleeve -> 1.65V Bias)',
    category: 'analog',
    color: '#34d399',
    from: { componentId: 'sct-013', pinId: 'plug-sleeve' },
    to: { componentId: 'aux-breakout', pinId: 'sleeve' },
    waypoints: buildOrthogonalPath(p('sct-013', 'plug-sleeve'), p('aux-breakout', 'sleeve'), [774]),
    note: '3.5mm TRS Sleeve connects to 1.65V mid-rail bias & other side of 22 Ω burden',
  },
];

export interface CircuitValidationResult {
  valid: boolean;
  componentCount: number;
  netCount: number;
  errors: string[];
}

export function validateCircuitSchematic(): CircuitValidationResult {
  const errors: string[] = [];
  const nodeMap = new Map(SCHEMATIC_COMPONENTS.map((n) => [n.id, n]));

  const requiredIds: SchematicComponentNode['id'][] = [
    'battery-18650',
    'hw-373',
    'pico-w',
    'oled-13',
    'adxl345',
    'sct-013',
    'aux-breakout',
  ];
  for (const req of requiredIds) {
    if (!nodeMap.has(req)) {
      errors.push(`Missing required component: ${req}`);
    }
  }

  for (const net of SCHEMATIC_NETS) {
    const src = nodeMap.get(net.from.componentId);
    const dst = nodeMap.get(net.to.componentId);
    if (!src || !src.pins.some((p) => p.id === net.from.pinId)) {
      errors.push(`Invalid source endpoint on ${net.id}: ${net.from.componentId}.${net.from.pinId}`);
    }
    if (!dst || !dst.pins.some((p) => p.id === net.to.pinId)) {
      errors.push(`Invalid destination endpoint on ${net.id}: ${net.to.componentId}.${net.to.pinId}`);
    }
  }

  // Ensure SCT-013 ADC swing stays strictly inside 0..3.3V Pico W ADC window
  if (
    SCT013_CONDITIONING_SPECS.adcMinVolts < 0 ||
    SCT013_CONDITIONING_SPECS.adcMaxVolts > 3.3
  ) {
    errors.push('SCT-013 ADC swing exceeds 0..3.3V Pico W ADC limits');
  }

  return {
    valid: errors.length === 0,
    componentCount: SCHEMATIC_COMPONENTS.length,
    netCount: SCHEMATIC_NETS.length,
    errors,
  };
}
