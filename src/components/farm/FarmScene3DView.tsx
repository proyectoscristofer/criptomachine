import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { ASIC } from '../../types';
import {
  DEFAULT_CAMERA_HEIGHT_PERCENT,
  FARM_3D_CAMERA,
  FARM_3D_ROOM_FALLBACK_GLB,
  FARM_3D_ROOM_GLB,
  FARM_3D_PRODUCTION_HUD_GLB,
  resolveFarm3dRackSourceForAsic,
  resolveFarm3dRackSourceForPlacement,
  type Farm3dRackSource,
  type Farm3dSlotLayout,
} from '../../config/farmScene3d';
import type { Farm3dMachinePlacement } from '../../config/farmScene3dLayoutStorage';
import type { Farm3dPropPlacement } from '../../config/farmScene3dPropStorage';
import { mergeProductionHudPlacement } from '../../config/farmScene3dPropStorage';
import { resolveRackSlotLayout } from '../../utils/farmScene3dPlacements';
import { getFarm3dPreviewCustomModelId, isFarm3dPreviewAsic } from '../../config/farmScene3dPreview';
import { isFarmRackDimmed } from '../../utils/farmSceneSprites';
import {
  applyCameraHeightOffset,
  buildFarm3dSlotsFromBox,
  computeRoomFrame,
  centerRoomOnFloor,
  enhanceRoomFloorMaterials,
  findNamedSlotLayouts,
  frameCameraToRoom,
  getRackScaleForRoom,
  getRoomCameraDistance,
  getRoomCameraTarget,
  placeRackOnSlot,
  resetCameraHeightOffset,
  setupFarmRoomLighting,
  updateSceneFog,
  type CameraHeightState,
} from '../../utils/farmScene3dLayout';
import { loadFarmGltfScene, loadFarmGltfSceneFromBlob, loadFarmGltfSceneWithDetail } from '../../utils/farmScene3dGltfLoader';
import { getFarm3dCustomModelBlob, subscribeFarm3dCustomModels } from '../../config/farm3dCustomModelStorage';
import {
  getFarm3dLineAssignments,
  subscribeFarm3dLineAssignments,
} from '../../config/farm3dLineModelAssignments';
import {
  getFarm3dMachineAssignments,
  subscribeFarm3dMachineAssignments,
} from '../../config/farm3dMachineModelAssignments';
import { useFarm3dDetail } from '../../hooks/useFarm3dDetail';
import { resolveFarm3dRenderProfile, type Farm3dDetailLevel } from '../../config/farmScene3dDetail';
import {
  HASH_TICK_MS,
  ProductionHudAnimationController,
  applyProductionHudEditorHighlight,
  applyPropPlacement,
  bindProductionHudScreen,
  computeProductionHudDisplay,
  createDefaultProductionHudPlacement,
  createProductionHudTexture,
  getProductionHudScaleForRoom,
  updateProductionHudTexture,
  resolveProductionHudRenderOptions,
  type ProductionHudDisplayState,
  type ProductionHudTextureHandle,
} from '../../utils/farmScene3dProductionHud';
import { usePerformanceMode } from '../../hooks/usePerformanceMode';
import { FarmSceneView } from './FarmSceneView';

interface FarmScene3DViewProps {
  asics: ASIC[];
  slotCapacity: number;
  readOnly?: boolean;
  machinePlacements?: Farm3dMachinePlacement[];
  editorPreview?: Farm3dMachinePlacement | null;
  onLayoutSlotsReady?: (slots: Farm3dSlotLayout[]) => void;
  onSelectMachine?: (machine: ASIC) => void;
  totalProduction?: number;
  productionHudPlacement?: Farm3dPropPlacement | null;
  productionHudDraft?: Farm3dPropPlacement | null;
  productionHudEditing?: boolean;
  hudAnimationTrigger?: number;
  showDevControls?: boolean;
  onDefaultProductionHudReady?: (placement: Farm3dPropPlacement) => void;
  /** Paneles de granja superpuestos sobre el canvas (acciones, visita, editor, etc.) */
  hud?: React.ReactNode;
}

interface SceneApi {
  populateRacks: (
    asics: ASIC[],
    slotCapacity: number,
    placements: Farm3dMachinePlacement[],
    editorPreview: Farm3dMachinePlacement | null
  ) => Promise<void>;
  refreshProductionHud: (
    placement: Farm3dPropPlacement,
    editing: boolean,
    display: ProductionHudDisplayState
  ) => Promise<void>;
  playProductionHudAnimation: (display: ProductionHudDisplayState) => void;
}

interface CameraSceneApi {
  applyHeight: (percent: number) => void;
}

