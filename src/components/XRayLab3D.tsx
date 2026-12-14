import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  AlertTriangle,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
} from "lucide-react";
import { useAppSettings } from "../i18n/AppContext";
import { getCopy, getLocalizedQuality } from "../i18n/translations";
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
  onOpenStudyGuide: () => void;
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
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 508, 92);

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 40; i++) {
      const x = 36 + i * 11;
      const tickH = i % 5 === 0 ? 30 : 15;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, tickH);
      ctx.stroke();
    }
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 18px monospace";
    ctx.fillText("COLLIMATOR FIELD (mm)", 36, 68);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 16px monospace";
    ctx.fillText("Pb-APERTURE", 356, 68);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
    grad.addColorStop(0, "rgba(15, 23, 42, 0.42)");
    grad.addColorStop(0.6, "rgba(15, 23, 42, 0.14)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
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
  onOpenStudyGuide,
}: XRayLab3DProps) {
  const { lang, theme } = useAppSettings();
  const copy = getCopy(lang);
  const localizedQuality = getLocalizedQuality(
    lang,
    metrics.qualityLevel,
    params.patientMotion,
    params.gridEnabled,
    params.collimatorNarrow,
    metrics.totalBlurMm
  );

  const mountRef = useRef<HTMLDivElement | null>(null);
  const annotationsRef = useRef<HTMLDivElement | null>(null);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [camView, setCamView] = useState<CameraPresetKey>("overview");
  const [showLabels, setShowLabels] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [showSideReadout, setShowSideReadout] = useState(true);
  const [isDraggingPhantom, setIsDraggingPhantom] = useState(false);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const onChangeRef = useRef(onChangeParams);
  onChangeRef.current = onChangeParams;
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const langRef = useRef(lang);
  langRef.current = lang;

  const cameraRequestRef = useRef<{ pos: THREE.Vector3; look: THREE.Vector3 } | null>(null);

  // Sync imperative 3D updates without recreating WebGL context
  const syncSceneRef = useRef<((p: XRayParams) => void) | null>(null);
  const syncVisualAppearanceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    syncSceneRef.current?.(params);
  }, [params]);

  useEffect(() => {
    syncVisualAppearanceRef.current?.();
  }, [theme, lang]);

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
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialBg = themeRef.current === "dark" ? 0x0b1220 : 0xeef2f6;
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.Fog(initialBg, 24, 52);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const initialAspect = width / height;
    const initialFov = initialAspect < 1 ? clamp(39 / Math.pow(initialAspect, 0.42), 39, 58) : 39;
    const camera = new THREE.PerspectiveCamera(initialFov, initialAspect, 0.1, 100);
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

    // Balanced 3-point hospital studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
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

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.48);
    rimLight.position.set(-9, 5, -9);
    scene.add(rimLight);

    // Disposables tracking
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // -----------------------------------------------------------------------
    // 1. DIAGNOSTIC RADIOGRAPHY ROOM FLOOR & VERTICAL GANTRY COLUMN
    // -----------------------------------------------------------------------
    const benchY = Y_DETECTOR - 0.62;
    const benchMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.08 }));
    const benchBase = new THREE.Mesh(track(new THREE.BoxGeometry(12.2, 0.24, 8.2)), benchMat);
    benchBase.position.set(-0.5, benchY, 0);
    benchBase.receiveShadow = true;
    scene.add(benchBase);

    const floorRailMat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.26 }));
    [-2.4, -0.7].forEach((zPos) => {
      const floorRail = new THREE.Mesh(track(new THREE.BoxGeometry(11.4, 0.06, 0.16)), floorRailMat);
      floorRail.position.set(-0.5, benchY + 0.15, zPos);
      scene.add(floorRail);
    });

    const contactShadowTex = track(createContactShadowTexture());
    const contactShadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(9.0, 6.2).rotateX(-Math.PI / 2)),
      track(new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.42 }))
    );
    contactShadow.position.set(0, benchY + 0.13, 0);
    scene.add(contactShadow);

    const floorGrid = new THREE.GridHelper(26, 26, 0x94a3b8, 0xcbd5e1);
    floorGrid.position.y = benchY - 0.14;
    scene.add(floorGrid);

    // Heavy Hospital Radiographic Column & Counterweight Carriage
    const gantryWhiteMat = track(new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.12, clearcoat: 0.45 }));
    const gantrySteelMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.24 }));

    const gantryPedestal = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.34, 1.55)), gantrySteelMat);
    gantryPedestal.position.set(-4.35, benchY + 0.29, -1.55);
    gantryPedestal.castShadow = true;
    scene.add(gantryPedestal);

    const railColumn = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 11.9, 0.44)), gantryWhiteMat);
    railColumn.position.set(-4.35, 0.95, -1.55);
    railColumn.castShadow = true;
    scene.add(railColumn);

    [-0.18, 0.18].forEach((zOff) => {
      const trackBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 11.8, 0.08)), gantrySteelMat);
      trackBar.position.set(-4.04, 0.95, -1.55 + zOff);
      scene.add(trackBar);
    });

    // Upper Tube-Head Cantilever Arm & Yoke Bracket
    const ANODE_AXIS_Y = Y_ANODE + 0.52;
    const upperArm = new THREE.Mesh(track(new THREE.BoxGeometry(4.15, 0.26, 0.36)), gantryWhiteMat);
    upperArm.position.set(-2.35, ANODE_AXIS_Y + 0.12, -1.55);
    upperArm.castShadow = true;
    scene.add(upperArm);

    const yokeStem = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.28, 1.48)), gantrySteelMat);
    yokeStem.position.set(-0.2, ANODE_AXIS_Y + 0.12, -0.86);
    yokeStem.castShadow = true;
    scene.add(yokeStem);

    const goniometerDial = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 24).rotateX(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.4, roughness: 0.35 }))
    );
    goniometerDial.position.set(-0.2, ANODE_AXIS_Y + 0.12, -0.08);
    scene.add(goniometerDial);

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
    // 2. CLINICAL CUTAWAY LEAD-LINED X-RAY TUBE HOUSING + VACUUM TUBE ASSEMBLY
    // -----------------------------------------------------------------------
    const tubeGroup = new THREE.Group();
    scene.add(tubeGroup);

    // Outer cutaway cylindrical protective housing (front +Z open so interior tube mechanics remain visible)
    const tubeShellGeo = track(
      new THREE.CylinderGeometry(1.66, 1.66, 5.7, 40, 1, true, Math.PI * 0.42, Math.PI * 1.48)
    );
    tubeShellGeo.rotateZ(Math.PI / 2);
    const tubeShellMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        metalness: 0.22,
        roughness: 0.34,
        clearcoat: 0.4,
        side: THREE.DoubleSide,
      })
    );
    const tubeShell = new THREE.Mesh(tubeShellGeo, tubeShellMat);
    tubeShell.position.set(-0.2, ANODE_AXIS_Y, 0);
    tubeShell.castShadow = true;
    tubeGroup.add(tubeShell);

    // Inner dark lead-lining cutaway rim
    const tubeLinerGeo = track(
      new THREE.CylinderGeometry(1.61, 1.61, 5.66, 36, 1, true, Math.PI * 0.42, Math.PI * 1.48)
    );
    tubeLinerGeo.rotateZ(Math.PI / 2);
    const tubeLiner = new THREE.Mesh(
      tubeLinerGeo,
      track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide }))
    );
    tubeLiner.position.set(-0.2, ANODE_AXIS_Y, 0);
    tubeGroup.add(tubeLiner);

    // Housing end-caps & HV cable sockets
    const endCapGeo = track(new THREE.CylinderGeometry(1.66, 1.48, 0.28, 32).rotateZ(Math.PI / 2));
    const leftHousingCap = new THREE.Mesh(endCapGeo, gantrySteelMat);
    leftHousingCap.position.set(-3.16, ANODE_AXIS_Y, 0);
    const rightHousingCap = new THREE.Mesh(endCapGeo, gantrySteelMat);
    rightHousingCap.rotation.z = Math.PI;
    rightHousingCap.position.set(2.76, ANODE_AXIS_Y, 0);
    tubeGroup.add(leftHousingCap, rightHousingCap);

    // Anode cooling radiator fins at right end of housing
    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(
        track(new THREE.TorusGeometry(1.68, 0.032, 8, 36).rotateY(Math.PI / 2)),
        gantrySteelMat
      );
      fin.position.set(1.9 + f * 0.22, ANODE_AXIS_Y, 0);
      tubeGroup.add(fin);
    }

    // Twin Braided High-Voltage (HV) Cables (Cathode -X and Anode +X -> rear gantry)
    const hvCableMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.22 }));
    const cathodeCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.3, ANODE_AXIS_Y + 0.15, -0.25),
      new THREE.Vector3(-3.95, ANODE_AXIS_Y + 0.55, -0.75),
      new THREE.Vector3(-4.25, ANODE_AXIS_Y - 0.4, -1.45),
      new THREE.Vector3(-4.35, 1.5, -1.55),
    ]);
    const anodeCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.92, ANODE_AXIS_Y + 0.15, -0.25),
      new THREE.Vector3(3.35, ANODE_AXIS_Y + 0.72, -1.05),
      new THREE.Vector3(0.4, ANODE_AXIS_Y + 1.55, -1.65),
      new THREE.Vector3(-4.2, ANODE_AXIS_Y + 0.8, -1.55),
    ]);
    tubeGroup.add(
      new THREE.Mesh(track(new THREE.TubeGeometry(cathodeCableCurve, 24, 0.085, 10, false)), hvCableMat),
      new THREE.Mesh(track(new THREE.TubeGeometry(anodeCableCurve, 28, 0.085, 10, false)), hvCableMat)
    );

    // Necked borosilicate glass vacuum envelope via LatheGeometry
    const lathePoints = [
      new THREE.Vector2(0.0, -3.0),
      new THREE.Vector2(0.82, -3.0),
      new THREE.Vector2(0.82, -1.95),
      new THREE.Vector2(1.4, -1.35),
      new THREE.Vector2(1.4, 1.35),
      new THREE.Vector2(0.66, 1.95),
      new THREE.Vector2(0.66, 3.0),
      new THREE.Vector2(0.0, 3.0),
    ];
    const glassGeo = track(new THREE.LatheGeometry(lathePoints, 40));
    glassGeo.rotateZ(Math.PI / 2);
    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: isSoftwareGl ? 0.3 : 0.88,
        transmission: isSoftwareGl ? 0 : 0.84,
        ior: 1.52,
        thickness: 0.32,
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

    // External Copper Electromagnetic Stator Windings wrapped around rotor glass neck
    const statorCopperMat = track(new THREE.MeshStandardMaterial({ color: 0xc2410c, metalness: 0.86, roughness: 0.25 }));
    for (let sIdx = 0; sIdx < 5; sIdx++) {
      const coil = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.75, 0.055, 10, 28).rotateY(Math.PI / 2)),
        statorCopperMat
      );
      coil.position.set(1.85 + sIdx * 0.16, ANODE_AXIS_Y, 0);
      tubeGroup.add(coil);
    }

    // Glass-to-metal sealing flange rings
    const flangeMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.24 }));
    const leftRingGeo = track(new THREE.TorusGeometry(0.84, 0.04, 12, 36));
    leftRingGeo.rotateY(Math.PI / 2);
    const leftCap = new THREE.Mesh(leftRingGeo, flangeMat);
    leftCap.position.set(-2.9, ANODE_AXIS_Y, 0);
    tubeGroup.add(leftCap);

    const rightRingGeo = track(new THREE.TorusGeometry(0.68, 0.04, 12, 36));
    rightRingGeo.rotateY(Math.PI / 2);
    const rightCap = new THREE.Mesh(rightRingGeo, flangeMat);
    rightCap.position.set(2.55, ANODE_AXIS_Y, 0);
    tubeGroup.add(rightCap);

    // Cathode ceramic insulator + stainless focusing cup + glowing Tungsten filament
    const cathodeCeramic = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.26, 1.1, 24).rotateZ(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.05 }))
    );
    cathodeCeramic.position.set(-2.65, Y_ANODE, 0);
    tubeGroup.add(cathodeCeramic);

    const focusingCup = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.35, 0.42, 0.56, 28).rotateZ(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.24 }))
    );
    focusingCup.position.set(-2.0, Y_ANODE, 0);
    tubeGroup.add(focusingCup);

    const filamentMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.5 }));
    const filament = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.15, 0.036, 12, 24).rotateY(Math.PI / 2)),
      filamentMat
    );
    filament.position.set(-1.74, Y_ANODE, 0);
    tubeGroup.add(filament);

    // Rotating Anode Assembly (fixed coaxial horizontal axis along +X at ANODE_AXIS_Y)
    const bearingStator = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.32, 0.32, 0.62, 24).rotateZ(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.28 }))
    );
    bearingStator.position.set(2.42, ANODE_AXIS_Y, 0);
    tubeGroup.add(bearingStator);

    const anodeSpinGroup = new THREE.Group();
    anodeSpinGroup.position.set(0.08, ANODE_AXIS_Y, 0);
    tubeGroup.add(anodeSpinGroup);

    // Coaxial Copper Induction Rotor Cylinder & Molybdenum Shaft
    const copperRotor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.28, 0.28, 1.5, 28).rotateZ(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.88, roughness: 0.24 }))
    );
    copperRotor.position.set(1.22, 0, 0);
    anodeSpinGroup.add(copperRotor);

    const molyStem = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.13, 0.13, 0.6, 20).rotateZ(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 }))
    );
    molyStem.position.set(0.28, 0, 0);
    anodeSpinGroup.add(molyStem);

    // Machined 19-degree Beveled Tungsten-Rhenium Anode Target Disc
    const discProfile = [
      new THREE.Vector2(0.0, -0.14),
      new THREE.Vector2(0.34, -0.14),
      new THREE.Vector2(0.86, 0.04),
      new THREE.Vector2(0.86, 0.16),
      new THREE.Vector2(0.3, 0.2),
      new THREE.Vector2(0.0, 0.2),
    ];
    const anodeDiscGeo = track(new THREE.LatheGeometry(discProfile, 48));
    anodeDiscGeo.rotateZ(-Math.PI / 2);
    const anodeDisc = new THREE.Mesh(
      anodeDiscGeo,
      track(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.22 }))
    );
    anodeSpinGroup.add(anodeDisc);

    // Radial thermal expansion slots so 360° spin is visibly crisp
    const notchMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.38 }));
    const notchGeo = track(new THREE.BoxGeometry(0.06, 0.16, 0.06));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const notch = new THREE.Mesh(notchGeo, notchMat);
      notch.position.set(-0.14, Math.cos(a) * 0.23, Math.sin(a) * 0.23);
      notch.rotation.x = a;
      anodeSpinGroup.add(notch);
    }

    const rotorKeyGeo = track(new THREE.BoxGeometry(1.08, 0.04, 0.08));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const stripe = new THREE.Mesh(rotorKeyGeo, notchMat);
      stripe.position.set(1.22, Math.cos(a) * 0.28, Math.sin(a) * 0.28);
      stripe.rotation.x = a;
      anodeSpinGroup.add(stripe);
    }

    // Stationary Focal Spot flush on the 19° beveled rim at (0, Y_ANODE, 0)
    const focalSpotMat = track(new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    const focalSpotMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.06, 0.24, 0.3).rotateZ(0.33)),
      focalSpotMat
    );
    focalSpotMesh.position.set(0.0, Y_ANODE, 0);
    tubeGroup.add(focalSpotMesh);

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
    // 3. REAL OPEN-APERTURE DIAGNOSTIC COLLIMATOR BOX (ZERO BEAM OBSTRUCTION)
    // -----------------------------------------------------------------------
    const collimatorGroup = new THREE.Group();
    collimatorGroup.position.y = Y_COLLIMATOR;
    scene.add(collimatorGroup);

    // Mounting arm connecting collimator collar to gantry column
    const colArm = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.18, 0.28)), gantryWhiteMat);
    colArm.position.set(-3.05, 0.16, -1.55);
    collimatorGroup.add(colArm);

    const colBackBracket = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.2, 1.55)), gantrySteelMat);
    colBackBracket.position.set(-1.95, 0.16, -0.82);
    collimatorGroup.add(colBackBracket);

    // Hollow 4-sided anodized collimator housing frame (open center window!)
    const colFrameMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.3 }));
    const colSideWallGeo = track(new THREE.BoxGeometry(0.28, 0.62, 3.3));
    const colLeftWall = new THREE.Mesh(colSideWallGeo, colFrameMat);
    colLeftWall.position.set(-3.16, 0.08, 0);
    const colRightWall = new THREE.Mesh(colSideWallGeo, colFrameMat);
    colRightWall.position.set(3.16, 0.08, 0);

    const colFrontBackWallGeo = track(new THREE.BoxGeometry(6.6, 0.62, 0.22));
    const colBackWall = new THREE.Mesh(colFrontBackWallGeo, colFrameMat);
    colBackWall.position.set(0, 0.08, -1.58);
    const colFrontWall = new THREE.Mesh(colFrontBackWallGeo, colFrameMat);
    colFrontWall.position.set(0, 0.08, 1.58);

    // Upper exit-port circular collar around the X-ray window (open center!)
    const portRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.05, 0.06, 10, 36).rotateX(Math.PI / 2)),
      track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.24 }))
    );
    portRing.position.set(0, 0.42, 0);
    collimatorGroup.add(colLeftWall, colRightWall, colBackWall, colFrontWall, portRing);

    // Front-mounted angled calibration scale plate & rotary knobs (outside beam path, z = +1.71!)
    const rulerTex = track(createRulerTexture());
    rulerTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const frontScalePlate = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.6, 0.42, 0.06)),
      track(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.35, map: rulerTex }))
    );
    frontScalePlate.position.set(0, 0.14, 1.71);
    collimatorGroup.add(frontScalePlate);

    const knobGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 20).rotateX(Math.PI / 2));
    const knobMat = track(new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.55, roughness: 0.28 }));
    const leftKnob = new THREE.Mesh(knobGeo, knobMat);
    leftKnob.position.set(-2.55, -0.05, 1.76);
    const rightKnob = new THREE.Mesh(knobGeo, knobMat);
    rightKnob.position.set(2.55, -0.05, 1.76);
    collimatorGroup.add(leftKnob, rightKnob);

    // Opposing internal Lead (Pb) collimator shutter blades leaving a clean central gap
    const leadPlateMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.72, roughness: 0.32 }));
    const jawGeo = track(new THREE.BoxGeometry(2.6, 0.22, 2.9));
    const leftLeadBlade = new THREE.Mesh(jawGeo, leadPlateMat);
    const rightLeadBlade = new THREE.Mesh(jawGeo, leadPlateMat);

    const jawTrimGeo = track(new THREE.BoxGeometry(0.06, 0.24, 2.92));
    const jawTrimMat = track(new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
    const leftTrim = new THREE.Mesh(jawTrimGeo, jawTrimMat);
    leftTrim.position.x = 1.3;
    leftLeadBlade.add(leftTrim);
    const rightTrim = new THREE.Mesh(jawTrimGeo, jawTrimMat);
    rightTrim.position.x = -1.3;
    rightLeadBlade.add(rightTrim);
    collimatorGroup.add(leftLeadBlade, rightLeadBlade);

    // -----------------------------------------------------------------------
    // 4. RADIOLUCENT CARBON-FIBER CRADLE + ANATOMICAL THORAX -> HEART -> CORONARIES
    // -----------------------------------------------------------------------
    const phantomGroup = new THREE.Group();
    scene.add(phantomGroup);

    // Sliding vertical gantry carriage arm & clamp
    const carriageArm = new THREE.Mesh(track(new THREE.BoxGeometry(4.15, 0.16, 0.28)), gantryWhiteMat);
    carriageArm.position.set(-2.25, -0.44, -1.55);
    phantomGroup.add(carriageArm);

    const carriageClamp = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.42, 0.56)), gantrySteelMat);
    carriageClamp.position.set(-4.35, -0.44, -1.55);
    phantomGroup.add(carriageClamp);

    // Radiolucent Carbon-Fiber Patient Support Cradle Frame (does not block X-rays!)
    const cradleRailMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.3 }));
    const cradleLeftRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.14, 3.8)), cradleRailMat);
    cradleLeftRail.position.set(-2.45, -0.42, 0);
    const cradleRightRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.14, 3.8)), cradleRailMat);
    cradleRightRail.position.set(2.45, -0.42, 0);
    const cradleBackRail = new THREE.Mesh(track(new THREE.BoxGeometry(5.04, 0.14, 0.16)), cradleRailMat);
    cradleBackRail.position.set(0, -0.42, -1.84);
    const cradleFrontRail = new THREE.Mesh(track(new THREE.BoxGeometry(5.04, 0.14, 0.16)), cradleRailMat);
    cradleFrontRail.position.set(0, -0.42, 1.84);
    const cradleDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.78, 0.04, 3.54)),
      track(new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.16, roughness: 0.25, depthWrite: false }))
    );
    cradleDeck.position.set(0, -0.44, 0);
    phantomGroup.add(cradleLeftRail, cradleRightRail, cradleBackRail, cradleFrontRail, cradleDeck);

    // 4a. Supine Human Torso Silhouette (Shoulders, Neck & Chest)
    const torsoShape = new THREE.Shape();
    torsoShape.moveTo(-0.42, -1.78);
    torsoShape.bezierCurveTo(-0.52, -1.45, -1.65, -1.35, -2.15, -0.95);
    torsoShape.bezierCurveTo(-2.38, -0.75, -2.35, 0.45, -2.05, 1.35);
    torsoShape.lineTo(-1.82, 1.65);
    torsoShape.lineTo(1.82, 1.65);
    torsoShape.lineTo(2.05, 1.35);
    torsoShape.bezierCurveTo(2.35, 0.45, 2.38, -0.75, 2.15, -0.95);
    torsoShape.bezierCurveTo(1.65, -1.35, 0.52, -1.45, 0.42, -1.78);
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
    ventricleBody.rotation.y = -0.38;
    heartGroup.add(ventricleBody);

    const atriumCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.36, 18, 16).scale(1.05, 0.55, 0.85)),
      heartMat
    );
    atriumCap.position.set(-0.18, 0.06, -0.35);
    heartGroup.add(atriumCap);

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
      track(new THREE.BoxGeometry(5.0, 1.0, 3.8)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    phantomGroup.add(dragHitProxy);

    // -----------------------------------------------------------------------
    // 5. BUCKY ANTI-SCATTER GRID TRAY (LEAD SEPTA + ALUMINUM INTERSPACERS, H.6.7)
    // -----------------------------------------------------------------------
    const gridGroup = new THREE.Group();
    gridGroup.position.set(0, Y_DETECTOR + 0.44, 0);
    scene.add(gridGroup);

    const gWidth = 6.2;
    const gDepth = 3.8;
    const gHeight = 0.26;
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
          opacity: 0.72,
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

    // Brushed aluminum Bucky tray rails + pull handle
    const gridFrame = new THREE.LineSegments(
      track(new THREE.EdgesGeometry(new THREE.BoxGeometry(gWidth + 0.1, gHeight + 0.02, gDepth + 0.1))),
      track(new THREE.LineBasicMaterial({ color: 0x0284c7 }))
    );
    const trayHandle = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.16, 0.12, 1.15)),
      track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 }))
    );
    trayHandle.position.set(gWidth / 2 + 0.14, 0, 0);
    gridGroup.add(leadInstanced, alInstanced, gridFrame, trayHandle);

    // -----------------------------------------------------------------------
    // 6. DIGITAL FLAT-PANEL DETECTOR (FPD) & UMBRA / PENUMBRA PROJECTION
    // -----------------------------------------------------------------------
    const detectorGroup = new THREE.Group();
    detectorGroup.position.y = Y_DETECTOR;
    scene.add(detectorGroup);

    const detectorPedestal = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.6, 0.32, 3.6)),
      gantrySteelMat
    );
    detectorPedestal.position.y = -0.44;
    detectorGroup.add(detectorPedestal);

    const detectorBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.9, 0.26, 4.5)),
      track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.32 }))
    );
    detectorBody.position.y = -0.15;
    detectorBody.receiveShadow = true;
    detectorGroup.add(detectorBody);

    const detectorTrim = new THREE.LineSegments(
      track(new THREE.EdgesGeometry(new THREE.BoxGeometry(6.92, 0.27, 4.52))),
      track(new THREE.LineBasicMaterial({ color: 0x64748b }))
    );
    detectorTrim.position.y = -0.15;
    detectorGroup.add(detectorTrim);

    const fpdHandle = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.14, 0.1, 1.2)),
      gantryWhiteMat
    );
    fpdHandle.position.set(3.52, -0.15, 0);
    detectorGroup.add(fpdHandle);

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

    // Collimator light-field indicator border projected on the Detector
    const lightFieldMat = track(new THREE.LineBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.72 }));
    const lightFieldGeo = track(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-1, 0.03, -1.6),
        new THREE.Vector3(1, 0.03, -1.6),
        new THREE.Vector3(1, 0.03, 1.6),
        new THREE.Vector3(-1, 0.03, 1.6),
        new THREE.Vector3(-1, 0.03, -1.6),
      ])
    );
    const lightFieldBorder = new THREE.Line(lightFieldGeo, lightFieldMat);
    detectorGroup.add(lightFieldBorder);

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
          opacity: 0.14,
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
      track(new THREE.LineBasicMaterial({ color: 0xeab308, transparent: true, opacity: 0.5 }))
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
    // 8. 3D PROJECTED DOM ANNOTATIONS (LOCALIZED + DARK/LIGHT AWARE)
    // -----------------------------------------------------------------------
    annoLayer.innerHTML = "";
    const labels: LabelEntry[] = [
      { id: "electron", text: copy.labels3d.electron, color: "#15803d", getWorldPos: () => new THREE.Vector3(-1.35, Y_ANODE + 0.58, 0) },
      { id: "anode", text: copy.labels3d.anode, color: "#b45309", getWorldPos: () => new THREE.Vector3(0.55, Y_ANODE + 1.38, 0) },
      { id: "collimator", text: copy.labels3d.collimator, color: "#0369a1", getWorldPos: () => new THREE.Vector3(-2.75, Y_COLLIMATOR + 0.5, 0.7) },
      { id: "phantom", text: copy.labels3d.phantom, color: "#be123c", getWorldPos: (p: XRayParams) => new THREE.Vector3(2.95, computePhantomY(p.d1, p.d2), 0) },
      { id: "scatter", text: copy.labels3d.scatter, color: "#dc2626", getWorldPos: (p: XRayParams) => new THREE.Vector3(-1.9, (computePhantomY(p.d1, p.d2) + Y_DETECTOR) * 0.52, 0.35) },
      { id: "grid", text: copy.labels3d.grid, color: "#334155", getWorldPos: () => new THREE.Vector3(3.35, Y_DETECTOR + 0.48, 0.5) },
      { id: "detector", text: copy.labels3d.detector, color: "#0f172a", getWorldPos: () => new THREE.Vector3(0, Y_DETECTOR - 0.58, 2.35) },
    ].map((def) => {
      const el = document.createElement("div");
      el.className =
        "absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-white/95 dark:bg-slate-900/95 border border-slate-300 dark:border-slate-700 rounded px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shadow-sm";
      el.style.color = def.color;
      el.textContent = def.text;
      annoLayer.appendChild(el);
      return { ...def, el };
    });

    const syncVisualAppearance = () => {
      const isDark = themeRef.current === "dark";
      const bgHex = isDark ? 0x0b1220 : 0xeef2f6;
      scene.background = new THREE.Color(bgHex);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.setHex(bgHex);
      }
      benchMat.color.setHex(isDark ? 0x1e293b : 0xe2e8f0);
      gantryWhiteMat.color.setHex(isDark ? 0x334155 : 0xf1f5f9);
      tubeShellMat.color.setHex(isDark ? 0x475569 : 0xe2e8f0);

      const labelTextMap = getCopy(langRef.current).labels3d;
      const darkColors: Record<string, string> = {
        electron: "#4ade80",
        anode: "#fbbf24",
        collimator: "#38bdf8",
        phantom: "#fb7185",
        scatter: "#f87171",
        grid: "#cbd5e1",
        detector: "#f1f5f9",
      };
      labels.forEach((item) => {
        const key = item.id as keyof typeof labelTextMap;
        item.el.textContent = labelTextMap[key];
        item.el.style.color = isDark ? darkColors[item.id] ?? "#f1f5f9" : item.color;
      });
    };
    syncVisualAppearanceRef.current = syncVisualAppearance;
    syncVisualAppearance();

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

      // Collimator opening + rotary knob angle + projected light-field border
      const halfOpening = p.collimatorNarrow ? 0.95 : 2.15;
      leftLeadBlade.position.x = -halfOpening - 1.3;
      rightLeadBlade.position.x = halfOpening + 1.3;
      leftKnob.rotation.z = p.collimatorNarrow ? 0.9 : -0.4;
      rightKnob.rotation.z = p.collimatorNarrow ? -0.9 : 0.4;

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
      lightFieldBorder.scale.set(halfBeamDet, 1, 1);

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
      const aspect = container.clientWidth / container.clientHeight;
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? clamp(39 / Math.pow(aspect, 0.42), 39, 58) : 39;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
    window.addEventListener("resize", onResize);

    // -----------------------------------------------------------------------
    // 12. PACED ANIMATION LOOP (THREE.Timer + GPU rAF vs SOFTWARE-WEBGL afterDraw)
    // -----------------------------------------------------------------------
    const timer = new THREE.Timer();
    timer.connect(document);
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

    const tick = (timestamp?: number) => {
      if (disposed) return;

      timer.update(timestamp);
      const dt = Math.min(timer.getDelta(), 0.08);
      const elapsed = timer.getElapsed();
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
        afterDraw(() => tick());
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(() => tick(), 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      timer.disconnect();
      timer.dispose();
      resizeObserver.disconnect();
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
      ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
      : metrics.qualityLevel === "warning"
      ? "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
      : "bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800";

  return (
    <div className="relative w-full h-full flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden bg-[#EEF2F6] dark:bg-[#0b1220]">
      {/* 3D STAGE (Responsive minimum height on mobile/tablet so WebGL always stays legible) */}
      <div className="relative h-[62vh] min-h-[410px] sm:h-[65vh] lg:h-full lg:flex-1 shrink-0 overflow-hidden">
        <div ref={mountRef} className="w-full h-full touch-none select-none" />
        <div ref={annotationsRef} className="absolute inset-0 pointer-events-none overflow-hidden transition-opacity duration-150" />

        {webglError && (
          <div className="absolute inset-0 z-30 bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-6">
            <div className="max-w-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-5 text-center space-y-2 shadow-sm">
              <p className="text-sm font-semibold text-red-700 dark:text-red-400">{webglError}</p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {lang === "vi"
                  ? "Các công thức tính toán, đồ họa Detector 2D và các tab So sánh / Sơ đồ SVG vẫn hoạt động đầy đủ."
                  : "All physics formulas, live 2D Detector radiograph, Comparison charts, and Layered SVG tools remain active."}
              </p>
            </div>
          </div>
        )}

        {/* Top Camera Angle Switcher & Presentation Tools */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 z-20 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1 pointer-events-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md p-1 shadow-sm max-w-full overflow-x-auto">
            {(
              [
                { key: "overview", label: copy.cameras.overview },
                { key: "optics", label: copy.cameras.optics },
                { key: "anode", label: copy.cameras.anode },
                { key: "grid", label: copy.cameras.grid },
              ] as const
            ).map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => switchCamera(btn.key)}
                className={`px-2 py-1 rounded text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  camView === btn.key
                    ? "bg-slate-900 dark:bg-sky-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] sm:text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-600 shadow-sm whitespace-nowrap cursor-pointer"
            >
              {showLabels ? <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
              <span className="hidden sm:inline">{showLabels ? copy.actions.hideLabels : copy.actions.showLabels}</span>
            </button>

            <button
              type="button"
              onClick={onOpenNotes}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] sm:text-xs font-semibold bg-amber-50 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 shadow-sm whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{copy.actions.notes}</span>
            </button>

            <button
              type="button"
              onClick={onOpenStudyGuide}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-600 shadow-sm whitespace-nowrap cursor-pointer"
            >
              <BookMarked className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>{copy.actions.sources}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSideReadout((v) => !v)}
              title={copy.actions.collapseReadout}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-600 shadow-sm whitespace-nowrap cursor-pointer"
            >
              {showSideReadout ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
              {showSideReadout ? copy.actions.collapseReadout : copy.actions.expandReadout}
            </button>
          </div>
        </div>

        {/* Bottom-Left Compact Ray Color Legend */}
        <div
          className={`hidden md:block absolute left-3 z-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-[11px] space-y-1 shadow-sm transition-all duration-200 ${
            dockCollapsed ? "bottom-12" : "bottom-[178px]"
          }`}
        >
          <div className="font-semibold text-slate-900 dark:text-slate-100 pb-0.5 border-b border-slate-100 dark:border-slate-800">
            {copy.legend.title}
          </div>
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="w-3.5 h-1 bg-emerald-600 inline-block shrink-0" />
            <span>{copy.legend.electron}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="w-3.5 h-1 bg-amber-500 inline-block shrink-0" />
            <span>{copy.legend.primary}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="w-3.5 h-1 bg-red-600 inline-block shrink-0" />
            <span>{copy.legend.scatter}</span>
          </div>
          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 pt-0.5">
            {isDraggingPhantom ? copy.legend.dragActive : copy.legend.dragHint}
          </div>
        </div>

        {/* COLLAPSIBLE BOTTOM CONTROL DOCK */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-2 w-[min(940px,96%)] z-20 transition-transform duration-200">
          <div className="flex justify-center mb-1">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-md text-[11px] font-semibold bg-white dark:bg-slate-900 border border-b-0 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-400 shadow-sm cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  {copy.actions.expandDock}
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  {copy.actions.collapseDock}
                </>
              )}
            </button>
          </div>

          {!dockCollapsed && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 sm:p-3 shadow-md space-y-2.5 max-h-[42vh] overflow-y-auto lg:max-h-none">
              {/* Row 1: 3 Textbook Presets + Quick Switches */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">{copy.presets.heading}</span>
                  {(["wide", "narrow", "grid"] as PresetKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onSelectPreset(key)}
                      className={`px-2 py-1 rounded text-[11px] sm:text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                        activePreset === key
                          ? "bg-sky-600 border-sky-600 text-white"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-500 hover:text-sky-700"
                      }`}
                    >
                      {copy.presets[key]}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={onReset}
                    title={copy.actions.reset}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] sm:text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {copy.actions.reset}
                  </button>
                </div>

                {/* Hardware & Clinical Toggles */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeParams((p) => ({ ...p, anodeRotating: !p.anodeRotating }), true)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      params.anodeRotating
                        ? "bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200"
                        : "bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-700 text-red-800 dark:text-red-300"
                    }`}
                  >
                    {params.anodeRotating ? copy.toggles.anodeRotating : copy.toggles.anodeStationary}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeParams((p) => ({ ...p, collimatorNarrow: !p.collimatorNarrow }), true)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      params.collimatorNarrow
                        ? "bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-300"
                        : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {params.collimatorNarrow ? copy.toggles.collimatorNarrow : copy.toggles.collimatorWide}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeParams((p) => ({ ...p, gridEnabled: !p.gridEnabled }), true)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      params.gridEnabled
                        ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300"
                        : "bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300"
                    }`}
                  >
                    {params.gridEnabled ? copy.toggles.gridOn : copy.toggles.gridOff}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeParams((p) => ({ ...p, contrastAgent: !p.contrastAgent }), true)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      params.contrastAgent
                        ? "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300"
                        : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {params.contrastAgent ? copy.toggles.iodineOn : copy.toggles.iodineOff}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeParams((p) => ({ ...p, patientMotion: !p.patientMotion }), true)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      params.patientMotion
                        ? "bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300"
                        : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {params.patientMotion ? copy.toggles.motionOn : copy.toggles.motionOff}
                  </button>
                </div>
              </div>

              {/* Row 2: 5 Clamped Physics Sliders */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="slider-s" className="font-semibold text-slate-800 dark:text-slate-200">
                      {copy.sliders.s}
                    </label>
                    <span className="font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400">{params.s.toFixed(1)} mm</span>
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
                    <label htmlFor="slider-d1" className="font-semibold text-slate-800 dark:text-slate-200">
                      {copy.sliders.d1}
                    </label>
                    <span className="font-mono font-bold tabular-nums text-sky-700 dark:text-sky-400">{params.d1} cm</span>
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
                    <label htmlFor="slider-d2" className="font-semibold text-slate-800 dark:text-slate-200">
                      {copy.sliders.d2}
                    </label>
                    <span className="font-mono font-bold tabular-nums text-sky-700 dark:text-sky-400">{params.d2} cm</span>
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
                    <label htmlFor="slider-U" className="font-semibold text-slate-800 dark:text-slate-200">
                      {copy.sliders.U}
                    </label>
                    <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">{params.U} kV</span>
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

                <div className="space-y-1 col-span-2 sm:col-span-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="slider-mA" className="font-semibold text-slate-800 dark:text-slate-200">
                      {copy.sliders.mA}
                    </label>
                    <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{params.mA} mA</span>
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
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-[11px] text-red-800 dark:text-red-300 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-600 dark:text-red-400" />
                  <span>{metrics.thermalWarningText}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COMPACT DIAGNOSTIC & FORMULA RAIL (Stacks cleanly under 3D on Phone/Tablet) */}
      {showSideReadout && (
        <aside className="w-full lg:w-[338px] shrink-0 bg-white dark:bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 lg:overflow-y-auto p-3.5 sm:p-4 space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">{copy.readout.title}</h2>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${qualityStyle}`}>
                {localizedQuality.qualityText}
              </span>
            </div>

            <div className="flex items-start gap-3">
              <DetectorCanvas params={params} metrics={metrics} />
              <div className="flex-1 text-[11.5px] space-y-1.5">
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span className="text-slate-500 dark:text-slate-400">{copy.readout.ug}</span>
                  <span className="font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400">{metrics.Ug.toFixed(3)} mm</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span className="text-slate-500 dark:text-slate-400">{copy.readout.mag}</span>
                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">{metrics.magnification.toFixed(2)}×</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-1" title="SF = Is / (Ip + Is)">
                  <span className="text-slate-500 dark:text-slate-400">{copy.readout.sf}</span>
                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {metrics.scatterFractionPct.toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-1" title="I_mạch / I₀ = e^(-μ·x)">
                  <span className="text-slate-500 dark:text-slate-400">{copy.readout.vesselTx}</span>
                  <span className="font-mono font-bold tabular-nums text-sky-700 dark:text-sky-400">
                    {metrics.vesselTransmissionPct.toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between pb-0.5">
                  <span className="text-slate-500 dark:text-slate-400">{copy.readout.contrast}</span>
                  <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {metrics.vesselContrastPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-relaxed">{localizedQuality.diagnosticNote}</p>
          </div>

          {/* 4 Live Computed Physics Formulas */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">{copy.readout.formulasTitle}</h3>

            <div className="p-2.5 rounded-md bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-0.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {lang === "vi" ? "1. Bóng nửa tối & Phóng đại" : "1. Penumbra & Magnification"}
                </span>
                <span className="font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400">
                  {metrics.Ug.toFixed(3)} mm · {metrics.magnification.toFixed(2)}×
                </span>
              </div>
              <div className="font-mono text-[11px] text-sky-700 dark:text-sky-400">
                U<sub>g</sub> = s·(d<sub>2</sub>/d<sub>1</sub>) · M = (d<sub>1</sub>+d<sub>2</sub>)/d<sub>1</sub>
              </div>
            </div>

            <div className="p-2.5 rounded-md bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-0.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {lang === "vi" ? "2. Động năng e⁻ & Tiêu điểm đường (19°)" : "2. e⁻ Kinetic Energy & Line Focus (19°)"}
                </span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">{metrics.WdKeV} keV</span>
              </div>
              <div className="font-mono text-[11px] text-sky-700 dark:text-sky-400">
                W<sub>đ</sub> = e|U| = {(metrics.WdJoules * 1e14).toFixed(2)}×10⁻¹⁴ J · P = {metrics.tubePowerKw.toFixed(1)} kW
              </div>
              <div className="text-[10.5px] text-slate-600 dark:text-slate-300 tabular-nums">
                {lang === "vi" ? "Thực:" : "Actual:"} <span className="font-mono font-semibold">{metrics.actualFocalSpotMm.toFixed(2)} mm</span> → {lang === "vi" ? "Biểu kiến:" : "Effective:"} <span className="font-mono font-semibold">{params.s.toFixed(1)} mm</span> · T<sub>đỉnh</sub>: <span className={`font-mono font-semibold ${metrics.anodePeakTempC > 2600 ? "text-red-700 dark:text-red-400" : "text-amber-700 dark:text-amber-400"}`}>~{metrics.anodePeakTempC}°C</span>
              </div>
            </div>

            <div className="p-2.5 rounded-md bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-0.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {lang === "vi" ? "3. Phổ Duane–Hunt & Thông lượng" : "3. Duane–Hunt Cutoff & Flux"}
                </span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">{metrics.lambdaMinPm.toFixed(1)} pm</span>
              </div>
              <div className="font-mono text-[11px] text-sky-700 dark:text-sky-400">
                λ<sub>min</sub> = hc/(e|U|) · E<sub>eff</sub> ≈ {metrics.effectiveEnergyKeV.toFixed(0)} keV · {params.mA} mA
              </div>
            </div>

            <div className="p-2.5 rounded-md bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-0.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {lang === "vi" ? "4. Suy giảm I = I₀·e⁻ᵘˣ & Lưới Pb–Al" : "4. Attenuation & Pb–Al Grid"}
                </span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  SPR: {metrics.scatterToPrimaryPct.toFixed(0)}%
                </span>
              </div>
              <div className="text-[10.5px] text-slate-600 dark:text-slate-300 leading-snug tabular-nums">
                {lang === "vi" ? "Tại" : "At"} E<sub>eff</sub>={metrics.effectiveEnergyKeV.toFixed(0)} keV (x<sub>Pb</sub>=2.4mm, x<sub>Al</sub>=2.2mm): Pb{" "}
                <span className="font-mono font-semibold text-red-700 dark:text-red-400">
                  {metrics.leadScatterTransmissionPct.toFixed(2)}%
                </span>{" "}
                · Al{" "}
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                  {metrics.alPrimaryTransmissionPct.toFixed(1)}%
                </span>
                ; {lang === "vi" ? "Mô" : "Tissue"} {metrics.softTransmissionPct.toFixed(1)}% vs {lang === "vi" ? "Mạch" : "Vessel"} {metrics.vesselTransmissionPct.toFixed(1)}%.
              </div>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
