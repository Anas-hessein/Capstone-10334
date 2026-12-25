import * as THREE from 'three';
import { EnclosureSpec } from './enclosureSpec';
import {
  createAdxl345SilkscreenTexture,
  createBreadboardTexture,
  createOledScreenTexture,
  createSct013LabelTexture,
} from './materials';

export interface HardwareMockupGroups {
  internalsGroup: THREE.Group;
  lidHardwareGroup: THREE.Group;
  dispose: () => void;
}

export function buildHardwareMockup(
  spec: EnclosureSpec,
  maxAnisotropy: number,
  isSoftwareGl = false
): HardwareMockupGroups {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void } | null>(item: T): T => {
    if (item) disposables.push(item);
    return item;
  };

  const internalsGroup = new THREE.Group();
  internalsGroup.name = 'InternalElectronics';

  const lidHardwareGroup = new THREE.Group();
  lidHardwareGroup.name = 'LidHardware';

  // Calibrated PBR hardware materials
  const steelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.24,
    })
  );
  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.9,
      roughness: 0.28,
    })
  );
  const pcbGreenMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f6b3a,
      metalness: 0.08,
      roughness: 0.52,
    })
  );
  const pcbBlueMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x164180,
      metalness: 0.08,
      roughness: 0.5,
    })
  );
  const icMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x181a1f,
      metalness: 0.1,
      roughness: 0.42,
    })
  );
  const absBlackMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x15171c,
      metalness: 0.05,
      roughness: 0.72,
    })
  );

  // =========================================================================
  // 1. 400-Pin Solderless Breadboard (83 x 55 x 9.5 mm at X=-3.5, Z=-7.5)
  // =========================================================================
  const bbGroup = new THREE.Group();
  bbGroup.name = 'Breadboard_400Pin';
  bbGroup.position.set(-3.5, spec.floorThickness, -7.5);

  const bbTex = track(createBreadboardTexture(maxAnisotropy));
  const bbTopMat = track(
    new THREE.MeshStandardMaterial({
      color: bbTex ? 0xffffff : 0xe8ecf2,
      map: bbTex,
      roughness: 0.45,
      metalness: 0.04,
    })
  );
  const bbSideMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe4e8ee,
      roughness: 0.48,
      metalness: 0.04,
    })
  );

  const bbBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(83.0, 9.5, 55.0)),
    [bbSideMat, bbSideMat, bbTopMat, bbSideMat, bbSideMat, bbSideMat]
  );
  bbBody.position.y = 4.75;
  bbBody.castShadow = true;
  bbGroup.add(bbBody);
  internalsGroup.add(bbGroup);

  // =========================================================================
  // 2. Raspberry Pi Pico W plugged directly onto the 400-Pin Breadboard
  // =========================================================================
  const picoGroup = new THREE.Group();
  picoGroup.name = 'RaspberryPi_Pico_W';
  picoGroup.position.set(-18.5, spec.floorThickness + 9.5, -7.5);

  // Dual 20-pin black plastic header shrouds & gold pins bridging into breadboard
  const headerPlasticGeo = track(new THREE.BoxGeometry(49.0, 2.5, 2.4));
  const pinStripTop = new THREE.Mesh(headerPlasticGeo, absBlackMat);
  pinStripTop.position.set(0, 1.25, -8.89);
  const pinStripBot = new THREE.Mesh(headerPlasticGeo, absBlackMat);
  pinStripBot.position.set(0, 1.25, 8.89);
  picoGroup.add(pinStripTop, pinStripBot);

  const picoBoard = new THREE.Mesh(
    track(new THREE.BoxGeometry(51.0, 1.6, 21.0)),
    pcbGreenMat
  );
  picoBoard.position.y = 3.3;
  picoBoard.castShadow = true;
  picoGroup.add(picoBoard);

  // RP2040 MCU
  const rp2040 = new THREE.Mesh(track(new THREE.BoxGeometry(7.0, 0.9, 7.0)), icMat);
  rp2040.position.set(-2.0, 4.55, 0);
  picoGroup.add(rp2040);

  // CYW43439 Wi-Fi RF Shield
  const wifiShield = new THREE.Mesh(
    track(new THREE.BoxGeometry(11.5, 1.8, 12.5)),
    steelMat
  );
  wifiShield.position.set(13.5, 5.0, 0);
  picoGroup.add(wifiShield);

  // Micro-USB Port on left edge
  const usbPort = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.0, 2.6, 7.5)),
    steelMat
  );
  usbPort.position.set(-22.5, 5.4, 0);
  picoGroup.add(usbPort);

  // Gold header pin tops
  const goldStripGeo = track(new THREE.BoxGeometry(47.0, 0.6, 2.0));
  const gTop = new THREE.Mesh(goldStripGeo, goldMat);
  gTop.position.set(0, 4.35, -8.89);
  const gBot = new THREE.Mesh(goldStripGeo, goldMat);
  gBot.position.set(0, 4.35, 8.89);
  picoGroup.add(gTop, gBot);

  internalsGroup.add(picoGroup);

  // =========================================================================
  // 2b. 3.5mm TRS AUX Breakout (PJ-320A) + 22Ω Burden & 1.65V Bias Network
  //     Mounted on right bay of the 400-pin breadboard (X=+22.5, Z=-8.0)
  // =========================================================================
  const auxGroup = new THREE.Group();
  auxGroup.name = 'AUX_35mm_Breakout';
  auxGroup.position.set(22.5, spec.floorThickness + 9.5, -8.0);

  const pcbRedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.48,
      metalness: 0.08,
    })
  );
  const resTanMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd6b88c,
      roughness: 0.55,
      metalness: 0.04,
    })
  );

  // Breakout PCB + 5-pin breadboard header
  const auxPcb = new THREE.Mesh(
    track(new THREE.BoxGeometry(15.0, 1.6, 13.0)),
    pcbRedMat
  );
  auxPcb.position.y = 2.4;
  auxPcb.castShadow = true;
  const auxPinHeader = new THREE.Mesh(
    track(new THREE.BoxGeometry(12.5, 2.0, 2.2)),
    absBlackMat
  );
  auxPinHeader.position.set(0, 1.0, 4.8);
  auxGroup.add(auxPcb, auxPinHeader);

  // 3.5mm Female Audio Jack Housing + Metallic Entry Collar facing -Z (M12 Port 2)
  const auxJackBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.2, 5.0, 11.5)),
    absBlackMat
  );
  auxJackBody.position.set(0, 5.7, -1.2);
  auxJackBody.castShadow = true;

  const auxRingGeo = track(new THREE.CylinderGeometry(2.6, 2.6, 1.8, 16));
  auxRingGeo.rotateX(Math.PI / 2);
  const auxCollar = new THREE.Mesh(auxRingGeo, steelMat);
  auxCollar.position.set(0, 5.7, -7.2);

  // Seated 3.5mm TRS male barrel inserted into the AUX breakout socket
  const auxPlugBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.2, 2.8, 7.5, 16)),
    absBlackMat
  );
  auxPlugBody.rotation.x = Math.PI / 2;
  auxPlugBody.position.set(0, 5.7, -11.5);
  auxGroup.add(auxJackBody, auxCollar, auxPlugBody);

  // Breadboard passive components (22Ω Burden + 2× 10kΩ Bias Divider + 10µF Cap) at Z=+13
  const resistorBodyGeo = track(new THREE.CylinderGeometry(1.05, 1.05, 5.8, 10));
  resistorBodyGeo.rotateZ(Math.PI / 2);
  for (const [rx, rz] of [
    [-4.5, 11.5], // R_B = 22Ω
    [3.5, 11.5],  // R1 = 10kΩ
    [3.5, 16.5],  // R2 = 10kΩ
  ]) {
    const res = new THREE.Mesh(resistorBodyGeo, resTanMat);
    res.position.set(rx, 2.2, rz);
    auxGroup.add(res);
  }
  const capBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.2, 2.2, 5.5, 14)),
    icMat
  );
  capBody.position.set(-4.5, 3.0, 17.0);
  auxGroup.add(capBody);

  internalsGroup.add(auxGroup);

  // =========================================================================
  // 3. HW-373 Charger / Boost Module mounted vertically in slot (X=+44.5, Z=-4.0)
  //    Oriented upright with USB-C port facing +Y into the Lid charging cutout
  // =========================================================================
  const hwGroup = new THREE.Group();
  hwGroup.name = 'HW373_Charger_Module';
  hwGroup.position.set(44.5, spec.floorThickness + 12.5, -4.0);

  const hwPcb = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.6, 25.0, 17.5)),
    pcbBlueMat
  );
  hwPcb.castShadow = true;
  hwGroup.add(hwPcb);

  // Top-facing USB-C charging port aligned directly under Lid cutout (world X=43.0, Z=-4.0)
  const hwUsb = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.2, 6.4, 9.0)),
    steelMat
  );
  hwUsb.position.set(-1.5, 9.5, 0);
  const hwUsbSlot = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.8, 0.8, 6.8)),
    icMat
  );
  hwUsbSlot.position.set(-1.5, 12.45, 0);
  hwGroup.add(hwUsb, hwUsbSlot);

  // Power inductor & boost/charger IC on inward face
  const inductor = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.0, 5.5, 5.5)),
    icMat
  );
  inductor.position.set(-2.3, -2.0, 3.2);
  const chargerIc = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.2, 4.2, 4.2)),
    icMat
  );
  chargerIc.position.set(-1.4, 2.0, -4.2);
  hwGroup.add(inductor, chargerIc);

  internalsGroup.add(hwGroup);

  // =========================================================================
  // 4. 3.7V 18650 Battery Holder + Seated Li-ion Cell (X=-3.0, Z=+32.5, 77x21.5x21.5)
  // =========================================================================
  const holderGroup = new THREE.Group();
  holderGroup.name = 'Battery_18650_Holder';
  holderGroup.position.set(-3.0, spec.floorThickness, 32.5);

  // Holder base floor + 2 end walls + side retention walls
  const holderFloor = new THREE.Mesh(
    track(new THREE.BoxGeometry(77.0, 2.2, 21.5)),
    absBlackMat
  );
  holderFloor.position.y = 1.1;
  holderFloor.castShadow = true;
  holderGroup.add(holderFloor);

  const endWallGeo = track(new THREE.BoxGeometry(3.2, 21.5, 21.5));
  const endWallL = new THREE.Mesh(endWallGeo, absBlackMat);
  endWallL.position.set(-36.9, 10.75, 0);
  const endWallR = new THREE.Mesh(endWallGeo, absBlackMat);
  endWallR.position.set(36.9, 10.75, 0);

  const sideWallGeo = track(new THREE.BoxGeometry(71.0, 13.0, 1.8));
  const sideWallF = new THREE.Mesh(sideWallGeo, absBlackMat);
  sideWallF.position.set(0, 6.5, 9.85);
  const sideWallB = new THREE.Mesh(sideWallGeo, absBlackMat);
  sideWallB.position.set(0, 6.5, -9.85);
  holderGroup.add(endWallL, endWallR, sideWallF, sideWallB);

  // Nickel contact plates
  const tabGeo = track(new THREE.BoxGeometry(1.2, 12.0, 10.0));
  const tabL = new THREE.Mesh(tabGeo, steelMat);
  tabL.position.set(-34.6, 11.5, 0);
  const tabR = new THREE.Mesh(tabGeo, steelMat);
  tabR.position.set(34.6, 11.5, 0);
  holderGroup.add(tabL, tabR);

  // 3.7V 18650 Li-ion cylindrical cell inside holder
  const cellGeo = track(new THREE.CylinderGeometry(9.2, 9.2, 65.0, 26));
  cellGeo.rotateZ(Math.PI / 2);
  const cellMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1d5e8e,
      roughness: 0.36,
      metalness: 0.12,
    })
  );
  const cellMesh = new THREE.Mesh(cellGeo, cellMat);
  cellMesh.position.y = 11.6;
  cellMesh.castShadow = true;
  holderGroup.add(cellMesh);

  internalsGroup.add(holderGroup);

  // =========================================================================
  // 5. Internal Power & Sensor Jumper Wiring
  // =========================================================================
  const makeWire = (pts: THREE.Vector3[], color: number) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 22, 0.8, 8, false)),
      track(
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.55,
          metalness: 0.05,
        })
      )
    );
  };

  // Battery holder -> HW-373 -> Breadboard power rail -> Pico W
  internalsGroup.add(
    makeWire(
      [
        new THREE.Vector3(34.0, spec.floorThickness + 13.0, 32.5),
        new THREE.Vector3(42.5, spec.floorThickness + 12.0, 18.0),
        new THREE.Vector3(43.2, spec.floorThickness + 4.5, 4.2),
      ],
      0xdc2626
    ),
    makeWire(
      [
        new THREE.Vector3(-40.0, spec.floorThickness + 13.0, 32.5),
        new THREE.Vector3(-37.0, spec.floorThickness + 16.0, 21.0),
        new THREE.Vector3(19.0, spec.floorThickness + 14.5, 20.5),
        new THREE.Vector3(42.8, spec.floorThickness + 7.0, 4.2),
      ],
      0x18181b
    ),
    makeWire(
      [
        new THREE.Vector3(43.2, spec.floorThickness + 4.5, -11.5),
        new THREE.Vector3(36.0, spec.floorThickness + 12.0, -21.0),
        new THREE.Vector3(28.0, spec.floorThickness + 10.5, -24.5),
      ],
      0xf59e0b
    ),
    // 3.5mm AUX Breakout Tip (22Ω) -> Pico W GP26 / ADC0
    makeWire(
      [
        new THREE.Vector3(17.5, spec.floorThickness + 12.0, 3.5),
        new THREE.Vector3(9.5, spec.floorThickness + 14.5, 8.5),
        new THREE.Vector3(-4.0, spec.floorThickness + 13.8, 1.5),
      ],
      0x10b981
    ),
    // SCT-013 shielded TRS lead entering from M12 Port 2 -> 3.5mm AUX Plug
    makeWire(
      [
        new THREE.Vector3(22.5, spec.floorThickness + 15.2, -23.0),
        new THREE.Vector3(21.0, spec.floorThickness + 15.8, -33.0),
        new THREE.Vector3(16.0, spec.sensorHoleHeightY, -44.6),
      ],
      0x18181b
    )
  );

  // =========================================================================
  // 6. External Probes on the 2 Lateral M12 Ports: ADXL345 + SCT-013-000
  // =========================================================================
  const sensorGroup = new THREE.Group();
  sensorGroup.name = 'External_Sensor_Probes';
  const holeHalfSpacing =
    spec.sensorSide === 'rear' ? spec.sensorHoleSpacing / 2 : 22.0;

  const rubberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x20242c,
      roughness: 0.85,
      metalness: 0.04,
    })
  );
  const sensorBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1b1e24,
      roughness: 0.68,
      metalness: 0.08,
    })
  );
  const sctBlueMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.44,
      metalness: 0.06,
    })
  );
  const ferriteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.36,
      metalness: 0.62,
    })
  );
  const bootMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x525a66,
      roughness: 0.55,
      metalness: 0.2,
    })
  );

  // Helper to build corrugated strain-relief conduit curving out along -Z
  const buildCorrugatedBoot = (
    startX: number,
    endX: number,
    endZ: number,
    endY: number
  ) => {
    const bootG = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX, spec.sensorHoleHeightY, -spec.sensorCollarHeight),
      new THREE.Vector3(
        startX + (endX - startX) * 0.35,
        spec.sensorHoleHeightY + (endY - spec.sensorHoleHeightY) * 0.25,
        endZ * 0.5
      ),
      new THREE.Vector3(endX, endY, endZ),
    ]);
    const coreTube = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 18, 2.9, 12, false)),
      rubberMat
    );
    bootG.add(coreTube);

    const ringGeo = track(new THREE.TorusGeometry(3.6, 0.72, 8, 18));
    for (let i = 1; i <= 7; i++) {
      const t = i / 8;
      const pt = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const ring = new THREE.Mesh(ringGeo, bootMat);
      ring.position.copy(pt);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
      bootG.add(ring);
    }
    return bootG;
  };

  // Probe 1 (Left Port): ADXL345 (GY-291) 3-Axis Digital Accelerometer Pod
  const adxlGroup = new THREE.Group();
  adxlGroup.name = 'Probe_ADXL345';
  adxlGroup.position.set(-holeHalfSpacing - 3.5, spec.sensorHoleHeightY + 4.5, -30.5);
  adxlGroup.rotation.set(0.26, 0.14, -0.12);

  // Protective industrial mounting cradle housing (24 x 6.5 x 19 mm)
  const adxlCradle = new THREE.Mesh(
    track(new THREE.BoxGeometry(24.0, 6.5, 19.0)),
    sensorBodyMat
  );
  adxlCradle.castShadow = true;
  adxlGroup.add(adxlCradle);

  // GY-291 ADXL345 Blue PCB (20 x 1.6 x 15 mm) seated on top of cradle
  const adxlSilkTex = track(createAdxl345SilkscreenTexture(maxAnisotropy));
  const adxlTopMat = track(
    new THREE.MeshStandardMaterial({
      color: adxlSilkTex ? 0xffffff : 0x154488,
      map: adxlSilkTex,
      roughness: 0.44,
      metalness: 0.08,
    })
  );
  const adxlPcb = new THREE.Mesh(
    track(new THREE.BoxGeometry(20.0, 1.6, 15.0)),
    [pcbBlueMat, pcbBlueMat, adxlTopMat, pcbBlueMat, pcbBlueMat, pcbBlueMat]
  );
  adxlPcb.position.y = 4.05;
  adxlPcb.castShadow = true;
  adxlGroup.add(adxlPcb);

  // ADXL345 LGA-14 MEMS IC + 3.3V LDO regulator (centered cleanly away from text/header)
  const adxlChip = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.0, 1.0, 4.8)),
    icMat
  );
  adxlChip.position.set(0, 5.35, 0.2);
  const adxlLdo = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.6, 0.9, 2.6)),
    icMat
  );
  adxlLdo.position.set(-5.6, 5.3, 0.2);
  adxlGroup.add(adxlChip, adxlLdo);

  // 2x M3 mounting screws on cradle flanges + 8-pin I2C/SPI header strip seated on the +Z pin row
  const adxlScrewGeo = track(new THREE.CylinderGeometry(1.25, 1.25, 2.2, 12));
  const as1 = new THREE.Mesh(adxlScrewGeo, steelMat);
  as1.position.set(-10.8, 3.0, -4.5);
  const as2 = new THREE.Mesh(adxlScrewGeo, steelMat);
  as2.position.set(10.8, 3.0, -4.5);
  const adxlHeader = new THREE.Mesh(
    track(new THREE.BoxGeometry(15.5, 2.0, 2.2)),
    absBlackMat
  );
  adxlHeader.position.set(0, 5.65, 5.8);
  adxlGroup.add(as1, as2, adxlHeader);

  // Probe 2 (Right Port): YHDC SCT-013-000 Split-Core 100A Current Transformer Clamp
  const sctGroup = new THREE.Group();
  sctGroup.name = 'Probe_SCT013';
  sctGroup.position.set(holeHalfSpacing + 4.0, spec.sensorHoleHeightY + 6.0, -31.5);
  sctGroup.rotation.set(0.18, -0.22, 0.1);

  // Lower coil housing (20 x 10.5 x 18 mm)
  const sctBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(20.0, 10.5, 18.0)),
    sctBlueMat
  );
  sctBase.position.y = -7.5;
  sctBase.castShadow = true;

  // Left & Right core pillars framing the 11.5 x 11.5 mm split-core cable aperture
  const sctPillarGeo = track(new THREE.BoxGeometry(4.2, 11.5, 18.0));
  const sctPillarL = new THREE.Mesh(sctPillarGeo, sctBlueMat);
  sctPillarL.position.set(-7.9, 3.5, 0);
  const sctPillarR = new THREE.Mesh(sctPillarGeo, sctBlueMat);
  sctPillarR.position.set(7.9, 3.5, 0);

  // Dark metallic ferrite core faces exposed inside the split window
  const ferriteGeo = track(new THREE.BoxGeometry(3.8, 10.8, 11.0));
  const ferriteL = new THREE.Mesh(ferriteGeo, ferriteMat);
  ferriteL.position.set(-7.5, 3.5, 0);
  const ferriteR = new THREE.Mesh(ferriteGeo, ferriteMat);
  ferriteR.position.set(7.5, 3.5, 0);

  // Hinged/latching upper blue clamping jaw + black hinge & snap latch clips
  const sctTopJaw = new THREE.Mesh(
    track(new THREE.BoxGeometry(21.2, 6.2, 18.8)),
    sctBlueMat
  );
  sctTopJaw.position.y = 12.2;
  sctTopJaw.castShadow = true;

  const sctLatch = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.2, 7.2, 9.0)),
    absBlackMat
  );
  sctLatch.position.set(-10.7, 9.5, 0);
  const sctHinge = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.4, 6.0, 12.0)),
    absBlackMat
  );
  sctHinge.position.set(10.7, 9.5, 0);

  // Crisp SCT-013-000 100A/50mA nameplate decals on -Z (front/iso view) and +Z faces
  const sctLabelTex = track(createSct013LabelTexture(maxAnisotropy));
  const sctLabelMat = track(
    new THREE.MeshStandardMaterial({
      color: sctLabelTex ? 0xffffff : 0x0f172a,
      map: sctLabelTex,
      roughness: 0.4,
      metalness: 0.05,
    })
  );
  const sctLabelGeo = track(new THREE.PlaneGeometry(17.2, 8.4));
  const sctLabelFront = new THREE.Mesh(sctLabelGeo, sctLabelMat);
  sctLabelFront.position.set(0, -7.5, -9.06);
  sctLabelFront.rotation.y = Math.PI;
  sctLabelFront.userData.stlExclude = true;
  const sctLabelBack = new THREE.Mesh(sctLabelGeo, sctLabelMat);
  sctLabelBack.position.set(0, -7.5, 9.06);
  sctLabelBack.userData.stlExclude = true;

  // Molded strain-relief cable tail on +Z base
  const sctTail = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.4, 2.8, 5.0, 14)),
    absBlackMat
  );
  sctTail.rotation.x = Math.PI / 2;
  sctTail.position.set(0, -8.5, 10.5);

  sctGroup.add(
    sctBase,
    sctPillarL,
    sctPillarR,
    ferriteL,
    ferriteR,
    sctTopJaw,
    sctLatch,
    sctHinge,
    sctLabelFront,
    sctLabelBack,
    sctTail
  );

  sensorGroup.add(
    buildCorrugatedBoot(
      -holeHalfSpacing,
      -holeHalfSpacing - 3.5,
      -21.5,
      spec.sensorHoleHeightY + 2.8
    ),
    buildCorrugatedBoot(
      holeHalfSpacing,
      holeHalfSpacing + 3.8,
      -21.5,
      spec.sensorHoleHeightY - 1.5
    ),
    adxlGroup,
    sctGroup
  );

  // Align external sensor assembly to the selected lateral wall
  if (spec.sensorSide === 'rear') {
    sensorGroup.position.set(0, 0, -spec.outerDepth / 2);
  } else if (spec.sensorSide === 'right') {
    sensorGroup.rotation.y = -Math.PI / 2;
    sensorGroup.position.set(spec.outerWidth / 2, 0, 0);
  } else {
    sensorGroup.rotation.y = Math.PI / 2;
    sensorGroup.position.set(-spec.outerWidth / 2, 0, 0);
  }
  internalsGroup.add(sensorGroup);

  // =========================================================================
  // 7. Lid Hardware: 4x M3 Corner Bolts + Acrylic Inspection Window Lens
  // =========================================================================
  const boltMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x383f4a,
      metalness: 0.78,
      roughness: 0.32,
    })
  );
  const boltHeadH = Math.min(2.4, Math.max(1.4, spec.hexPocketDepth - 0.2));
  const boltHeadGeo = track(new THREE.CylinderGeometry(3.0, 3.0, boltHeadH, 6));
  boltHeadGeo.rotateY(Math.PI / 6);
  const boltDriveGeo = track(new THREE.CylinderGeometry(1.35, 1.35, 0.4, 6));
  const boltShaftGeo = track(new THREE.CylinderGeometry(1.45, 1.45, 12.0, 14));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bolt = new THREE.Group();
      bolt.position.set(
        sx * spec.screwOffsetX,
        spec.lidHeight - spec.hexPocketDepth + boltHeadH * 0.5 + 0.08,
        sz * spec.screwOffsetZ
      );
      const head = new THREE.Mesh(boltHeadGeo, boltMat);
      const drive = new THREE.Mesh(boltDriveGeo, absBlackMat);
      drive.position.y = boltHeadH * 0.5 - 0.08;
      const shaft = new THREE.Mesh(boltShaftGeo, steelMat);
      shaft.position.y = -6.5;
      bolt.add(head, drive, shaft);
      lidHardwareGroup.add(bolt);
    }
  }

  // Mounted 1.3-inch OLED Display Module (35.4 x 33.5 mm) bolted to Lid's 4 underside M2 bosses
  const oledGroup = new THREE.Group();
  oledGroup.name = 'OLED_1_3_Display';
  oledGroup.position.set(0, -spec.lipHeight, spec.windowCenterZ);

  const oledPcb = new THREE.Mesh(
    track(new THREE.BoxGeometry(35.4, 1.6, 33.5)),
    pcbBlueMat
  );
  oledPcb.position.y = -0.8;
  oledGroup.add(oledPcb);

  // Glass panel sitting inside Lid's 1.3" rectangular window cutout
  const oledGlassBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(34.5, 2.0, 23.0)),
    icMat
  );
  oledGlassBase.position.set(0, 1.0, 0.4);
  oledGroup.add(oledGlassBase);

  const oledTex = track(createOledScreenTexture(maxAnisotropy));
  const oledActiveMat = track(
    new THREE.MeshStandardMaterial({
      color: oledTex ? 0xffffff : 0x0b1628,
      map: oledTex,
      emissiveMap: oledTex,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.05,
    })
  );
  const oledActiveScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(29.4, 14.7)),
    oledActiveMat
  );
  oledActiveScreen.rotation.x = -Math.PI / 2;
  oledActiveScreen.position.set(0, 2.04, 0.4);
  oledActiveScreen.userData.stlExclude = true;
  oledGroup.add(oledActiveScreen);

  // 4x M2 screws securing OLED PCB to Lid's underside M2 standoff bosses
  const m2ScrewGeo = track(new THREE.CylinderGeometry(1.75, 1.75, 1.2, 12));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const m2 = new THREE.Mesh(m2ScrewGeo, steelMat);
      m2.position.set(
        sx * (spec.oledMountPitchX / 2),
        -2.1,
        sz * (spec.oledMountPitchZ / 2)
      );
      oledGroup.add(m2);
    }
  }

  // 4-pin I2C header (GND, VCC, SCL, SDA) on underside top edge
  const oledHeader = new THREE.Mesh(
    track(new THREE.BoxGeometry(10.5, 2.6, 2.5)),
    absBlackMat
  );
  oledHeader.position.set(0, -2.9, -14.2);
  const oledPins = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.8, 3.6, 0.7)),
    goldMat
  );
  oledPins.position.set(0, -4.4, -14.2);
  oledGroup.add(oledHeader, oledPins);

  lidHardwareGroup.add(oledGroup);

  // Translucent protective acrylic lens seated in Lid's recessed rectangular bezel
  const windowGlass = new THREE.Mesh(
    track(
      new THREE.BoxGeometry(
        spec.windowRecessWidth - 1.2,
        1.0,
        spec.windowRecessHeight - 1.2
      )
    ),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        roughness: 0.08,
        metalness: 0.0,
        transmission: isSoftwareGl ? 0 : 0.9,
        transparent: true,
        opacity: isSoftwareGl ? 0.14 : 1.0,
        ior: 1.49,
        thickness: 1.2,
      })
    )
  );
  windowGlass.name = 'Acrylic_Window';
  windowGlass.userData.stlExclude = true;
  windowGlass.position.set(
    0,
    spec.lidHeight - spec.windowRecessDepth + 0.55,
    spec.windowCenterZ
  );
  lidHardwareGroup.add(windowGlass);

  return {
    internalsGroup,
    lidHardwareGroup,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