interface SceneRuntime {
  host: HTMLDivElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  racksGroup: THREE.Group;
  propsGroup: THREE.Group;
  roomRoot: THREE.Object3D | null;
  roomBox: THREE.Box3;
  layoutSlots: Farm3dSlotLayout[];
  clickable: THREE.Object3D[];
  heightState: CameraHeightState;
  renderProfile: ReturnType<typeof resolveFarm3dRenderProfile>;
  resizeObserver: ResizeObserver;
  animationId: number;
  populateGen: number;
  roomLoadGen: number;
  lastHudTextureTick: number;
  lastHudDisplayKey: string;
  appliedPixelRatio: number;
  /** Altura de sala usada para escalar el HUD; fija tras la primera carga. */
  hudReferenceRoomHeight: number;
  /** Escala base del HUD (placement.scale === 1); no recalcular desde mesh ya escalado. */
  hudBaseScale: number;
  disposed: boolean;
}

const rackTemplateCache = new Map<string, THREE.Group>();
let productionHudTemplate: THREE.Group | null = null;
const CLICK_DRAG_THRESHOLD_PX = 8;

function placementTransformKey(placement: Farm3dMachinePlacement): string {
  return `${placement.position.join(',')}|${placement.rotationY}|${placement.rotationX ?? 0}`;
}

function buildRackSceneKey(
  machines: ASIC[],
  capacity: number,
  placements: Farm3dMachinePlacement[],
  preview: Farm3dMachinePlacement | null,
  detail: Farm3dDetailLevel,
  rackAssignmentsKey: string,
  customModelsRevision: number
): string {
  let key = `${detail}|${rackAssignmentsKey}|m${customModelsRevision}`;
  for (let index = 0; index < capacity; index += 1) {
    const machine = machines[index];
    key += machine
      ? `|${index}:${machine.id}:${machine.type}:${machine.status}`
      : `|${index}:empty`;
  }
  if (preview) {
    key += `|preview:${preview.customModelId ?? preview.machineType}:${preview.machineType}:${preview.slotId}:${placementTransformKey(preview)}`;
  }
  if (placements.length > 0) {
    key += `|pl:${placements
      .map((item) => `${item.customModelId ?? item.machineType}@${item.slotId}:${placementTransformKey(item)}`)
      .join(',')}`;
  }
  return key;
}

function supportsWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  return Boolean(canvas.getContext('webgl') || canvas.getContext('webgl2'));
}

async function loadGltf(
  url: string,
  detail?: import('../../config/farmScene3dDetail').Farm3dDetailLevel
): Promise<THREE.Group> {
  if (detail) return loadFarmGltfSceneWithDetail(url, detail);
  return loadFarmGltfScene(url);
}

async function loadProductionHudTemplate(): Promise<THREE.Group> {
  if (!productionHudTemplate) {
    productionHudTemplate = await loadGltf(FARM_3D_PRODUCTION_HUD_GLB);
    productionHudTemplate.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
    });
  }
  return cloneWithUniqueMaterials(productionHudTemplate);
}

async function loadRackTemplate(baseUrl: string, detail: Farm3dDetailLevel): Promise<THREE.Group> {
  const cacheKey = `${baseUrl}|${detail}`;
  let template = rackTemplateCache.get(cacheKey);
  if (!template) {
    template = await loadFarmGltfSceneWithDetail(baseUrl, detail);
    template.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
    });
    rackTemplateCache.set(cacheKey, template);
  }
  return cloneWithUniqueMaterials(template);
}

async function loadRackFromSource(source: Farm3dRackSource, detail: Farm3dDetailLevel): Promise<THREE.Group> {
  if (source.kind === 'custom') {
    const cacheKey = `custom:${source.modelId}`;
    let template = rackTemplateCache.get(cacheKey);
    if (!template) {
      const optimized = await getFarm3dCustomModelBlob(source.modelId, 'optimized');
      const blob = optimized ?? (await getFarm3dCustomModelBlob(source.modelId, 'original'));
      if (!blob) {
        throw new Error(`Custom rack model not found: ${source.modelId}`);
      }
      template = await loadFarmGltfSceneFromBlob(blob);
      template.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
        }
      });
      rackTemplateCache.set(cacheKey, template);
    }
    return cloneWithUniqueMaterials(template);
  }
  return loadRackTemplate(source.url, detail);
}

function applyTextureQuality(root: THREE.Object3D, maxAnisotropy: number): void {
  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      for (const tex of [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap]) {
        if (tex) tex.anisotropy = maxAnisotropy;
      }
    }
  });
}

function cloneWithUniqueMaterials(source: THREE.Object3D): THREE.Group {
  const root = source.clone(true) as THREE.Group;
  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map((mat) => mat.clone());
    } else if (mesh.material) {
      mesh.material = mesh.material.clone();
    }
  });
  return root;
}

function applyRackPreviewState(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      mat.transparent = true;
      mat.opacity = 0.88;
      mat.emissive.setHex(0x0e7490);
      mat.emissiveIntensity = 0.22;
    }
  });
}
function applyRackEditorHighlight(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      mat.emissive.setHex(0xf59e0b);
      mat.emissiveIntensity = 0.35;
    }
  });
}

function applyRackDimState(root: THREE.Object3D, dimmed: boolean): void {
  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      if (dimmed) {
        mat.emissiveIntensity *= 0.15;
        mat.color.multiplyScalar(0.55);
      }
    }
  });
}

