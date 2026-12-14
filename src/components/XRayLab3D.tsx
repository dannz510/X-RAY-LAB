import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
} from "lucide-react";
import {
  PARAM_BOUNDS,
  TEXTBOOK_PRESETS,
  clamp,
  type PresetKey,
  type XRayMetrics,
  type XRayParams,
} from "../physics/xrayPhysics";
import { DetectorCanvas } from "./DetectorCanvas";

type CameraPresetKey = "overview" | "optics" | "anode" | "grid";

interface XRayLab3DProps {
  params: XRayParams;
  metrics: XRayMetrics;
  activePreset: PresetKey | null;
  onChangeParams: (updater: (prev: XRayParams) => XRayParams, clearPreset?: boolean) => void;
  onSelectPreset: (key: PresetKey) => void;
  onReset: () => void;
  onOpenNotes: () => void;
}

const Y_ANODE = 5.2;
const Y_COLLIMATOR = 3.3;
const Y_DETECTOR = -4.2;

// Module-scope reusable math helpers (zero GC inside render loop)
const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _dragHit = new THREE.Vector3();

function computePhantomY(d1: number, d2: number): number {
  const ratio = d2 / (d1 + d2);
  const heightAboveDetector = clamp(0.95 + ratio * 7.6, 0.95, 4.75);
  return Y_DETECTOR + heightAboveDetector;
}

function createRulerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 24; i++) {
      const x = 8 + i * 10;
      const tickH = i % 5 === 0 ? 28 : 14;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, tickH);
      ctx.stroke();
    }
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 14px monospace";
    ctx.fillText("mm", 218, 52);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function updateBeamConeVertices(
  arr: Float32Array,
  wTop: number,
  yTop: number,
  wMid: number,
  yMid: number,
  wBot: number,
  yBot: number
) {
  const z = 1.6;
  let ptr = 0;
  const pushQuad = (x1t: number, x2t: number, yt: number, x1b: number, x2b: number, yb: number) => {
    arr[ptr++] = x1t; arr[ptr++] = yt; arr[ptr++] = z;
    arr[ptr++] = x2t; arr[ptr++] = yt; arr[ptr++] = z;
    arr[ptr++] = x2b; arr[ptr++] = yb; arr[ptr++] = z;
    arr[ptr++] = x1t; arr[ptr++] = yt; arr[ptr++] = z;
    arr[ptr++] = x2b; arr[ptr++] = yb; arr[ptr++] = z;
    arr[ptr++] = x1b; arr[ptr++] = yb; arr[ptr++] = z;

    arr[ptr++] = x1t; arr[ptr++] = yt; arr[ptr++] = -z;
    arr[ptr++] = x2b; arr[ptr++] = yb; arr[ptr++] = -z;
    arr[ptr++] = x2t; arr[ptr++] = yt; arr[ptr++] = -z;
    arr[ptr++] = x1t; arr[ptr++] = yt; arr[ptr++] = -z;
    arr[ptr++] = x1b; arr[ptr++] = yb; arr[ptr++] = -z;
    arr[ptr++] = x2b; arr[ptr++] = yb; arr[ptr++] = -z;

    arr[ptr++] = x1t; arr[ptr++] = yt; arr[ptr++] = -z;
    arr[ptr++] = x1t; arr[ptr++] = yt; arr[ptr++] = z;
    arr[ptr++] = x1b; arr[ptr++] = yb; arr[ptr++] = z;
    arr[ptr++] = x1t; arr[ptr++] = yt; arr[ptr++] = -z;
    arr[ptr++] = x1b; arr[ptr++] = yb; arr[ptr++] = z;
    arr[ptr++] = x1b; arr[ptr++] = yb; arr[ptr++] = -z;

    arr[ptr++] = x2t; arr[ptr++] = yt; arr[ptr++] = -z;
    arr[ptr++] = x2b; arr[ptr++] = yb; arr[ptr++] = z;
    arr[ptr++] = x2t; arr[ptr++] = yt; arr[ptr++] = z;
    arr[ptr++] = x2t; arr[ptr++] = yt; arr[ptr++] = -z;
    arr[ptr++] = x2b; arr[ptr++] = yb; arr[ptr++] = -z;
    arr[ptr++] = x2b; arr[ptr++] = yb; arr[ptr++] = z;
  };
  pushQuad(-wTop, wTop, yTop, -wMid, wMid, yMid);
  pushQuad(-wMid, wMid, yMid, -wBot, wBot, yBot);
}

interface LabelEntry {
  id: string;
  text: string;
  color: string;
  el: HTMLDivElement;
  getWorldPos: (p: XRayParams) => THREE.Vector3;
}

