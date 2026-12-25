import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { BuiltEnclosureParts } from '../cad/enclosureBuilder';
import { EnclosureSpec } from '../cad/enclosureSpec';
import { buildHardwareMockup } from '../cad/hardwareMockup';
import {
  createContactShadowTexture,
  createPlaMicroTexture,
  FINISH_PRESETS,
  FinishId,
} from '../cad/materials';

export type PartViewMode = 'assembly' | 'body' | 'lid' | 'print-bed';
export type CameraPreset = 'isometric' | 'top' | 'front' | 'side' | 'underside' | 'print-bed';

export interface CadViewportProps {
  spec: EnclosureSpec;
  builtParts: BuiltEnclosureParts;
  viewMode: PartViewMode;
  explodedFactor: number; // 0 to 1
  showHardware: boolean;
  showWireframe: boolean;
  finishId: FinishId;
  cameraPresetRequest: { preset: CameraPreset; seq: number } | null;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  isometric: { pos: [172, 208, -184], target: [4, -4, -22] },
  top: { pos: [0, 205, 0.1], target: [0, 16, -4] },
  front: { pos: [0, 34, -200], target: [0, 18, 0] },
  side: { pos: [200, 36, 0], target: [0, 18, 0] },
  underside: { pos: [122, -84, -132], target: [0, 16, 0] },
  'print-bed': { pos: [-6, 235, 225], target: [-6, 6, 0] },
};

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const CadViewport: React.FC<CadViewportProps> = ({
  spec,
  builtParts,
  viewMode,
  explodedFactor,
  showHardware,
  showWireframe,
  finishId,
  cameraPresetRequest,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest props in refs so the persistent Three.js scene never tears down
  const propsRef = useRef({
    viewMode,
    explodedFactor,
    showHardware,
    showWireframe,
    finishId,
    spec,
  });
  propsRef.current = {
    viewMode,
    explodedFactor,
    showHardware,
    showWireframe,
    finishId,
    spec,
  };

  const sceneControllerRef = useRef<{
    requestRender: () => void;
    updateMaterials: (finishId: FinishId) => void;
    updateParts: (parts: BuiltEnclosureParts, spec: EnclosureSpec) => void;
    applyCameraPreset: (preset: CameraPreset) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x13161b);
    scene.fog = new THREE.FogExp2(0x13161b, 0.0016);

    // Studio IBL environment map
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.5, 2000);
    camera.position.set(172, 208, -184);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(4, -4, -22);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 45;
    controls.maxDistance = 420;
    controls.maxPolarAngle = Math.PI * 0.92;
    controls.update();

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1a1d24, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1de, 2.25);
    keyLight.position.set(110, 165, 95);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 20;
    keyLight.shadow.camera.far = 420;
    const d = 110;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.35);
    rimLight.position.set(-120, 90, -110);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.65);
    fillLight.position.set(-90, 45, 110);
    scene.add(fillLight);

    let rectLight: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      rectLight = new THREE.RectAreaLight(0xffffff, 2.2, 140, 80);
      rectLight.position.set(0, 140, 85);
      rectLight.lookAt(0, 20, 0);
      scene.add(rectLight);
    }

    // Technical Floor Grid & Grounding Shadow Disc
    const gridHelper = new THREE.GridHelper(320, 32, 0x3b4252, 0x222731);
    gridHelper.position.y = -0.08;
    scene.add(gridHelper);

    const subGridHelper = new THREE.GridHelper(160, 32, 0x2a303c, 0x1b1f27);
    subGridHelper.position.y = -0.06;
    scene.add(subGridHelper);

    const shadowPlaneGeo = new THREE.PlaneGeometry(170, 170);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const contactTex = createContactShadowTexture();
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    contactShadow.position.y = -0.02;
    scene.add(contactShadow);

    // Matte Dark Charcoal PLA Material with procedural micro-grain
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { bumpMap, roughnessMap } = createPlaMicroTexture(maxAniso);
    const initialFinish =
      FINISH_PRESETS.find((f) => f.id === propsRef.current.finishId) ?? FINISH_PRESETS[0];

    const bodyPlaMaterial = new THREE.MeshStandardMaterial({
      color: initialFinish.color,
      roughness: initialFinish.roughness,
      metalness: initialFinish.metalness,
      bumpMap,
      bumpScale: initialFinish.bumpScale,
      roughnessMap,
      envMapIntensity: 0.65,
    });

    const lidPlaMaterial = new THREE.MeshStandardMaterial({
      color: initialFinish.lidColor ?? initialFinish.color,
      roughness: initialFinish.roughness,
      metalness: initialFinish.metalness,
      bumpMap,
      bumpScale: initialFinish.bumpScale,
      roughnessMap,
      envMapIntensity: 0.65,
    });

    const wireMaterial = new THREE.LineBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.35,
    });

    // Assembly Groups
    const bodyGroup = new THREE.Group();
    const lidGroup = new THREE.Group();
    scene.add(bodyGroup, lidGroup);

    const bodyMesh = new THREE.Mesh(builtParts.bodyGeometry, bodyPlaMaterial);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bodyGroup.add(bodyMesh);

    const lidMesh = new THREE.Mesh(builtParts.lidGeometry, lidPlaMaterial);
    lidMesh.castShadow = true;
    lidMesh.receiveShadow = true;
    lidGroup.add(lidMesh);

    let bodyEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(builtParts.bodyGeometry, 24),
      wireMaterial
    );
    let lidEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(builtParts.lidGeometry, 24),
      wireMaterial
    );
    bodyEdges.visible = propsRef.current.showWireframe;
    lidEdges.visible = propsRef.current.showWireframe;
    bodyGroup.add(bodyEdges);
    lidGroup.add(lidEdges);

    // Hardware mockup (400-pin breadboard, Pico W, HW-373, 3.7V battery holder, lateral sensors)
    let hardware = buildHardwareMockup(propsRef.current.spec, maxAniso, isSoftwareGl);
    bodyGroup.add(hardware.internalsGroup);
    lidGroup.add(hardware.lidHardwareGroup);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animated transition targets (exponentially damped inside requestRender)
    const animState = {
      bodyX: 0,
      lidX: 0,
      lidY: propsRef.current.spec.bodyHeight,
      lidRotX: 0,
      camAnimating: false,
      camTargetPos: new THREE.Vector3(144, 178, -154),
      camTargetLook: new THREE.Vector3(0, 10, -8),
    };

    const getTargets = () => {
      const p = propsRef.current;
      if (p.viewMode === 'print-bed') {
        return {
          bodyX: -68,
          lidX: 68,
          lidY: p.spec.lidHeight, // flipped face-down so top facia sits flat at Y=0 print bed (0 supports)
          lidRotX: Math.PI,
          bodyVisible: true,
          lidVisible: true,
        };
      }
      if (p.viewMode === 'body') {
        return {
          bodyX: 0,
          lidX: 0,
          lidY: p.spec.bodyHeight + 50,
          lidRotX: 0,
          bodyVisible: true,
          lidVisible: false,
        };
      }
      if (p.viewMode === 'lid') {
        return {
          bodyX: 0,
          lidX: 0,
          lidY: 16,
          lidRotX: 0,
          bodyVisible: false,
          lidVisible: true,
        };
      }
      // assembly
      return {
        bodyX: 0,
        lidX: 0,
        lidY: p.spec.bodyHeight + p.explodedFactor * 52,
        lidRotX: 0,
        bodyVisible: true,
        lidVisible: true,
      };
    };

    // Coalesced on-demand renderer + software-WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const targets = getTargets();
        bodyGroup.visible = targets.bodyVisible;
        lidGroup.visible = targets.lidVisible;

        const p = propsRef.current;
        const showPrintOnly = p.viewMode === 'print-bed';
        hardware.internalsGroup.visible = !showPrintOnly && p.showHardware && targets.bodyVisible;
        hardware.lidHardwareGroup.visible = !showPrintOnly && p.showHardware && targets.lidVisible;
        bodyEdges.visible = p.showWireframe;
        lidEdges.visible = p.showWireframe;

        // Smooth damping (instant snap on software GL only if within threshold)
        const lambda = isSoftwareGl ? 24 : 11;
        animState.bodyX = THREE.MathUtils.damp(animState.bodyX, targets.bodyX, lambda, dt);
        animState.lidX = THREE.MathUtils.damp(animState.lidX, targets.lidX, lambda, dt);
        animState.lidY = THREE.MathUtils.damp(animState.lidY, targets.lidY, lambda, dt);
        animState.lidRotX = THREE.MathUtils.damp(animState.lidRotX, targets.lidRotX, lambda, dt);

        bodyGroup.position.set(animState.bodyX, 0, 0);
        lidGroup.position.set(animState.lidX, animState.lidY, 0);
        lidGroup.rotation.x = animState.lidRotX;

        const movingParts =
          Math.abs(animState.bodyX - targets.bodyX) > 0.05 ||
          Math.abs(animState.lidX - targets.lidX) > 0.05 ||
          Math.abs(animState.lidY - targets.lidY) > 0.05 ||
          Math.abs(animState.lidRotX - targets.lidRotX) > 0.001;

        if (!movingParts) {
          animState.bodyX = targets.bodyX;
          animState.lidX = targets.lidX;
          animState.lidY = targets.lidY;
          animState.lidRotX = targets.lidRotX;
          bodyGroup.position.set(targets.bodyX, 0, 0);
          lidGroup.position.set(targets.lidX, targets.lidY, 0);
          lidGroup.rotation.x = targets.lidRotX;
        }

        if (animState.camAnimating) {
          const camLambda = isSoftwareGl ? 24 : 9;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            animState.camTargetPos.x,
            camLambda,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            animState.camTargetPos.y,
            camLambda,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            animState.camTargetPos.z,
            camLambda,
            dt
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            animState.camTargetLook.x,
            camLambda,
            dt
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            animState.camTargetLook.y,
            camLambda,
            dt
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            animState.camTargetLook.z,
            camLambda,
            dt
          );
          if (
            camera.position.distanceTo(animState.camTargetPos) < 0.25 &&
            controls.target.distanceTo(animState.camTargetLook) < 0.15
          ) {
            camera.position.copy(animState.camTargetPos);
            controls.target.copy(animState.camTargetLook);
            animState.camAnimating = false;
          }
        }

        const controlsChanged = controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || movingParts || animState.camAnimating || controlsChanged) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const onControlsStart = () => {
      animState.camAnimating = false;
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth || window.innerWidth);
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => onResize())
        : null;
    resizeObserver?.observe(container);

    sceneControllerRef.current = {
      requestRender,
      updateMaterials: (id: FinishId) => {
        const preset = FINISH_PRESETS.find((f) => f.id === id) ?? FINISH_PRESETS[0];
        bodyPlaMaterial.color.setHex(preset.color);
        bodyPlaMaterial.roughness = preset.roughness;
        bodyPlaMaterial.metalness = preset.metalness;
        bodyPlaMaterial.bumpScale = preset.bumpScale;
        bodyPlaMaterial.needsUpdate = true;

        lidPlaMaterial.color.setHex(preset.lidColor ?? preset.color);
        lidPlaMaterial.roughness = preset.roughness;
        lidPlaMaterial.metalness = preset.metalness;
        lidPlaMaterial.bumpScale = preset.bumpScale;
        lidPlaMaterial.needsUpdate = true;
        requestRender();
      },
      updateParts: (parts: BuiltEnclosureParts, nextSpec: EnclosureSpec) => {
        bodyMesh.geometry = parts.bodyGeometry;
        lidMesh.geometry = parts.lidGeometry;

        bodyGroup.remove(bodyEdges);
        lidGroup.remove(lidEdges);
        bodyEdges.geometry.dispose();
        lidEdges.geometry.dispose();

        bodyEdges = new THREE.LineSegments(
          new THREE.EdgesGeometry(parts.bodyGeometry, 24),
          wireMaterial
        );
        lidEdges = new THREE.LineSegments(
          new THREE.EdgesGeometry(parts.lidGeometry, 24),
          wireMaterial
        );
        bodyEdges.visible = propsRef.current.showWireframe;
        lidEdges.visible = propsRef.current.showWireframe;
        bodyGroup.add(bodyEdges);
        lidGroup.add(lidEdges);

        bodyGroup.remove(hardware.internalsGroup);
        lidGroup.remove(hardware.lidHardwareGroup);
        hardware.dispose();
        hardware = buildHardwareMockup(nextSpec, maxAniso, isSoftwareGl);
        bodyGroup.add(hardware.internalsGroup);
        lidGroup.add(hardware.lidHardwareGroup);
        requestRender();
      },
      applyCameraPreset: (preset: CameraPreset) => {
        const cfg = CAMERA_PRESETS[preset];
        animState.camTargetPos.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
        animState.camTargetLook.set(cfg.target[0], cfg.target[1], cfg.target[2]);
        animState.camAnimating = true;
        requestRender();
      },
    };

    // Initial render
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      hardware.dispose();
      bodyEdges.geometry.dispose();
      lidEdges.geometry.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      contactTex.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      bodyPlaMaterial.dispose();
      lidPlaMaterial.dispose();
      wireMaterial.dispose();
      envRT.dispose();
      renderer.dispose();

      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      sceneControllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trigger coalesced re-renders on prop changes without recreating scene
  useEffect(() => {
    sceneControllerRef.current?.requestRender();
  }, [viewMode, explodedFactor, showHardware, showWireframe]);

  useEffect(() => {
    sceneControllerRef.current?.updateMaterials(finishId);
  }, [finishId]);

  useEffect(() => {
    sceneControllerRef.current?.updateParts(builtParts, spec);
  }, [builtParts, spec]);

  useEffect(() => {
    if (cameraPresetRequest) {
      sceneControllerRef.current?.applyCameraPreset(cameraPresetRequest.preset);
    }
  }, [cameraPresetRequest]);

  return (
    <div
      className="relative w-full h-full select-none"
      data-testid="cad-viewport"
      data-view-mode={viewMode}
      data-exploded={explodedFactor.toFixed(2)}
      data-hardware={showHardware ? 'on' : 'off'}
      data-wireframe={showWireframe ? 'on' : 'off'}
    >
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#13161b] text-slate-200 p-6">
          <div className="max-w-md border border-white/10 bg-[#1a1e26] rounded-lg p-6 text-center">
            <h2 className="text-base font-semibold mb-2">WebGL Viewport Suspended</h2>
            <p className="text-sm text-slate-400">
              The 3D graphics context was interrupted. Reload the page or restore GPU access to resume CAD rendering, or download the .STL files directly from the bottom dock.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