function disposeObject3DMeshes(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) mat.dispose();
  });
}

function productionHudDisplayKey(display: ProductionHudDisplayState): string {
  return `${display.hashCount}|${display.mcmPending.toFixed(4)}|${display.fillPct.toFixed(2)}|${display.isComplete}|${display.mcmPerSecond.toFixed(6)}|${display.activeCount}`;
}

function applyRuntimeRenderProfile(
  runtime: SceneRuntime,
  isLow: boolean,
  baseDetail: Farm3dDetailLevel,
  machineDetail: Farm3dDetailLevel
): void {
  runtime.renderProfile = resolveFarm3dRenderProfile(baseDetail, machineDetail);
  const nextRatio = isLow
    ? 1
    : Math.min(window.devicePixelRatio, runtime.renderProfile.pixelRatioCap);
  if (Math.abs(runtime.appliedPixelRatio - nextRatio) > 0.001) {
    runtime.renderer.setPixelRatio(nextRatio);
    runtime.appliedPixelRatio = nextRatio;
  }
  if (runtime.roomRoot) {
    applyTextureQuality(runtime.roomRoot, runtime.renderProfile.maxAnisotropy);
  }
  applyTextureQuality(runtime.racksGroup, runtime.renderProfile.maxAnisotropy);
}

function configureOrbitControls(
  controls: OrbitControls,
  box: THREE.Box3,
  aspect: number,
  heightState: CameraHeightState,
  heightPercent: number,
  camera: THREE.PerspectiveCamera
): void {
  const cfg = FARM_3D_CAMERA;
  const target = getRoomCameraTarget(box);
  const distance = getRoomCameraDistance(box, aspect);

  resetCameraHeightOffset(heightState);
  controls.target.copy(target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.zoomSpeed = 0.95;
  controls.rotateSpeed = 0.75;
  controls.minDistance = distance * cfg.minDistanceRatio;
  controls.maxDistance = distance * cfg.maxDistanceRatio;
  controls.minPolarAngle = THREE.MathUtils.degToRad(cfg.minPolarDeg);
  controls.maxPolarAngle = THREE.MathUtils.degToRad(cfg.maxPolarDeg);
  controls.update();
  applyCameraHeightOffset(camera, controls, box, heightPercent, heightState);
}

export const FarmScene3DView: React.FC<FarmScene3DViewProps> = ({
  asics,
  slotCapacity,
  readOnly = false,
  machinePlacements = [],
  editorPreview = null,
  onLayoutSlotsReady,
  onSelectMachine,
  productionHudPlacement = null,
  productionHudDraft = null,
  productionHudEditing = false,
  hudAnimationTrigger = 0,
  showDevControls = false,
  onDefaultProductionHudReady,
  hud,
}) => {
  const { t } = useTranslation();
  const { isLow } = usePerformanceMode();
  const { baseDetail, machineDetail } = useFarm3dDetail();
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneApiRef = useRef<SceneApi | null>(null);
  const cameraSceneRef = useRef<CameraSceneApi | null>(null);
  const productionHudTextureRef = useRef<ProductionHudTextureHandle | null>(null);
  const productionHudAnimatorRef = useRef(new ProductionHudAnimationController());
  const productionHudMountGenRef = useRef(0);
  const lastRackSceneKeyRef = useRef('');
  const runtimeRef = useRef<SceneRuntime | null>(null);
  const roomLoadedRef = useRef(false);
  const roomLoadingRef = useRef(false);
  const lastHudRoomSlotCapacityRef = useRef(slotCapacity);
  const readOnlyRef = useRef(readOnly);
  readOnlyRef.current = readOnly;
  const asicsRef = useRef(asics);
  asicsRef.current = asics;
  const productionHudDisplayRef = useRef<ProductionHudDisplayState>(
    computeProductionHudDisplay(asics, Date.now())
  );
  const productionHudLabelsRef = useRef({
    headerLabel: t('farm.totalHashRewardLabel'),
    readyLabel: t('farm.totalHashReady'),
  });
  productionHudLabelsRef.current = {
    headerLabel: t('farm.totalHashRewardLabel'),
    readyLabel: t('farm.totalHashReady'),
  };
  const productionHudRenderOptions = useMemo(
    () =>
      resolveProductionHudRenderOptions(
        mergeProductionHudPlacement(productionHudPlacement, productionHudDraft)
      ),
    [productionHudDraft, productionHudPlacement]
  );
  const productionHudRenderOptionsRef = useRef(productionHudRenderOptions);
  productionHudRenderOptionsRef.current = productionHudRenderOptions;
  const activeProductionHudPlacement = useMemo(
    () => mergeProductionHudPlacement(productionHudPlacement ?? null, productionHudDraft ?? null),
    [productionHudDraft, productionHudPlacement]
  );
  /** Solo geometría 3D: al cambiar estilo/infoScale no remontar el panel entero. */
  const productionHudGeometryKey = useMemo(() => {
    if (!activeProductionHudPlacement) return null;
    const p = activeProductionHudPlacement;
    return `${p.position.join(',')}|${p.rotationY}|${p.scale}`;
  }, [activeProductionHudPlacement]);
  const [rackAssignmentsKey, setRackAssignmentsKey] = useState(() =>
    JSON.stringify({
      lines: getFarm3dLineAssignments(),
      machines: getFarm3dMachineAssignments(),
    })
  );
  const [customModelsRevision, setCustomModelsRevision] = useState(0);
  const customModelsRevisionRef = useRef(customModelsRevision);
  customModelsRevisionRef.current = customModelsRevision;
  useEffect(() => {
    const refreshAssignments = () => {
      setRackAssignmentsKey(
        JSON.stringify({
          lines: getFarm3dLineAssignments(),
          machines: getFarm3dMachineAssignments(),
        })
      );
      rackTemplateCache.clear();
    };
    const refreshCustomModels = () => {
      setCustomModelsRevision((revision) => revision + 1);
      for (const key of [...rackTemplateCache.keys()]) {
        if (key.startsWith('custom:')) rackTemplateCache.delete(key);
      }
    };
    const unsubLine = subscribeFarm3dLineAssignments(refreshAssignments);
    const unsubMachine = subscribeFarm3dMachineAssignments(refreshAssignments);
    const unsubCustom = subscribeFarm3dCustomModels(refreshCustomModels);
    return () => {
      unsubLine();
      unsubMachine();
      unsubCustom();
    };
  }, []);
  const rackSceneKey = useMemo(
    () =>
      buildRackSceneKey(
        asics,
        slotCapacity,
        machinePlacements,
        editorPreview ?? null,
        machineDetail,
        rackAssignmentsKey,
        customModelsRevision
      ),
    [
      asics,
      slotCapacity,
      machinePlacements,
      editorPreview,
      machineDetail,
      rackAssignmentsKey,
      customModelsRevision,
    ]
  );
  const [useFallback2d, setUseFallback2d] = useState(!supportsWebGL());
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [cameraHeight, setCameraHeight] = useState(DEFAULT_CAMERA_HEIGHT_PERCENT);
  const cameraHeightRef = useRef(DEFAULT_CAMERA_HEIGHT_PERCENT);
  cameraHeightRef.current = cameraHeight;

  const onSelectRef = useRef(onSelectMachine);
  onSelectRef.current = onSelectMachine;
  const placementsRef = useRef(machinePlacements);
  placementsRef.current = machinePlacements;
  const editorPreviewRef = useRef(editorPreview);
  editorPreviewRef.current = editorPreview;
  const onLayoutSlotsReadyRef = useRef(onLayoutSlotsReady);
  onLayoutSlotsReadyRef.current = onLayoutSlotsReady;
  const productionHudPlacementRef = useRef(productionHudPlacement);
  productionHudPlacementRef.current = productionHudPlacement;
  const productionHudDraftRef = useRef(productionHudDraft);
  productionHudDraftRef.current = productionHudDraft;
  const productionHudEditingRef = useRef(productionHudEditing);
  productionHudEditingRef.current = productionHudEditing;
  const onDefaultProductionHudReadyRef = useRef(onDefaultProductionHudReady);
  onDefaultProductionHudReadyRef.current = onDefaultProductionHudReady;
  const baseDetailRef = useRef(baseDetail);
  baseDetailRef.current = baseDetail;
  const machineDetailRef = useRef(machineDetail);
  machineDetailRef.current = machineDetail;
  const isLowRef = useRef(isLow);
  isLowRef.current = isLow;

  const overflowCount = useMemo(() => {
    const realCount = asics.filter((machine) => !isFarm3dPreviewAsic(machine)).length;
    return Math.max(0, realCount - slotCapacity);
  }, [asics, slotCapacity]);

  useEffect(() => {
    if (useFallback2d || !hostRef.current) return;

    const host = hostRef.current;
    roomLoadedRef.current = false;
    lastRackSceneKeyRef.current = '';

    const renderProfile = resolveFarm3dRenderProfile(baseDetailRef.current, machineDetailRef.current);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a12);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isLowRef.current && renderProfile.antialias,
        alpha: false,
        powerPreference: isLowRef.current ? 'low-power' : 'high-performance',
      });
    } catch {
      setUseFallback2d(true);
      return;
    }

    renderer.setPixelRatio(
      isLowRef.current
        ? 1
        : Math.min(window.devicePixelRatio, renderProfile.pixelRatioCap)
    );
    const initialPixelRatio = renderer.getPixelRatio();
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enabled = false;

    const racksGroup = new THREE.Group();
    const propsGroup = new THREE.Group();
    scene.add(racksGroup);
    scene.add(propsGroup);

    const runtime: SceneRuntime = {
      host,
      scene,
      camera,
      renderer,
      controls,
      racksGroup,
      propsGroup,
      roomRoot: null,
      roomBox: new THREE.Box3(),
      layoutSlots: [],
      clickable: [],
      heightState: { appliedOffset: 0 },
      renderProfile,
      resizeObserver: null as unknown as ResizeObserver,
      animationId: 0,
      populateGen: 0,
      roomLoadGen: 0,
      lastHudTextureTick: 0,
      lastHudDisplayKey: '',
      appliedPixelRatio: initialPixelRatio,
      hudReferenceRoomHeight: 0,
      hudBaseScale: 0,
      disposed: false,
    };
    runtimeRef.current = runtime;

    let resizeRetryCount = 0;
    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w < 1 || h < 1) {
        if (resizeRetryCount < 40) {
          resizeRetryCount += 1;
          requestAnimationFrame(resize);
        }
        return;
      }
      resizeRetryCount = 0;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (!runtime.roomBox.isEmpty()) {
        const cfg = FARM_3D_CAMERA;
        const distance = getRoomCameraDistance(runtime.roomBox, w / h);
        controls.minDistance = distance * cfg.minDistanceRatio;
        controls.maxDistance = distance * cfg.maxDistanceRatio;
      }
      renderer.setSize(w, h, false);
    };

    const resizeObserver = new ResizeObserver(resize);
    runtime.resizeObserver = resizeObserver;
    resizeObserver.observe(host);
    resize();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDragged = false;

    const pickMachineAt = (clientX: number, clientY: number): ASIC | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(runtime.clickable, true);
      for (const hit of hits) {
        let node: THREE.Object3D | null = hit.object;
        while (node) {
          const asicId = node.userData.asicId as string | undefined;
          if (asicId) {
            return asicsRef.current.find((a) => a.id === asicId) ?? null;
          }
          node = node.parent;
        }
      }
      return null;
    };

    const onPointerDown = (event: PointerEvent) => {
      pointerDownX = event.clientX;
      pointerDownY = event.clientY;
      pointerDragged = false;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (
        Math.hypot(event.clientX - pointerDownX, event.clientY - pointerDownY) >
        CLICK_DRAG_THRESHOLD_PX
      ) {
        pointerDragged = true;
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      if (pointerDragged) return;
      if (readOnlyRef.current && !onSelectRef.current) return;
      const machine = pickMachineAt(event.clientX, event.clientY);
      if (machine) onSelectRef.current?.(machine);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const animate = () => {
      runtime.animationId = requestAnimationFrame(animate);
      const now = performance.now();
      const hudHandle = productionHudTextureRef.current;
      if (
        hudHandle &&
        !productionHudAnimatorRef.current.isActive() &&
        now - runtime.lastHudTextureTick >= HASH_TICK_MS
      ) {
        runtime.lastHudTextureTick = now;
        const display = computeProductionHudDisplay(asicsRef.current, Date.now());
        productionHudDisplayRef.current = display;
        const displayKey = productionHudDisplayKey(display);
        if (displayKey !== runtime.lastHudDisplayKey) {
          runtime.lastHudDisplayKey = displayKey;
          updateProductionHudTexture(
            hudHandle,
            display,
            productionHudLabelsRef.current,
            productionHudRenderOptionsRef.current
          );
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const populateRacks = async (
      machines: ASIC[],
      capacity: number,
      placements: Farm3dMachinePlacement[],
      preview: Farm3dMachinePlacement | null
    ) => {
      const gen = ++runtime.populateGen;
      const nextGroup = new THREE.Group();
      const nextClickable: THREE.Object3D[] = [];
      let rackScale: number | null = null;

      for (let index = 0; index < capacity; index += 1) {
        const machine = machines[index];
        if (!machine) continue;

        const slot = resolveRackSlotLayout(index, machine, runtime.layoutSlots, placements);
        const rackSource = resolveFarm3dRackSourceForAsic(
          machine,
          getFarm3dPreviewCustomModelId(machine)
        );
        const rack = await loadRackFromSource(rackSource, machineDetailRef.current);
        if (runtime.disposed || gen !== runtime.populateGen) {
          disposeObject3DMeshes(nextGroup);
          return;
        }

        if (rackScale === null) {
          rackScale = getRackScaleForRoom(runtime.roomBox, rack);
        }

        placeRackOnSlot(rack, slot, rackScale);
        applyTextureQuality(rack, runtime.renderProfile.maxAnisotropy);
        rack.userData.asicId = machine.id;
        const isPreview = isFarm3dPreviewAsic(machine);
        const isEditorTarget =
          preview?.machineType === machine.type &&
          preview.slotId === index &&
          (preview.customModelId ?? null) === getFarm3dPreviewCustomModelId(machine);
        if (isEditorTarget) {
          applyRackEditorHighlight(rack);
        } else if (isPreview) {
          applyRackPreviewState(rack);
        } else if (isFarmRackDimmed(machine)) {
          applyRackDimState(rack, true);
        }
        nextGroup.add(rack);
        if (!isPreview) {
          nextClickable.push(rack);
        }
      }

      if (preview) {
        const machineAtSlot = machines[preview.slotId];
        const needsGhost =
          !machineAtSlot ||
          machineAtSlot.type !== preview.machineType ||
          getFarm3dPreviewCustomModelId(machineAtSlot) !== (preview.customModelId ?? null);
        if (needsGhost) {
          const slot: Farm3dSlotLayout = {
            id: preview.slotId,
            position: [...preview.position],
            rotationY: preview.rotationY,
            rotationX: preview.rotationX ?? 0,
          };
          const rackSource = resolveFarm3dRackSourceForPlacement(preview);
          const rack = await loadRackFromSource(rackSource, machineDetailRef.current);
          if (runtime.disposed || gen !== runtime.populateGen) {
            disposeObject3DMeshes(nextGroup);
            return;
          }
          if (rackScale === null) {
            rackScale = getRackScaleForRoom(runtime.roomBox, rack);
          }
          placeRackOnSlot(rack, slot, rackScale);
          applyTextureQuality(rack, runtime.renderProfile.maxAnisotropy);
          applyRackPreviewState(rack);
          nextGroup.add(rack);
        }
      }

      if (runtime.disposed || gen !== runtime.populateGen) {
        disposeObject3DMeshes(nextGroup);
        return;
      }

      while (runtime.racksGroup.children.length > 0) {
        const child = runtime.racksGroup.children[0];
        runtime.racksGroup.remove(child);
        disposeObject3DMeshes(child);
      }
      for (const child of [...nextGroup.children]) {
        nextGroup.remove(child);
        runtime.racksGroup.add(child);
      }
      runtime.clickable.length = 0;
      runtime.clickable.push(...nextClickable);
    };

    const resolveHudBaseScale = (hud: THREE.Object3D): number => {
      if (runtime.hudBaseScale > 0) return runtime.hudBaseScale;
      if (runtime.hudReferenceRoomHeight <= 0) {
        runtime.hudReferenceRoomHeight = runtime.roomBox.getSize(new THREE.Vector3()).y;
      }
      runtime.hudBaseScale = getProductionHudScaleForRoom(
        runtime.roomBox,
        hud,
        runtime.hudReferenceRoomHeight
      );
      return runtime.hudBaseScale;
    };

    const mountProductionHud = async (
      placement: Farm3dPropPlacement,
      editing: boolean,
      display: ProductionHudDisplayState,
      mountGeneration: number
    ) => {
      productionHudAnimatorRef.current.stop();
      const hud = await loadProductionHudTemplate();
      if (runtime.disposed || mountGeneration !== productionHudMountGenRef.current) {
        disposeObject3DMeshes(hud);
        return;
      }

      const textureHandle = createProductionHudTexture(productionHudLabelsRef.current);
      bindProductionHudScreen(hud, textureHandle.texture);
      updateProductionHudTexture(
        textureHandle,
        display,
        productionHudLabelsRef.current,
        productionHudRenderOptionsRef.current
      );

      hud.scale.set(1, 1, 1);
      hud.updateMatrixWorld(true);
      runtime.hudBaseScale = resolveHudBaseScale(hud);
      applyPropPlacement(hud, placement, runtime.hudBaseScale);
      hud.userData.farmProductionHud = true;
      if (editing) applyProductionHudEditorHighlight(hud);

      if (productionHudTextureRef.current) {
        productionHudTextureRef.current.texture.dispose();
      }
      while (runtime.propsGroup.children.length > 0) {
        const old = runtime.propsGroup.children[0];
        runtime.propsGroup.remove(old);
        disposeObject3DMeshes(old);
      }
      productionHudTextureRef.current = textureHandle;
      runtime.propsGroup.add(hud);
    };

    const applyProductionHudTransform = (
      placement: Farm3dPropPlacement,
      editing: boolean
    ): boolean => {
      const hud = runtime.propsGroup.children[0] as THREE.Group | undefined;
      if (!hud?.userData?.farmProductionHud || !productionHudTextureRef.current) return false;
      const baseScale = resolveHudBaseScale(hud);
      applyPropPlacement(hud, placement, baseScale);
      if (editing) applyProductionHudEditorHighlight(hud);
      return true;
    };

    const playProductionHudAnimation = (display: ProductionHudDisplayState) => {
      const handle = productionHudTextureRef.current;
      if (!handle) return;
      productionHudAnimatorRef.current.play(
        handle,
        display,
        productionHudLabelsRef.current,
        productionHudRenderOptionsRef.current
      );
    };

    sceneApiRef.current = {
      populateRacks: (machines, capacity, placements, preview) =>
        populateRacks(machines, capacity, placements, preview),
      refreshProductionHud: (placement, editing, display) => {
        if (applyProductionHudTransform(placement, editing)) {
          return Promise.resolve();
        }
        const gen = ++productionHudMountGenRef.current;
        return mountProductionHud(placement, editing, display, gen);
      },
      playProductionHudAnimation,
    };

    return () => {
      runtime.disposed = true;
      runtimeRef.current = null;
      roomLoadedRef.current = false;
      sceneApiRef.current = null;
      cameraSceneRef.current = null;
      cancelAnimationFrame(runtime.animationId);
      runtime.resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
      if (runtime.roomRoot) {
        runtime.scene.remove(runtime.roomRoot);
        disposeObject3DMeshes(runtime.roomRoot);
      }
      disposeObject3DMeshes(runtime.racksGroup);
      disposeObject3DMeshes(runtime.propsGroup);
      if (renderer.domElement.parentElement === host) {
        host.removeChild(renderer.domElement);
      }
      productionHudTextureRef.current?.texture.dispose();
      productionHudTextureRef.current = null;
      productionHudAnimatorRef.current.stop();
      rackTemplateCache.clear();
    };
  }, [useFallback2d]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (useFallback2d || !runtime || runtime.disposed) return;

    const showLoadingOverlay = !roomLoadedRef.current;
    if (showLoadingOverlay) setLoadingRoom(true);

    let cancelled = false;
    roomLoadingRef.current = true;

    const mountRoom = async () => {
      const loadGen = ++runtime.roomLoadGen;
      try {
        let room: THREE.Group;
        try {
          room = await loadGltf(FARM_3D_ROOM_GLB, baseDetailRef.current);
        } catch (primaryErr) {
          console.warn('base.glb unavailable, using compact room:', primaryErr);
          room = await loadGltf(FARM_3D_ROOM_FALLBACK_GLB);
        }
        if (cancelled || loadGen !== runtime.roomLoadGen || runtime.disposed) {
          disposeObject3DMeshes(room);
          return;
        }

        const frame = computeRoomFrame(room);
        centerRoomOnFloor(room, frame);
        room.updateMatrixWorld(true);
        const nextRoomBox = new THREE.Box3().setFromObject(room);
        runtime.renderProfile = resolveFarm3dRenderProfile(
          baseDetailRef.current,
          machineDetailRef.current
        );
        enhanceRoomFloorMaterials(room);
        applyTextureQuality(room, runtime.renderProfile.maxAnisotropy);

        const nextLayoutSlots =
          findNamedSlotLayouts(room) ?? buildFarm3dSlotsFromBox(nextRoomBox, slotCapacity);

        const previousRoom = runtime.roomRoot;
        runtime.roomRoot = room;
        runtime.roomBox = nextRoomBox;
        runtime.layoutSlots = nextLayoutSlots;
        if (lastHudRoomSlotCapacityRef.current !== slotCapacity) {
          runtime.hudReferenceRoomHeight = 0;
          runtime.hudBaseScale = 0;
          lastHudRoomSlotCapacityRef.current = slotCapacity;
        }
        runtime.scene.add(room);
        if (previousRoom) {
          runtime.scene.remove(previousRoom);
          disposeObject3DMeshes(previousRoom);
        }

        onLayoutSlotsReadyRef.current?.(runtime.layoutSlots);

        const aspect = runtime.host.clientWidth / Math.max(runtime.host.clientHeight, 1);
        frameCameraToRoom(runtime.camera, runtime.roomBox, aspect);
        runtime.controls.target.copy(getRoomCameraTarget(runtime.roomBox));
        configureOrbitControls(
          runtime.controls,
          runtime.roomBox,
          aspect,
          runtime.heightState,
          cameraHeightRef.current,
          runtime.camera
        );
        runtime.controls.enabled = true;
        cameraSceneRef.current = {
          applyHeight: (percent) =>
            applyCameraHeightOffset(
              runtime.camera,
              runtime.controls,
              runtime.roomBox,
              percent,
              runtime.heightState
            ),
        };

        updateSceneFog(runtime.scene, runtime.roomBox);
        setupFarmRoomLighting(runtime.scene, runtime.roomBox, isLowRef.current);
        applyRuntimeRenderProfile(
          runtime,
          isLowRef.current,
          baseDetailRef.current,
          machineDetailRef.current
        );

        await sceneApiRef.current?.populateRacks(
          asicsRef.current,
          slotCapacity,
          placementsRef.current,
          editorPreviewRef.current
        );
        if (cancelled || loadGen !== runtime.roomLoadGen || runtime.disposed) return;

        lastRackSceneKeyRef.current = buildRackSceneKey(
          asicsRef.current,
          slotCapacity,
          placementsRef.current,
          editorPreviewRef.current,
          machineDetailRef.current,
          JSON.stringify(getFarm3dLineAssignments()),
          customModelsRevisionRef.current
        );

        const savedHud = productionHudPlacementRef.current;
        const draftHud = productionHudDraftRef.current;
        const activeHud = mergeProductionHudPlacement(savedHud, draftHud);
        const hudPlacement = activeHud ?? createDefaultProductionHudPlacement(runtime.roomBox);
        if (!savedHud && !draftHud) {
          onDefaultProductionHudReadyRef.current?.(hudPlacement);
        }
        await sceneApiRef.current?.refreshProductionHud(
          hudPlacement,
          productionHudEditingRef.current,
          productionHudDisplayRef.current
        );

        roomLoadedRef.current = true;
        if (!cancelled && !runtime.disposed) setLoadingRoom(false);
      } catch (err) {
        console.error('FarmScene3DView load failed:', err);
        if (!cancelled && !runtime.disposed) {
          setLoadingRoom(false);
          setUseFallback2d(true);
        }
      } finally {
        if (!cancelled) roomLoadingRef.current = false;
      }
    };

    void mountRoom();
    return () => {
      cancelled = true;
      roomLoadingRef.current = false;
    };
  }, [baseDetail, slotCapacity, useFallback2d]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (useFallback2d || !runtime || runtime.disposed || !runtime.roomRoot) return;

    applyRuntimeRenderProfile(
      runtime,
      isLowRef.current,
      baseDetailRef.current,
      machineDetailRef.current
    );
  }, [baseDetail, machineDetail, useFallback2d]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (useFallback2d || !runtime || runtime.disposed || !runtime.roomRoot) return;
    setupFarmRoomLighting(runtime.scene, runtime.roomBox, isLowRef.current);
  }, [isLow, useFallback2d]);

  useEffect(() => {
    if (useFallback2d || loadingRoom || !activeProductionHudPlacement) return;
    void sceneApiRef.current?.refreshProductionHud(
      activeProductionHudPlacement,
      productionHudEditing,
      productionHudDisplayRef.current
    );
  }, [productionHudEditing, productionHudGeometryKey, useFallback2d]);

  useEffect(() => {
    if (useFallback2d || loadingRoom || !productionHudTextureRef.current) return;
    if (productionHudAnimatorRef.current.isActive()) return;
    const runtime = runtimeRef.current;
    if (runtime) runtime.lastHudDisplayKey = '';
    updateProductionHudTexture(
      productionHudTextureRef.current,
      productionHudDisplayRef.current,
      productionHudLabelsRef.current,
      productionHudRenderOptions
    );
  }, [
    loadingRoom,
    productionHudRenderOptions.displayStyle,
    productionHudRenderOptions.infoScale,
    useFallback2d,
  ]);

  useEffect(() => {
    if (useFallback2d || loadingRoom || hudAnimationTrigger < 1) return;
    sceneApiRef.current?.playProductionHudAnimation(productionHudDisplayRef.current);
  }, [hudAnimationTrigger, loadingRoom, useFallback2d]);

  useEffect(() => {
    if (useFallback2d || loadingRoom || roomLoadingRef.current) return;
    if (rackSceneKey === lastRackSceneKeyRef.current) return;
    lastRackSceneKeyRef.current = rackSceneKey;
    void sceneApiRef.current?.populateRacks(
      asics,
      slotCapacity,
      machinePlacements,
      editorPreview
    );
  }, [asics, editorPreview, loadingRoom, machinePlacements, rackSceneKey, slotCapacity, useFallback2d]);

  useEffect(() => {
    if (useFallback2d || loadingRoom) return;
    cameraSceneRef.current?.applyHeight(cameraHeight);
  }, [cameraHeight, loadingRoom, useFallback2d]);

  if (useFallback2d) {
    return (
      <FarmSceneView
        asics={asics}
        slotCapacity={slotCapacity}
        readOnly={readOnly}
        onSelectMachine={onSelectMachine}
      />
    );
  }

  return (
    <div className="mcm-farm-scene mcm-farm-scene--3d">
      <div className="mcm-farm-scene__stage mcm-farm-scene__stage--3d">
        <div ref={hostRef} className="mcm-farm-scene__canvas-host" aria-label={t('farm.scene.aria')} />
        <div className="mcm-farm-scene__hud">
          {hud}
          {loadingRoom && (
            <p className="mcm-farm-scene__loading" role="status">
              {t('farm.scene.loading')}
            </p>
          )}
          {!loadingRoom && showDevControls && (
            <button
              type="button"
              className="mcm-farm-scene__hud-anim-btn"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() =>
                sceneApiRef.current?.playProductionHudAnimation(productionHudDisplayRef.current)
              }
              title={t('farm.scene3d.playHudAnimation')}
              aria-label={t('farm.scene3d.playHudAnimation')}
            >
              ▶
            </button>
          )}
          {!loadingRoom && (
            <p className="mcm-farm-scene__rotate-hint">{t('farm.scene.rotateHint')}</p>
          )}
          {!loadingRoom && showDevControls && (
            <div
              className="mcm-farm-scene__height-control"
              onPointerDown={(event) => event.stopPropagation()}
            >
              <span className="mcm-farm-scene__height-label" aria-hidden>
                ▲
              </span>
              <input
                type="range"
                className="mcm-farm-scene__height-slider"
                min={0}
                max={100}
                step={1}
                value={cameraHeight}
                onChange={(event) => setCameraHeight(Number(event.target.value))}
                aria-label={t('farm.scene.cameraHeight')}
                title={t('farm.scene.cameraHeight')}
              />
              <span className="mcm-farm-scene__height-label" aria-hidden>
                ▼
              </span>
            </div>
          )}
          {!readOnly && !loadingRoom && asics.length === 0 && (
            <p className="mcm-farm-scene__hint">{t('farm.scene.emptyHint')}</p>
          )}
          {overflowCount > 0 && (
            <p className="mcm-farm-scene__overflow-note mcm-farm-scene__overflow-note--hud">
              {t('farm.scene.overflow', { count: overflowCount })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