export function XRayLab3D({
  params,
  metrics,
  activePreset,
  onChangeParams,
  onSelectPreset,
  onReset,
  onOpenNotes,
}: XRayLab3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const annotationsRef = useRef<HTMLDivElement | null>(null);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [camView, setCamView] = useState<CameraPresetKey>("overview");
  const [showLabels, setShowLabels] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showSideReadout, setShowSideReadout] = useState(true);
  const [isDraggingPhantom, setIsDraggingPhantom] = useState(false);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const onChangeRef = useRef(onChangeParams);
  onChangeRef.current = onChangeParams;

  const cameraRequestRef = useRef<{ pos: THREE.Vector3; look: THREE.Vector3 } | null>(null);

  // Sync imperative 3D updates without recreating WebGL context
  const syncSceneRef = useRef<((p: XRayParams) => void) | null>(null);

  useEffect(() => {
    syncSceneRef.current?.(params);
  }, [params]);

  useEffect(() => {
    const container = mountRef.current;
    const annoLayer = annotationsRef.current;
    if (!container || !annoLayer) return;

    // Software-WebGL probe (read GPU renderer string, then dispose probe context)
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement("canvas");
        const gl = probeCanvas.getContext("webgl2");
        if (!gl) return true;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError("Thiết bị hiện tại chưa bật tăng tốc phần cứng WebGL.");
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f6);
    scene.fog = new THREE.Fog(0xeef2f6, 22, 46);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(39, width / height, 0.1, 100);
    camera.position.set(11.4, 2.0, 12.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 0.35, 0);
    controls.minDistance = 4.2;
    controls.maxDistance = 25;
    controls.maxPolarAngle = Math.PI * 0.62;

    controls.addEventListener("start", () => {
      cameraRequestRef.current = null;
    });

    // Balanced 3-point studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.05);
    keyLight.position.set(8, 13, 9);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 36;
      keyLight.shadow.camera.left = -9;
      keyLight.shadow.camera.right = 9;
      keyLight.shadow.camera.top = 9;
      keyLight.shadow.camera.bottom = -9;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.42);
    rimLight.position.set(-9, 5, -9);
    scene.add(rimLight);

    // Disposables tracking
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // -----------------------------------------------------------------------
    // 1. LABORATORY BENCH & OPTICAL GANTRY STAND (GROUNDED)
    // -----------------------------------------------------------------------
    const benchY = Y_DETECTOR - 0.56;
    const benchMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.08 }));
    const benchBase = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 0.24, 7.6)), benchMat);
    benchBase.position.set(-0.4, benchY, 0);
    benchBase.receiveShadow = true;
    scene.add(benchBase);

    const floorGrid = new THREE.GridHelper(24, 24, 0x94a3b8, 0xcbd5e1);
    floorGrid.position.y = benchY - 0.14;
    scene.add(floorGrid);

    // Rear precision steel gantry rail (never obscures front/right views)
    const railMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.26 }));
    const railColumn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.2, 11.4, 24)), railMat);
    railColumn.position.set(-4.3, 0.8, -1.55);
    railColumn.castShadow = true;
    scene.add(railColumn);

    const railFoot = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.22, 1.1)), railMat);
    railFoot.position.set(-4.3, benchY + 0.23, -1.55);
    scene.add(railFoot);

    // Cantilever support arms
    const makeArm = (yPos: number, reachX: number, reachZ: number) => {
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(reachX, 0.14, 0.22)), railMat);
      arm.position.set(-4.3 + reachX / 2, yPos, reachZ);
      arm.castShadow = true;
      scene.add(arm);
      return arm;
    };
    makeArm(Y_ANODE + 0.52, 3.6, -1.55);
    makeArm(Y_COLLIMATOR, 2.2, -1.55);

    // Optical central axis dashed line
    const axisGeo = track(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, Y_ANODE + 1.1, 0),
        new THREE.Vector3(0, Y_DETECTOR + 0.02, 0),
      ])
    );
    const axisLine = new THREE.Line(
      axisGeo,
      track(new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.24, gapSize: 0.16 }))
    );
    axisLine.computeLineDistances();
    scene.add(axisLine);

    // -----------------------------------------------------------------------
    // 2. X-RAY VACUUM TUBE ASSEMBLY (10-PART COMPOSITE GROUP)
    // -----------------------------------------------------------------------
    const tubeGroup = new THREE.Group();
    scene.add(tubeGroup);

    // Necked borosilicate glass envelope via LatheGeometry (coaxial with rotor axis at Y_ANODE + 0.52)
    const ANODE_AXIS_Y = Y_ANODE + 0.52;
    const lathePoints = [
      new THREE.Vector2(0.0, -3.25),
      new THREE.Vector2(0.84, -3.25),
      new THREE.Vector2(0.84, -2.05),
      new THREE.Vector2(1.44, -1.42),
      new THREE.Vector2(1.44, 1.42),
      new THREE.Vector2(0.68, 2.05),
      new THREE.Vector2(0.68, 3.25),
      new THREE.Vector2(0.0, 3.25),
    ];
    const glassGeo = track(new THREE.LatheGeometry(lathePoints, 40));
    glassGeo.rotateZ(Math.PI / 2);
    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: isSoftwareGl ? 0.34 : 0.92,
        transmission: isSoftwareGl ? 0 : 0.86,
        ior: 1.52,
        thickness: 0.35,
        roughness: 0.08,
        metalness: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const glassEnvelope = new THREE.Mesh(glassGeo, glassMat);
    glassEnvelope.position.set(-0.2, ANODE_AXIS_Y, 0);
    glassEnvelope.renderOrder = 5;
    tubeGroup.add(glassEnvelope);

    // Structural metallic end caps & glass flange rings
    const flangeMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 }));
    const leftRingGeo = track(new THREE.TorusGeometry(0.86, 0.04, 12, 36));
    leftRingGeo.rotateY(Math.PI / 2);
    const leftCap = new THREE.Mesh(leftRingGeo, flangeMat);
    leftCap.position.set(-2.95, ANODE_AXIS_Y, 0);
    tubeGroup.add(leftCap);

    const rightRingGeo = track(new THREE.TorusGeometry(0.7, 0.04, 12, 36));
    rightRingGeo.rotateY(Math.PI / 2);
    const rightCap = new THREE.Mesh(rightRingGeo, flangeMat);
    rightCap.position.set(2.55, ANODE_AXIS_Y, 0);
    tubeGroup.add(rightCap);

    // Cathode assembly (left, offset below rotor centerline so beam strikes lower beveled rim at Y_ANODE)
    const cathodeStem = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.2, 0.2, 1.35, 24).rotateZ(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.78, roughness: 0.28 }))
    );
    cathodeStem.position.set(-2.72, Y_ANODE, 0);
    tubeGroup.add(cathodeStem);

    const focusingCup = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.36, 0.42, 0.56, 28).rotateZ(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.24 }))
    );
    focusingCup.position.set(-2.02, Y_ANODE, 0);
    tubeGroup.add(focusingCup);

    const filamentMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.4 }));
    const filament = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.15, 0.036, 12, 24).rotateY(Math.PI / 2)),
      filamentMat
    );
    filament.position.set(-1.74, Y_ANODE, 0);
    tubeGroup.add(filament);

    // Rotating Anode Assembly (fixed coaxial horizontal axis along +X at ANODE_AXIS_Y)
    const bearingStator = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.34, 0.34, 0.65, 24).rotateZ(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.28 }))
    );
    bearingStator.position.set(2.45, ANODE_AXIS_Y, 0);
    tubeGroup.add(bearingStator);

    const anodeSpinGroup = new THREE.Group();
    anodeSpinGroup.position.set(0.08, ANODE_AXIS_Y, 0);
    // Zero tilt on spin group: rotation happens strictly around the fixed horizontal X-axis!
    tubeGroup.add(anodeSpinGroup);

    // Coaxial Copper Induction Rotor Cylinder & Molybdenum Shaft (spins together with disc)
    const copperRotor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.28, 0.28, 1.55, 28).rotateZ(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.88, roughness: 0.24 }))
    );
    copperRotor.position.set(1.25, 0, 0);
    anodeSpinGroup.add(copperRotor);

    const molyStem = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.13, 0.13, 0.6, 20).rotateZ(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 }))
    );
    molyStem.position.set(0.28, 0, 0);
    anodeSpinGroup.add(molyStem);

    // Machined 19-degree Beveled Tungsten-Rhenium Anode Target Disc (axially symmetric frustum)
    const discProfile = [
      new THREE.Vector2(0.0, -0.14),
      new THREE.Vector2(0.34, -0.14),
      new THREE.Vector2(0.86, 0.04),
      new THREE.Vector2(0.86, 0.16),
      new THREE.Vector2(0.3, 0.2),
      new THREE.Vector2(0.0, 0.2),
    ];
    const anodeDiscGeo = track(new THREE.LatheGeometry(discProfile, 48));
    anodeDiscGeo.rotateZ(-Math.PI / 2); // Revolve cleanly around X-axis, beveled face toward -X
    const anodeDisc = new THREE.Mesh(
      anodeDiscGeo,
      track(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.22 }))
    );
    anodeSpinGroup.add(anodeDisc);

    // Machined radial thermal slots on inner hub & rotor sleeve so 360° flat spin is clearly legible
    const notchMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.38 }));
    const notchGeo = track(new THREE.BoxGeometry(0.06, 0.16, 0.06));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const notch = new THREE.Mesh(notchGeo, notchMat);
      notch.position.set(-0.14, Math.cos(a) * 0.23, Math.sin(a) * 0.23);
      notch.rotation.x = a;
      anodeSpinGroup.add(notch);
    }

    const rotorKeyGeo = track(new THREE.BoxGeometry(1.1, 0.04, 0.08));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const stripe = new THREE.Mesh(rotorKeyGeo, notchMat);
      stripe.position.set(1.25, Math.cos(a) * 0.28, Math.sin(a) * 0.28);
      stripe.rotation.x = a;
      anodeSpinGroup.add(stripe);
    }

    // Stationary Focal Spot flush on the 19° beveled rim at (0, Y_ANODE, 0) while disc spins through it
    const focalSpotMat = track(new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    const focalSpotMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.06, 0.24, 0.3).rotateZ(0.33)),
      focalSpotMat
    );
    focalSpotMesh.position.set(0.0, Y_ANODE, 0);
    tubeGroup.add(focalSpotMesh);

    // Subtle glowing focal track ring showing continuous circular heat distribution around the target track
    const focalTrackRingMat = track(
      new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.4 })
    );
    const focalTrackRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.52, 0.018, 8, 48).rotateY(Math.PI / 2)),
      focalTrackRingMat
    );
    focalTrackRing.position.set(0.0, ANODE_AXIS_Y, 0);
    tubeGroup.add(focalTrackRing);

    // Pre-allocated Electron Stream Particles
    const ELECTRON_COUNT = 42;
    const electronProgress = new Float32Array(ELECTRON_COUNT);
    const ePos = new Float32Array(ELECTRON_COUNT * 3);
    for (let i = 0; i < ELECTRON_COUNT; i++) electronProgress[i] = i / ELECTRON_COUNT;
    const eGeo = track(new THREE.BufferGeometry());
    eGeo.setAttribute("position", new THREE.BufferAttribute(ePos, 3));
    const electronPointsMat = track(new THREE.PointsMaterial({ color: 0x16a34a, size: 0.12 }));
    const electronPoints = new THREE.Points(eGeo, electronPointsMat);
    tubeGroup.add(electronPoints);

    // -----------------------------------------------------------------------
    // 3. COLLIMATOR LEAD APERTURE (PLACED BEFORE PATIENT)
    // -----------------------------------------------------------------------
    const collimatorGroup = new THREE.Group();
    collimatorGroup.position.y = Y_COLLIMATOR;
    scene.add(collimatorGroup);

    const rulerTex = track(createRulerTexture());
    rulerTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const colHousing = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.2, 0.1, 3.0)),
      track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.45, roughness: 0.45, map: rulerTex }))
    );
    colHousing.position.y = 0.2;
    collimatorGroup.add(colHousing);

    const leadPlateMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.36 }));
    const jawGeo = track(new THREE.BoxGeometry(2.6, 0.24, 2.8));
    const leftLeadBlade = new THREE.Mesh(jawGeo, leadPlateMat);
    const rightLeadBlade = new THREE.Mesh(jawGeo, leadPlateMat);

    const jawTrimGeo = track(new THREE.BoxGeometry(0.06, 0.26, 2.82));
    const jawTrimMat = track(new THREE.MeshBasicMaterial({ color: 0x0284c7 }));
    const leftTrim = new THREE.Mesh(jawTrimGeo, jawTrimMat);
    leftTrim.position.x = 1.3;
    leftLeadBlade.add(leftTrim);
    const rightTrim = new THREE.Mesh(jawTrimGeo, jawTrimMat);
    rightTrim.position.x = -1.3;
    rightLeadBlade.add(rightTrim);
    collimatorGroup.add(leftLeadBlade, rightLeadBlade);

    // -----------------------------------------------------------------------
    // 4. ANATOMICAL HUMAN THORAX -> RIBCAGE -> HEART -> CORONARY ARTERIES
    // -----------------------------------------------------------------------
    const phantomGroup = new THREE.Group();
    scene.add(phantomGroup);

    // Rail bracket connecting phantom to gantry column
    const carriageArm = new THREE.Mesh(track(new THREE.BoxGeometry(4.3, 0.14, 0.22)), railMat);
    carriageArm.position.set(-2.15, 0, -1.55);
    phantomGroup.add(carriageArm);

    const carriageClamp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.42, 20)), railMat);
    carriageClamp.position.set(-4.3, 0, -1.55);
    phantomGroup.add(carriageClamp);

    // 4a. Supine Human Torso Silhouette (Shoulders, Neck & Chest)
    const torsoShape = new THREE.Shape();
    torsoShape.moveTo(-0.42, -1.78); // Neck base left
    torsoShape.bezierCurveTo(-0.52, -1.45, -1.65, -1.35, -2.15, -0.95); // Left shoulder
    torsoShape.bezierCurveTo(-2.38, -0.75, -2.35, 0.45, -2.05, 1.35); // Left ribcage flank
    torsoShape.lineTo(-1.82, 1.65); // Left waist
    torsoShape.lineTo(1.82, 1.65); // Right waist
    torsoShape.lineTo(2.05, 1.35); // Right ribcage flank
    torsoShape.bezierCurveTo(2.35, 0.45, 2.38, -0.75, 2.15, -0.95); // Right shoulder
    torsoShape.bezierCurveTo(1.65, -1.35, 0.52, -1.45, 0.42, -1.78); // Neck base right
    torsoShape.closePath();

    const torsoGeo = track(
      new THREE.ExtrudeGeometry(torsoShape, {
        depth: 0.78,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.14,
        bevelSegments: 4,
      })
    );
    torsoGeo.rotateX(Math.PI / 2);
    torsoGeo.translate(0, 0.39, 0);

    const torsoMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xfecdd3,
        transparent: true,
        opacity: 0.26,
        roughness: 0.45,
        depthWrite: false,
      })
    );
    const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
    torsoMesh.renderOrder = 3;
    phantomGroup.add(torsoMesh);

    const torsoOutline = new THREE.LineSegments(
      track(new THREE.EdgesGeometry(torsoGeo, 28)),
      track(new THREE.LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.24 }))
    );
    phantomGroup.add(torsoOutline);

    // 4b. Left & Right Translucent Lung Lobes inside Thorax
    const lungMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.22,
        roughness: 0.5,
        depthWrite: false,
      })
    );
    const leftLung = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.75, 20, 16).scale(0.85, 0.42, 1.35)),
      lungMat
    );
    leftLung.position.set(-0.92, 0.0, 0.05);
    const rightLung = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.75, 20, 16).scale(0.92, 0.42, 1.38)),
      lungMat
    );
    rightLung.position.set(0.95, 0.0, 0.05);
    phantomGroup.add(leftLung, rightLung);

    // 4c. Ribcage (Spine + 5 Pairs of Curved Ribs)
    const boneMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.52,
        metalness: 0.06,
        transparent: true,
        opacity: 0.72,
      })
    );
    const spineMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.16, 0.18, 2.6, 14).rotateX(Math.PI / 2)),
      boneMat
    );
    spineMesh.position.set(0, -0.28, -0.05);
    phantomGroup.add(spineMesh);

    for (let i = 0; i < 5; i++) {
      const zOff = -0.82 + i * 0.42;
      const halfSpan = 1.45 + Math.sin((i / 4) * Math.PI) * 0.25;
      [-1, 1].forEach((side) => {
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.14, -0.26, zOff),
          new THREE.Vector3(side * halfSpan, -0.04, zOff + 0.06),
          new THREE.Vector3(side * (halfSpan * 0.72), 0.28, zOff + 0.16),
          new THREE.Vector3(side * 0.22, 0.34, zOff + 0.2),
        ]);
        const ribMesh = new THREE.Mesh(track(new THREE.TubeGeometry(ribCurve, 14, 0.042, 8, false)), boneMat);
        phantomGroup.add(ribMesh);
      });
    }

    // 4d. 3D Anatomical Heart nestled in Left-Central Mediastinum
    const heartGroup = new THREE.Group();
    heartGroup.position.set(0.2, 0.03, 0.08);
    phantomGroup.add(heartGroup);

    const heartMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xe11d48,
        roughness: 0.36,
        metalness: 0.04,
        transparent: true,
        opacity: 0.78,
      })
    );
    const ventricleBody = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.56, 24, 20).scale(0.86, 0.52, 1.15)),
      heartMat
    );
    ventricleBody.rotation.y = -0.38; // Cardiac apex angled toward left-inferior
    heartGroup.add(ventricleBody);

    const atriumCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.36, 18, 16).scale(1.05, 0.55, 0.85)),
      heartMat
    );
    atriumCap.position.set(-0.18, 0.06, -0.35);
    heartGroup.add(atriumCap);

    // Ascending Aorta & Arch
    const aortaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.14, -0.28),
      new THREE.Vector3(-0.02, 0.26, -0.62),
      new THREE.Vector3(0.18, 0.18, -0.82),
    ]);
    const aortaMesh = new THREE.Mesh(track(new THREE.TubeGeometry(aortaCurve, 16, 0.11, 10, false)), heartMat);
    heartGroup.add(aortaMesh);

    // 4e. Coronary Artery Network wrapped onto Epicardial Surface of Heart
    const arteryMat = track(new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.3, metalness: 0.12 }));
    const ladCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.12, 0.26, -0.25),
      new THREE.Vector3(0.06, 0.31, 0.02),
      new THREE.Vector3(0.24, 0.26, 0.34),
      new THREE.Vector3(0.36, 0.15, 0.56),
    ]);
    const lcxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.06, 0.29, -0.18),
      new THREE.Vector3(0.32, 0.25, -0.1),
      new THREE.Vector3(0.46, 0.12, 0.14),
    ]);
    const diagCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.3, 0.06),
      new THREE.Vector3(0.3, 0.23, 0.16),
      new THREE.Vector3(0.42, 0.12, 0.36),
    ]);
    const rcaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.16, 0.24, -0.22),
      new THREE.Vector3(-0.36, 0.22, 0.04),
      new THREE.Vector3(-0.3, 0.14, 0.34),
    ]);

    const ladMesh = new THREE.Mesh(track(new THREE.TubeGeometry(ladCurve, 22, 0.042, 10, false)), arteryMat);
    const lcxMesh = new THREE.Mesh(track(new THREE.TubeGeometry(lcxCurve, 18, 0.032, 8, false)), arteryMat);
    const diagMesh = new THREE.Mesh(track(new THREE.TubeGeometry(diagCurve, 16, 0.024, 8, false)), arteryMat);
    const rcaMesh = new THREE.Mesh(track(new THREE.TubeGeometry(rcaCurve, 18, 0.032, 8, false)), arteryMat);
    heartGroup.add(ladMesh, lcxMesh, diagMesh, rcaMesh);

    // Invisible simplified proxy box for fast raycast dragging
    const dragHitProxy = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.8, 1.0, 3.6)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    phantomGroup.add(dragHitProxy);

    // -----------------------------------------------------------------------
    // 5. ANTI-SCATTER GRID (PLACED AFTER PATIENT, ABOVE DETECTOR, H.6.7)
    // -----------------------------------------------------------------------
    const gridGroup = new THREE.Group();
    gridGroup.position.set(0, Y_DETECTOR + 0.44, 0);
    scene.add(gridGroup);

    const gWidth = 6.2;
    const gDepth = 3.8;
    const gHeight = 0.28;
    const leadCount = 17;
    const alCount = 16;
    const stripPitch = gWidth / (leadCount + alCount);

    const leadInstanced = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(stripPitch * 0.44, gHeight, gDepth)),
      track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.28 })),
      leadCount
    );
    for (let i = 0; i < leadCount; i++) {
      const idx = i * 2;
      _vec3.set(-gWidth / 2 + stripPitch * (idx + 0.5), 0, 0);
      _mat4.compose(_vec3, _quat, _scale);
      leadInstanced.setMatrixAt(i, _mat4);
    }
    leadInstanced.instanceMatrix.needsUpdate = true;
    leadInstanced.computeBoundingSphere();

    const alInstanced = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(stripPitch * 1.56, gHeight, gDepth)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          metalness: 0.45,
          roughness: 0.35,
          transparent: true,
          opacity: 0.75,
        })
      ),
      alCount
    );
    for (let i = 0; i < alCount; i++) {
      const idx = i * 2 + 1;
      _vec3.set(-gWidth / 2 + stripPitch * (idx + 0.5), 0, 0);
      _mat4.compose(_vec3, _quat, _scale);
      alInstanced.setMatrixAt(i, _mat4);
    }
    alInstanced.instanceMatrix.needsUpdate = true;
    alInstanced.computeBoundingSphere();

    const gridFrame = new THREE.LineSegments(
      track(new THREE.EdgesGeometry(new THREE.BoxGeometry(gWidth + 0.08, gHeight + 0.02, gDepth + 0.08))),
      track(new THREE.LineBasicMaterial({ color: 0x0284c7 }))
    );
    gridGroup.add(leadInstanced, alInstanced, gridFrame);

    // -----------------------------------------------------------------------
    // 6. DIGITAL DETECTOR PLATE & UMBRA / PENUMBRA PROJECTION
    // -----------------------------------------------------------------------
    const detectorGroup = new THREE.Group();
    detectorGroup.position.y = Y_DETECTOR;
    scene.add(detectorGroup);

    const detectorBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.8, 0.28, 4.4)),
      track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.52, roughness: 0.38 }))
    );
    detectorBody.position.y = -0.15;
    detectorBody.receiveShadow = true;
    detectorGroup.add(detectorBody);

    const detectorSurface = new THREE.Mesh(
      track(new THREE.PlaneGeometry(6.4, 4.0).rotateX(-Math.PI / 2)),
      track(new THREE.MeshBasicMaterial({ color: 0xf8fafc }))
    );
    detectorSurface.position.y = 0.02;
    detectorGroup.add(detectorSurface);

    const penumbraMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(3.2, 1.35).rotateX(-Math.PI / 2)),
      track(new THREE.MeshBasicMaterial({ color: 0x94a3b8 }))
    );
    penumbraMesh.position.y = 0.04;
    detectorGroup.add(penumbraMesh);

    const umbraMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.6, 0.85).rotateX(-Math.PI / 2)),
      track(new THREE.MeshBasicMaterial({ color: 0x1e293b }))
    );
    umbraMesh.position.y = 0.06;
    detectorGroup.add(umbraMesh);

    // -----------------------------------------------------------------------
    // 7. PRE-ALLOCATED DYNAMIC RAY BUFFERS
    // -----------------------------------------------------------------------
    const beamConeGeo = track(new THREE.BufferGeometry());
    beamConeGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(48 * 3), 3));
    const primaryBeamMesh = new THREE.Mesh(
      beamConeGeo,
      track(
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.15,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    scene.add(primaryBeamMesh);

    const edgeGeo = track(new THREE.BufferGeometry());
    edgeGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
    const edgeRaysLine = new THREE.LineSegments(
      edgeGeo,
      track(new THREE.LineBasicMaterial({ color: 0xd97706 }))
    );
    scene.add(edgeRaysLine);

    const MAX_PRIMARY_RAYS = 15;
    const priGeo = track(new THREE.BufferGeometry());
    priGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_PRIMARY_RAYS * 2 * 3), 3));
    const primaryRaysLine = new THREE.LineSegments(
      priGeo,
      track(new THREE.LineBasicMaterial({ color: 0xeab308, transparent: true, opacity: 0.52 }))
    );
    scene.add(primaryRaysLine);

    const MAX_SCATTER_RAYS = 24;
    const scBlkGeo = track(new THREE.BufferGeometry());
    scBlkGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_SCATTER_RAYS * 2 * 3), 3));
    const scatterBlockedLine = new THREE.LineSegments(
      scBlkGeo,
      track(new THREE.LineBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.86 }))
    );
    scene.add(scatterBlockedLine);

    const scPassGeo = track(new THREE.BufferGeometry());
    scPassGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_SCATTER_RAYS * 2 * 3), 3));
    const scatterPassedLine = new THREE.LineSegments(
      scPassGeo,
      track(new THREE.LineBasicMaterial({ color: 0xea580c, transparent: true, opacity: 0.78 }))
    );
    scene.add(scatterPassedLine);

    const impactGeo = track(new THREE.BufferGeometry());
    impactGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_SCATTER_RAYS * 3), 3));
    const scatterImpactPoints = new THREE.Points(
      impactGeo,
      track(new THREE.PointsMaterial({ color: 0xdc2626, size: 0.14 }))
    );
    scene.add(scatterImpactPoints);

    // -----------------------------------------------------------------------
    // 8. 3D PROJECTED DOM ANNOTATIONS (CLEAN, NO PULSE, NO LEFT ACCENT BAR)
    // -----------------------------------------------------------------------
    annoLayer.innerHTML = "";
    const labels: LabelEntry[] = [
      { id: "electron", text: "Chùm electron", color: "#15803d", getWorldPos: () => new THREE.Vector3(-1.35, Y_ANODE + 0.58, 0) },
      { id: "anode", text: "Anode quay & Tiêu điểm (s)", color: "#b45309", getWorldPos: () => new THREE.Vector3(0.55, Y_ANODE + 1.18, 0) },
      { id: "collimator", text: "Khẩu độ chuẩn trực Chì", color: "#0369a1", getWorldPos: () => new THREE.Vector3(-2.75, Y_COLLIMATOR + 0.35, 0.5) },
      { id: "phantom", text: "Cơ thể → Trái tim & Mạch vành (kéo để chỉnh d₂)", color: "#be123c", getWorldPos: (p: XRayParams) => new THREE.Vector3(2.95, computePhantomY(p.d1, p.d2), 0) },
      { id: "scatter", text: "Tia X tán xạ Compton", color: "#dc2626", getWorldPos: (p: XRayParams) => new THREE.Vector3(-1.9, (computePhantomY(p.d1, p.d2) + Y_DETECTOR) * 0.52, 0.35) },
      { id: "grid", text: "Tấm chống tán xạ (Chì – Nhôm)", color: "#334155", getWorldPos: () => new THREE.Vector3(3.35, Y_DETECTOR + 0.48, 0.5) },
      { id: "detector", text: "Bộ thu (Bóng tối & Bóng nửa tối)", color: "#0f172a", getWorldPos: () => new THREE.Vector3(0, Y_DETECTOR - 0.52, 2.2) },
    ].map((def) => {
      const el = document.createElement("div");
      el.className =
        "absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-white/95 border border-slate-300 rounded px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shadow-sm";
      el.style.color = def.color;
      el.textContent = def.text;
      annoLayer.appendChild(el);
      return { ...def, el };
    });

    // -----------------------------------------------------------------------
    // 9. SYNC GEOMETRY WITH PHYSICS PARAMETERS
    // -----------------------------------------------------------------------
    let targetGridX = paramsRef.current.gridEnabled ? 0 : -6.8;

    const setSeg = (arr: Float32Array, idx: number, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
      const o = idx * 6;
      arr[o] = x1; arr[o + 1] = y1; arr[o + 2] = z1;
      arr[o + 3] = x2; arr[o + 4] = y2; arr[o + 5] = z2;
    };

    const syncScene = (p: XRayParams) => {
      const objY = computePhantomY(p.d1, p.d2);
      phantomGroup.position.y = objY;

      // Coronary artery contrast visual (Iodine Z=53 vs unenhanced cardiac tissue)
      arteryMat.color.setHex(p.contrastAgent ? 0x7f1d1d : 0xf43f5e);

      // Focal spot scaling along the 19° bevel + thermal state (rotating focal track vs stationary hotspot)
      const visualS = 0.14 + ((p.s - 0.2) / 3.8) * 1.35;
      focalSpotMesh.scale.set(1, visualS / 0.28, 1);
      focalSpotMat.color.setHex(!p.anodeRotating ? 0xdc2626 : p.s < 0.6 ? 0xef4444 : 0xf97316);
      focalTrackRingMat.opacity = p.anodeRotating ? 0.42 : 0.06;
      focalTrackRingMat.color.setHex(p.anodeRotating ? 0xfb923c : 0x64748b);
      electronPointsMat.size = 0.08 + ((p.mA - 50) / 350) * 0.09;

      // Collimator opening
      const halfOpening = p.collimatorNarrow ? 0.95 : 2.15;
      leftLeadBlade.position.x = -halfOpening - 1.3;
      rightLeadBlade.position.x = halfOpening + 1.3;

      targetGridX = p.gridEnabled ? 0 : -6.8;

      // Geometric Umbra & Penumbra widths
      const halfS = visualS * 0.5;
      const objHalfW = 1.3;
      const tProj = (Y_ANODE - Y_DETECTOR) / (Y_ANODE - objY);

      const xLeftInner = halfS + (-objHalfW - halfS) * tProj;
      const xLeftOuter = -halfS + (-objHalfW + halfS) * tProj;
      const xRightInner = -halfS + (objHalfW + halfS) * tProj;
      const xRightOuter = halfS + (objHalfW - halfS) * tProj;

      const umbraW = Math.max(0.18, xRightInner - xLeftInner);
      const penumbraW = Math.max(umbraW + 0.04, xRightOuter - xLeftOuter);

      umbraMesh.scale.set(umbraW / 2.6, 1, 1);
      penumbraMesh.scale.set(penumbraW / 3.2, 1, 1);

      const edgeArr = edgeRaysLine.geometry.attributes.position.array as Float32Array;
      setSeg(edgeArr, 0, halfS, Y_ANODE, 0, xLeftInner, Y_DETECTOR + 0.06, 0);
      setSeg(edgeArr, 1, -halfS, Y_ANODE, 0, xLeftOuter, Y_DETECTOR + 0.06, 0);
      setSeg(edgeArr, 2, -halfS, Y_ANODE, 0, xRightInner, Y_DETECTOR + 0.06, 0);
      setSeg(edgeArr, 3, halfS, Y_ANODE, 0, xRightOuter, Y_DETECTOR + 0.06, 0);
      edgeRaysLine.geometry.attributes.position.needsUpdate = true;

      const ratioColDet = (Y_ANODE - Y_DETECTOR) / (Y_ANODE - Y_COLLIMATOR);
      const halfBeamDet = Math.min(3.1, halfOpening * ratioColDet * 0.74 + halfS * 0.6);

      updateBeamConeVertices(
        primaryBeamMesh.geometry.attributes.position.array as Float32Array,
        halfS,
        Y_ANODE,
        halfOpening,
        Y_COLLIMATOR,
        halfBeamDet,
        Y_DETECTOR + 0.04
      );
      primaryBeamMesh.geometry.attributes.position.needsUpdate = true;

      const priArr = primaryRaysLine.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < MAX_PRIMARY_RAYS; i++) {
        const frac = (i / (MAX_PRIMARY_RAYS - 1)) * 2 - 1;
        setSeg(priArr, i, frac * halfS * 0.85, Y_ANODE, 0, frac * halfBeamDet * 0.94, Y_DETECTOR + 0.05, 0);
      }
      primaryRaysLine.geometry.attributes.position.needsUpdate = true;

      const activeScatter = Math.round(8 + ((p.U - 40) / 80) * 10 + (p.collimatorNarrow ? 0 : 6));
      const blkArr = scatterBlockedLine.geometry.attributes.position.array as Float32Array;
      const passArr = scatterPassedLine.geometry.attributes.position.array as Float32Array;
      const impArr = scatterImpactPoints.geometry.attributes.position.array as Float32Array;
      const yGridTop = Y_DETECTOR + 0.58;

      for (let i = 0; i < MAX_SCATTER_RAYS; i++) {
        if (i >= activeScatter) {
          setSeg(blkArr, i, 0, 0, 0, 0, 0, 0);
          setSeg(passArr, i, 0, 0, 0, 0, 0, 0);
          impArr[i * 3] = 0; impArr[i * 3 + 1] = -99; impArr[i * 3 + 2] = 0;
          continue;
        }
        const seed = (i + 1) * 2.39996;
        const sx = Math.sin(seed * 4.1) * Math.min(halfOpening * 0.9, 2.0);
        const sz = Math.cos(seed * 3.3) * 0.85;
        const angle = (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 5) * 0.11);

        if (p.gridEnabled) {
          const isBlocked = i % 8 !== 0;
          const targetY = isBlocked ? yGridTop : Y_DETECTOR + 0.06;
          const effAngle = isBlocked ? angle : angle * 0.2;
          const ex = sx + Math.tan(effAngle) * (objY - targetY);
          const ez = sz + Math.sin(seed * 2.7) * 0.45;

          if (isBlocked) {
            setSeg(blkArr, i, sx, objY - 0.1, sz, ex, targetY, ez);
            setSeg(passArr, i, 0, 0, 0, 0, 0, 0);
            impArr[i * 3] = ex; impArr[i * 3 + 1] = targetY; impArr[i * 3 + 2] = ez;
          } else {
            setSeg(blkArr, i, 0, 0, 0, 0, 0, 0);
            setSeg(passArr, i, sx, objY - 0.1, sz, ex, targetY, ez);
            impArr[i * 3] = 0; impArr[i * 3 + 1] = -99; impArr[i * 3 + 2] = 0;
          }
        } else {
          const targetY = Y_DETECTOR + 0.06;
          const ex = sx + Math.tan(angle) * (objY - targetY);
          const ez = sz + Math.sin(seed * 2.7) * 0.65;
          setSeg(blkArr, i, 0, 0, 0, 0, 0, 0);
          setSeg(passArr, i, sx, objY - 0.1, sz, ex, targetY, ez);
          impArr[i * 3] = 0; impArr[i * 3 + 1] = -99; impArr[i * 3 + 2] = 0;
        }
      }
      scatterBlockedLine.geometry.attributes.position.needsUpdate = true;
      scatterPassedLine.geometry.attributes.position.needsUpdate = true;
      scatterImpactPoints.geometry.attributes.position.needsUpdate = true;
    };

    syncSceneRef.current = syncScene;
    syncScene(paramsRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // -----------------------------------------------------------------------
    // 10. DIRECT 3D PHANTOM DRAG INTERACTION (RAYCASTER)
    // -----------------------------------------------------------------------
    let dragging = false;
    let dragStartY = 0;
    let dragStartD2 = 10;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      updatePointer(ev);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObject(dragHitProxy, false);
      if (hits.length > 0) {
        dragging = true;
        controls.enabled = false;
        setIsDraggingPhantom(true);
        _dragPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(_vec3).negate(), hits[0].point);
        _raycaster.ray.intersectPlane(_dragPlane, _dragHit);
        dragStartY = _dragHit.y;
        dragStartD2 = paramsRef.current.d2;
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      updatePointer(ev);
      if (dragging) {
        _raycaster.setFromCamera(_pointer, camera);
        if (_raycaster.ray.intersectPlane(_dragPlane, _dragHit)) {
          const dy = _dragHit.y - dragStartY;
          const nextD2 = Math.round(clamp(dragStartD2 + dy * 10, PARAM_BOUNDS.d2.min, PARAM_BOUNDS.d2.max));
          if (nextD2 !== paramsRef.current.d2) {
            onChangeRef.current((prev) => ({ ...prev, d2: nextD2 }), true);
          }
        }
        return;
      }

      // Hover cursor affordance over phantom
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObject(dragHitProxy, false);
      renderer.domElement.style.cursor = hits.length > 0 ? "ns-resize" : "grab";
    };

    const onPointerUp = () => {
      if (dragging) {
        dragging = false;
        controls.enabled = true;
        setIsDraggingPhantom(false);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // -----------------------------------------------------------------------
    // 11. CONTEXT LOSS & RESIZE HANDLING
    // -----------------------------------------------------------------------
    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError("Ngữ cảnh đồ họa WebGL tạm gián đoạn. Vui lòng tải lại hoặc chuyển sang tab So sánh.");
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const onResize = () => {
      if (!container.clientWidth || !container.clientHeight) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    // -----------------------------------------------------------------------
    // 12. PACED ANIMATION LOOP (GPU rAF vs SOFTWARE-WEBGL afterDraw)
    // -----------------------------------------------------------------------
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const p = paramsRef.current;

      // Spin rotating Tungsten-Rhenium anode disc smoothly 360° around fixed horizontal X-axis (zero wobble)
      if (p.anodeRotating) {
        anodeSpinGroup.rotation.x += dt * 14.0;
      }

      // Animate electron beam from Cathode (-1.74) to Anode (0.0)
      const beamSpeed = 1.6 + (p.U / 120) * 2.4;
      const spread = 0.03 + ((p.s - 0.2) / 3.8) * 0.18;
      const eArr = eGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < ELECTRON_COUNT; i++) {
        electronProgress[i] += dt * beamSpeed;
        if (electronProgress[i] > 1) electronProgress[i] -= 1;
        const t = electronProgress[i];
        eArr[i * 3] = -1.74 + t * 1.74;
        eArr[i * 3 + 1] = Y_ANODE + Math.sin(i * 1.9 + elapsed * 7) * spread * (0.25 + 0.75 * t);
        eArr[i * 3 + 2] = Math.cos(i * 2.3 + elapsed * 7) * spread * (0.25 + 0.75 * t);
      }
      eGeo.attributes.position.needsUpdate = true;

      // Exponential damping for Anti-scatter Grid sliding
      gridGroup.position.x = THREE.MathUtils.damp(gridGroup.position.x, targetGridX, 8, dt);

      // Exponential damping for Camera Preset Transitions
      if (cameraRequestRef.current) {
        const { pos, look } = cameraRequestRef.current;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, pos.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, pos.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, pos.z, 6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, look.x, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, look.y, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, look.z, 6, dt);
        if (camera.position.distanceTo(pos) < 0.05) {
          cameraRequestRef.current = null;
        }
      }

      controls.update();

      // Update projected 3D labels
      if (showLabelsRef.current) {
        annoLayer.style.opacity = "1";
        const w = container.clientWidth;
        const h = container.clientHeight;
        for (const item of labels) {
          if (item.id === "grid" && !p.gridEnabled) {
            item.el.style.display = "none";
            continue;
          }
          item.el.style.display = "block";
          _vec3.copy(item.getWorldPos(p)).project(camera);
          if (_vec3.z > 1) {
            item.el.style.opacity = "0";
          } else {
            const x = (_vec3.x * 0.5 + 0.5) * w;
            const y = (-_vec3.y * 0.5 + 0.5) * h;
            if (x < 16 || x > w - 16 || y < 16 || y > h - 16) {
              item.el.style.opacity = "0";
            } else {
              item.el.style.left = `${x}px`;
              item.el.style.top = `${y}px`;
              item.el.style.opacity = "1";
            }
          }
        }
      } else {
        annoLayer.style.opacity = "0";
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const switchCamera = (key: CameraPresetKey) => {
    setCamView(key);
    const map: Record<CameraPresetKey, { pos: [number, number, number]; look: [number, number, number] }> = {
      overview: { pos: [11.4, 2.0, 12.6], look: [0, 0.35, 0] },
      optics: { pos: [0, -0.35, 13.6], look: [0, -0.5, 0] },
      anode: { pos: [-0.2, Y_ANODE + 0.35, 5.2], look: [-0.2, Y_ANODE - 0.1, 0] },
      grid: { pos: [3.4, Y_DETECTOR + 1.65, 4.4], look: [0, Y_DETECTOR + 0.3, 0] },
    };
    const cfg = map[key];
    cameraRequestRef.current = {
      pos: new THREE.Vector3(...cfg.pos),
      look: new THREE.Vector3(...cfg.look),
    };
  };

  const qualityStyle =
    metrics.qualityLevel === "optimal"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : metrics.qualityLevel === "warning"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-red-50 text-red-800 border-red-200";

  return (
    <div className="relative w-full h-full flex flex-col lg:flex-row overflow-hidden bg-[#EEF2F6]">
      {/* 3D STAGE */}
      <div className="relative flex-1 h-full overflow-hidden">
        <div ref={mountRef} className="w-full h-full touch-none select-none" />
        <div ref={annotationsRef} className="absolute inset-0 pointer-events-none overflow-hidden transition-opacity duration-150" />

        {webglError && (
          <div className="absolute inset-0 z-30 bg-slate-50 flex items-center justify-center p-6">
            <div className="max-w-md bg-white border border-slate-200 rounded-lg p-5 text-center space-y-2 shadow-sm">
              <p className="text-sm font-semibold text-red-700">{webglError}</p>
              <p className="text-xs text-slate-600">
                Các công thức tính toán, đồ họa Detector 2D và các tab So sánh / Sơ đồ SVG vẫn hoạt động đầy đủ.
              </p>
            </div>
          </div>
        )}

        {/* Top-Left Camera Angle Switcher & Presentation Tools */}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-20 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto bg-white border border-slate-200 rounded-md p-1 shadow-sm">
            {(
              [
                { key: "overview", label: "Tổng thể 3D" },
                { key: "optics", label: "Quang hình (H.6.5)" },
                { key: "anode", label: "Anode quay (H.6.6)" },
                { key: "grid", label: "Lưới Chì–Nhôm (H.6.7)" },
              ] as const
            ).map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => switchCamera(btn.key)}
                className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  camView === btn.key
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:border-sky-600 shadow-sm whitespace-nowrap cursor-pointer"
            >
              {showLabels ? <Eye className="w-3.5 h-3.5 text-sky-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
              {showLabels ? "Ẩn nhãn 3D" : "Hiện nhãn 3D"}
            </button>

            <button
              type="button"
              onClick={onOpenNotes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-50 border border-amber-300 text-amber-900 hover:bg-amber-100 shadow-sm whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Ghi chú thuyết trình
            </button>

            <button
              type="button"
              onClick={() => setShowSideReadout((v) => !v)}
              title="Ẩn/Hiện bảng kết quả"
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:border-sky-600 shadow-sm whitespace-nowrap cursor-pointer"
            >
              {showSideReadout ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
              {showSideReadout ? "Thu gọn số liệu" : "Mở số liệu"}
            </button>
          </div>
        </div>

        {/* Bottom-Left Compact Ray Color Legend (Hidden when dock is expanded on small height to prevent overlap) */}
        <div
          className={`hidden md:block absolute left-3 z-10 bg-white border border-slate-200 rounded-md px-3 py-2 text-[11px] space-y-1 shadow-sm transition-all duration-200 ${
            dockCollapsed ? "bottom-12" : "bottom-[178px]"
          }`}
        >
          <div className="font-semibold text-slate-900 pb-0.5 border-b border-slate-100">
            Ký hiệu tia &amp; thao tác 3D
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <span className="w-3.5 h-1 bg-emerald-600 inline-block shrink-0" />
            <span>Chùm electron gia tốc (e⁻)</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <span className="w-3.5 h-1 bg-amber-500 inline-block shrink-0" />
            <span>Tia X sơ cấp &amp; tia biên quang hình</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <span className="w-3.5 h-1 bg-red-600 inline-block shrink-0" />
            <span>Tia X tán xạ Compton</span>
          </div>
          <div className="text-[10.5px] text-slate-500 pt-0.5">
            {isDraggingPhantom
              ? "Đang kéo khoảng cách d₂ trực tiếp..."
              : "Kéo khối cơ thể lên/xuống để đổi d₂ · Xoay bằng chuột trái"}
          </div>
        </div>

        {/* COLLAPSIBLE BOTTOM CONTROL DOCK */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 bottom-2.5 w-[min(940px,96%)] z-20 transition-transform duration-200`}
        >
          <div className="flex justify-center mb-1">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-md text-[11px] font-semibold bg-white border border-b-0 border-slate-200 text-slate-700 hover:text-sky-700 shadow-sm cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  Mở bảng điều khiển thông số
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  Thu gọn bảng điều khiển (Xem toàn cảnh 3D)
                </>
              )}
            </button>
          </div>

          {!dockCollapsed && (
            <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-md space-y-2.5">
              {/* Row 1: 3 Textbook Presets + Quick Switches */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 mr-1">Kịch bản SGK:</span>
                  {(["wide", "narrow", "grid"] as PresetKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onSelectPreset(key)}
                      className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                        activePreset === key
                          ? "bg-sky-600 border-sky-600 text-white"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-500 hover:text-sky-700"
                      }`}
                    >
                      {TEXTBOOK_PRESETS[key].label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={onReset}
                    title="Khôi phục mặc định"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                </div>

                {/* Hardware & Clinical Toggles */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeParams((p) => ({ ...p, anodeRotating: !p.anodeRotating }), true)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      params.anodeRotating
                        ? "bg-amber-50 border-amber-300 text-amber-900"
                        : "bg-red-50 border-red-300 text-red-800"
                    }`}
                  >
                    Anode: {params.anodeRotating ? "QUAY" : "ĐỨNG YÊN"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeParams((p) => ({ ...p, collimatorNarrow: !p.collimatorNarrow }), true)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      params.collimatorNarrow
                        ? "bg-sky-50 border-sky-300 text-sky-800"
                        : "bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    Chuẩn trực Chì: {params.collimatorNarrow ? "HẸP" : "MỞ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeParams((p) => ({ ...p, gridEnabled: !p.gridEnabled }), true)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      params.gridEnabled
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-red-50 border-red-200 text-red-700"
                    }`}
                  >
                    Lưới Pb–Al: {params.gridEnabled ? "BẬT" : "TẮT"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeParams((p) => ({ ...p, contrastAgent: !p.contrastAgent }), true)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      params.contrastAgent
                        ? "bg-rose-50 border-rose-200 text-rose-800"
                        : "bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    Cản quang Iod: {params.contrastAgent ? "CÓ" : "KHÔNG"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeParams((p) => ({ ...p, patientMotion: !p.patientMotion }), true)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      params.patientMotion
                        ? "bg-amber-50 border-amber-300 text-amber-800"
                        : "bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    Cử động: {params.patientMotion ? "CÓ" : "NÍN THỞ"}
                  </button>
                </div>
              </div>

              {/* Row 2: 5 Clamped Physics Sliders */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="slider-s" className="font-semibold text-slate-800">
                      Tiêu điểm (s)
                    </label>
                    <span className="font-mono font-bold tabular-nums text-amber-700">{params.s.toFixed(1)} mm</span>
                  </div>
                  <input
                    id="slider-s"
                    type="range"
                    className="lab-slider"
                    min={PARAM_BOUNDS.s.min}
                    max={PARAM_BOUNDS.s.max}
                    step={PARAM_BOUNDS.s.step}
                    value={params.s}
                    onChange={(e) => onChangeParams((p) => ({ ...p, s: parseFloat(e.target.value) }), true)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="slider-d1" className="font-semibold text-slate-800">
                      Nguồn – Vật (d₁)
                    </label>
                    <span className="font-mono font-bold tabular-nums text-sky-700">{params.d1} cm</span>
                  </div>
                  <input
                    id="slider-d1"
                    type="range"
                    className="lab-slider"
                    min={PARAM_BOUNDS.d1.min}
                    max={PARAM_BOUNDS.d1.max}
                    step={PARAM_BOUNDS.d1.step}
                    value={params.d1}
                    onChange={(e) => onChangeParams((p) => ({ ...p, d1: parseInt(e.target.value, 10) }), true)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="slider-d2" className="font-semibold text-slate-800">
                      Vật – Bộ thu (d₂)
                    </label>
                    <span className="font-mono font-bold tabular-nums text-sky-700">{params.d2} cm</span>
                  </div>
                  <input
                    id="slider-d2"
                    type="range"
                    className="lab-slider"
                    min={PARAM_BOUNDS.d2.min}
                    max={PARAM_BOUNDS.d2.max}
                    step={PARAM_BOUNDS.d2.step}
                    value={params.d2}
                    onChange={(e) => onChangeParams((p) => ({ ...p, d2: parseInt(e.target.value, 10) }), true)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="slider-U" className="font-semibold text-slate-800">
                      Điện áp (U)
                    </label>
                    <span className="font-mono font-bold tabular-nums text-slate-900">{params.U} kV</span>
                  </div>
                  <input
                    id="slider-U"
                    type="range"
                    className="lab-slider"
                    min={PARAM_BOUNDS.U.min}
                    max={PARAM_BOUNDS.U.max}
                    step={PARAM_BOUNDS.U.step}
                    value={params.U}
                    onChange={(e) => onChangeParams((p) => ({ ...p, U: parseInt(e.target.value, 10) }), true)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="slider-mA" className="font-semibold text-slate-800">
                      Dòng ống (mA)
                    </label>
                    <span className="font-mono font-bold tabular-nums text-emerald-700">{params.mA} mA</span>
                  </div>
                  <input
                    id="slider-mA"
                    type="range"
                    className="lab-slider"
                    min={PARAM_BOUNDS.mA.min}
                    max={PARAM_BOUNDS.mA.max}
                    step={PARAM_BOUNDS.mA.step}
                    value={params.mA}
                    onChange={(e) => onChangeParams((p) => ({ ...p, mA: parseInt(e.target.value, 10) }), true)}
                  />
                </div>
              </div>

              {metrics.thermalWarning && (
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-red-50 border border-red-200 text-[11px] text-red-800 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-600" />
                  <span>{metrics.thermalWarningText}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COMPACT DIAGNOSTIC & FORMULA RAIL */}
      {showSideReadout && (
        <aside className="w-full lg:w-[330px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 overflow-y-auto p-4 space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <h2 className="text-xs font-semibold text-slate-900">Ảnh thu trên Detector</h2>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${qualityStyle}`}>
                {metrics.qualityText}
              </span>
            </div>

            <div className="flex items-start gap-3">
              <DetectorCanvas params={params} metrics={metrics} />
              <div className="flex-1 text-[11.5px] space-y-1.5">
                <div className="flex justify-between border-b border-slate-100 pb-1">
                  <span className="text-slate-500">Bóng nửa tối U<sub>g</sub></span>
                  <span className="font-mono font-bold tabular-nums text-amber-700">{metrics.Ug.toFixed(3)} mm</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1">
                  <span className="text-slate-500">Độ phóng đại M</span>
                  <span className="font-mono font-bold tabular-nums text-slate-900">{metrics.magnification.toFixed(2)}×</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1" title="SF = Is / (Ip + Is)">
                  <span className="text-slate-500">Tỉ phần tán xạ (SF)</span>
                  <span className="font-mono font-bold tabular-nums text-slate-900">
                    {metrics.scatterFractionPct.toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1" title="I_mạch / I₀ = e^(-μ·x)">
                  <span className="text-slate-500">Truyền qua mạch</span>
                  <span className="font-mono font-bold tabular-nums text-sky-700">
                    {metrics.vesselTransmissionPct.toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between pb-0.5">
                  <span className="text-slate-500">Tương phản mạch</span>
                  <span className="font-mono font-bold tabular-nums text-emerald-700">
                    {metrics.vesselContrastPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[11.5px] text-slate-600 leading-relaxed">{metrics.diagnosticNote}</p>
          </div>

          {/* 4 Live Computed Physics Formulas */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-900">Công thức &amp; Mô hình Vật lý (Đồng bộ)</h3>

            <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-0.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-medium text-slate-700">1. Bóng nửa tối &amp; Phóng đại</span>
                <span className="font-mono font-bold tabular-nums text-amber-700">
                  {metrics.Ug.toFixed(3)} mm · {metrics.magnification.toFixed(2)}×
                </span>
              </div>
              <div className="font-mono text-[11px] text-sky-700">
                U<sub>g</sub> = s·(d<sub>2</sub>/d<sub>1</sub>) · M = (d<sub>1</sub>+d<sub>2</sub>)/d<sub>1</sub>
              </div>
            </div>

            <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-0.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-medium text-slate-700">2. Động năng e⁻ &amp; Tiêu điểm đường (19°)</span>
                <span className="font-mono font-bold tabular-nums text-slate-900">{metrics.WdKeV} keV</span>
              </div>
              <div className="font-mono text-[11px] text-sky-700">
                W<sub>đ</sub> = e|U| = {(metrics.WdJoules * 1e14).toFixed(2)}×10⁻¹⁴ J · P = {metrics.tubePowerKw.toFixed(1)} kW
              </div>
              <div className="text-[10.5px] text-slate-600 tabular-nums">
                Thực: <span className="font-mono font-semibold">{metrics.actualFocalSpotMm.toFixed(2)} mm</span> → Biểu kiến: <span className="font-mono font-semibold">{params.s.toFixed(1)} mm</span> · Nhiệt đỉnh: <span className={`font-mono font-semibold ${metrics.anodePeakTempC > 2600 ? "text-red-700" : "text-amber-700"}`}>~{metrics.anodePeakTempC}°C</span>
              </div>
            </div>

            <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-0.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-medium text-slate-700">3. Phổ Duane–Hunt &amp; Thông lượng</span>
                <span className="font-mono font-bold tabular-nums text-slate-900">{metrics.lambdaMinPm.toFixed(1)} pm</span>
              </div>
              <div className="font-mono text-[11px] text-sky-700">
                λ<sub>min</sub> = hc/(e|U|) · E<sub>eff</sub> ≈ {metrics.effectiveEnergyKeV.toFixed(0)} keV · {params.mA} mA
              </div>
            </div>

            <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-0.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-medium text-slate-700">4. Suy giảm I = I₀·e⁻ᵘˣ &amp; Lưới Pb–Al</span>
                <span className="font-mono font-bold tabular-nums text-slate-900">
                  SPR: {metrics.scatterToPrimaryPct.toFixed(0)}%
                </span>
              </div>
              <div className="text-[10.5px] text-slate-600 leading-snug tabular-nums">
                Mô giả định tại E<sub>eff</sub>={metrics.effectiveEnergyKeV.toFixed(0)} keV (x<sub>Pb</sub>=2.4mm, x<sub>Al</sub>=2.2mm): Pb{" "}
                <span className="font-mono font-semibold text-red-700">
                  {metrics.leadScatterTransmissionPct.toFixed(2)}%
                </span>{" "}
                · Al{" "}
                <span className="font-mono font-semibold text-emerald-700">
                  {metrics.alPrimaryTransmissionPct.toFixed(1)}%
                </span>
                ; Mô mềm {metrics.softTransmissionPct.toFixed(1)}% vs Mạch {metrics.vesselTransmissionPct.toFixed(1)}%.
              </div>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
