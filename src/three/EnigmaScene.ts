import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { KEYBOARD_ROWS } from '../ui/layout';
import type {
  EnigmaSceneHandle,
  MachineKind,
  PlugPair,
  SceneHighlights,
  SceneMachineView,
} from './contract';
import {
  letterPlaneGeometry,
  makeGlowTexture,
  makeLetterAtlas,
  makePlaqueTexture,
  makeRotorStripTexture,
  makeShadowTexture,
  makeWoodTexture,
} from './textures';

/* Model dimensions (world units). The machine sits on y = 0. */
const DECK_TOP = 1.81;
const WINDOW_Y = 2.46;
const WINDOW_Z = -0.94;
const HOLE_RADIUS = 0.25;
const KEY_PITCH = 0.56;
const LAMP_ROW_Z = [-0.62, -0.28, 0.06];
const KEY_ROW_Z = [0.64, 1.06, 1.48];
const FRONT_Z = 2.3;

const WINDOW_X: Record<MachineKind, readonly number[]> = {
  M3: [-0.76, 0, 0.76],
  M4: [-1.14, -0.38, 0.38, 1.14],
};
const WHEEL_Z: Record<MachineKind, readonly number[]> = {
  M3: [-1.32, -1.62, -1.92],
  M4: [-1.17, -1.44, -1.71, -1.98],
};

/* Camera framing. */
const TARGET = new THREE.Vector3(0, 2.32, -0.1);
const CAMERA_FOV = 30;
const FIT_HALF_WIDTH = 4.35;
const FIT_HALF_HEIGHT = 2.72;
const AZIMUTH = 0.42;
const ELEVATION = 0.33;

const CABLE_COLORS = [0xb5432f, 0xd29a3a, 0x3f7d7a, 0x34495e, 0x2a2119, 0xcfc1a3, 0x8c3b52];

interface RotorAnim {
  from: number;
  to: number;
  start: number;
  dur: number;
}

function roundedRect(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function windowPlateGeometry(holeXs: readonly number[]): THREE.ExtrudeGeometry {
  const shape = roundedRect(4.7, 0.86, 0.13);
  for (const x of holeXs) {
    const hole = new THREE.Path();
    hole.absarc(x, 0, HOLE_RADIUS, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: false,
    curveSegments: 20,
  });
}

export async function createEnigmaScene(container: HTMLElement): Promise<EnigmaSceneHandle> {
  const measure = () => ({
    w: Math.max(1, container.clientWidth),
    h: Math.max(1, container.clientHeight),
  });

  /* ------------------------------------------------------------------ */
  /* Renderer, scene, camera, lights                                     */
  /* ------------------------------------------------------------------ */

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (error) {
    throw new Error(`WebGL is unavailable: ${String(error)}`);
  }
  if (!renderer.getContext()) throw new Error('WebGL context could not be created');

  const initial = measure();
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(initial.w, initial.h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.dataset.testid = 'machine-canvas-el';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, initial.w / initial.h, 0.1, 120);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xfff1d8, 0x2b2118, 1.2));
  const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.5);
  keyLight.position.set(6.5, 9.5, 7.5);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xa9c2e6, 0.85);
  rimLight.position.set(-7, 4.5, 2.5);
  scene.add(rimLight);
  const frontFill = new THREE.DirectionalLight(0xffd9ad, 0.6);
  frontFill.position.set(0, 3.5, 8);
  scene.add(frontFill);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ */
  /* Shared textures and materials                                       */
  /* ------------------------------------------------------------------ */

  const woodTexture = makeWoodTexture();
  const atlas = makeLetterAtlas();
  const stripSource = makeRotorStripTexture();

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTexture, roughness: 0.62, metalness: 0.04 });
  const bakeliteMat = new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: 0.46, metalness: 0.18 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x26231e, roughness: 0.5, metalness: 0.5 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x211e19, roughness: 0.46, metalness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc79a4d, roughness: 0.32, metalness: 0.85 });
  const brassDarkMat = new THREE.MeshStandardMaterial({ color: 0x8e6a30, roughness: 0.45, metalness: 0.75 });
  const feltMat = new THREE.MeshStandardMaterial({ color: 0x2f3428, roughness: 0.95, metalness: 0 });
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x171411, roughness: 0.4, metalness: 0.18 });
  const plugPanelMat = new THREE.MeshStandardMaterial({ color: 0x16130f, roughness: 0.5, metalness: 0.2 });
  const jackHoleMat = new THREE.MeshBasicMaterial({ color: 0x060504, toneMapped: false });
  const lampOffMat = new THREE.MeshStandardMaterial({ color: 0xe9dcc2, roughness: 0.5, metalness: 0.05 });
  const lampOnMat = new THREE.MeshStandardMaterial({
    color: 0xffd88c,
    emissive: 0xffb042,
    emissiveIntensity: 2.2,
    roughness: 0.4,
    metalness: 0,
  });
  const keyLabelMat = new THREE.MeshBasicMaterial({
    map: atlas,
    transparent: true,
    depthWrite: false,
    color: 0xf4e6cb,
    toneMapped: false,
  });
  const lampLabelMat = new THREE.MeshBasicMaterial({
    map: atlas,
    transparent: true,
    depthWrite: false,
    color: 0x3a2a15,
    toneMapped: false,
  });
  const plaqueMaterial = new THREE.MeshStandardMaterial({
    map: makePlaqueTexture('M3'),
    roughness: 0.42,
    metalness: 0.5,
  });
  const cableMaterials = CABLE_COLORS.map(
    (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.58, metalness: 0.08 }),
  );

  const root = new THREE.Group();
  scene.add(root);

  /* ------------------------------------------------------------------ */
  /* Ground shadow                                                       */
  /* ------------------------------------------------------------------ */

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 7.4),
    new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false, opacity: 0.92 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.002, -0.25);
  scene.add(shadow);

  /* ------------------------------------------------------------------ */
  /* Oak case, deck and rotor tower                                      */
  /* ------------------------------------------------------------------ */

  const base = new THREE.Mesh(new RoundedBoxGeometry(7.0, 1.75, 4.6, 4, 0.1), woodMat);
  base.position.set(0, 0.875, 0);
  root.add(base);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.1, 3.32), bakeliteMat);
  deck.position.set(0, DECK_TOP - 0.05, 0.63);
  root.add(deck);

  for (const x of [-3.24, 3.24]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 3.32), brassMat);
    trim.position.set(x, DECK_TOP + 0.0125, 0.63);
    root.add(trim);
  }
  const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(6.52, 0.025, 0.04), brassMat);
  frontTrim.position.set(0, DECK_TOP + 0.0125, 2.28);
  root.add(frontTrim);

  const tower = new THREE.Mesh(new RoundedBoxGeometry(5.6, 1.25, 1.35, 3, 0.06), darkMetalMat);
  tower.position.set(0, 2.37, -1.62);
  root.add(tower);

  const towerTrim = new THREE.Mesh(new THREE.BoxGeometry(5.64, 0.04, 0.06), brassMat);
  towerTrim.position.set(0, 2.99, -0.97);
  root.add(towerTrim);

  /* ------------------------------------------------------------------ */
  /* Rotor windows: plates with real holes, letter strips, bezels        */
  /* ------------------------------------------------------------------ */

  const plateGroup = new THREE.Group();
  plateGroup.position.set(0, WINDOW_Y, WINDOW_Z);
  root.add(plateGroup);

  const plate3 = new THREE.Mesh(windowPlateGeometry(WINDOW_X.M3), plateMat);
  const plate4 = new THREE.Mesh(windowPlateGeometry(WINDOW_X.M4), plateMat);
  plateGroup.add(plate3, plate4);

  const stripGeometry = new THREE.PlaneGeometry(0.56, 0.56);
  const stripMeshes: THREE.Mesh[] = [];
  const stripTextures: THREE.CanvasTexture[] = [];
  for (let i = 0; i < 4; i += 1) {
    const texture = stripSource.clone();
    texture.needsUpdate = true;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      color: 0xf4e3bf,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(stripGeometry, material);
    mesh.position.set(0, 0, -0.003);
    plateGroup.add(mesh);
    stripMeshes.push(mesh);
    stripTextures.push(texture);
  }

  const bezels: THREE.Mesh[] = [];
  const bezelGeometry = new THREE.TorusGeometry(HOLE_RADIUS + 0.012, 0.027, 10, 36);
  for (let i = 0; i < 4; i += 1) {
    const bezel = new THREE.Mesh(bezelGeometry, brassMat);
    bezel.position.set(0, 0, 0.088);
    plateGroup.add(bezel);
    bezels.push(bezel);
  }

  /* ------------------------------------------------------------------ */
  /* Keyboard and lamp panel                                             */
  /* ------------------------------------------------------------------ */

  const lampCapGeometry = new THREE.CylinderGeometry(0.125, 0.135, 0.05, 20);
  const lampRingGeometry = new THREE.RingGeometry(0.132, 0.156, 24);
  const keyGeometry = new THREE.CylinderGeometry(0.185, 0.2, 0.1, 24);
  const keyGroups: THREE.Group[] = new Array<THREE.Group>(26);
  const lampCaps: THREE.Mesh[] = new Array<THREE.Mesh>(26);
  const lampPositions: THREE.Vector3[] = new Array<THREE.Vector3>(26);

  KEYBOARD_ROWS.forEach((row, rowIndex) => {
    row.forEach((letter, col) => {
      const x = (col - (row.length - 1) / 2) * KEY_PITCH;
      const index = letter.charCodeAt(0) - 65;

      // Lamp (rear rows of the deck).
      const lampZ = LAMP_ROW_Z[rowIndex]!;
      const cap = new THREE.Mesh(lampCapGeometry, lampOffMat);
      cap.position.set(x, DECK_TOP + 0.04, lampZ);
      root.add(cap);
      const ring = new THREE.Mesh(lampRingGeometry, brassDarkMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, DECK_TOP + 0.018, lampZ);
      root.add(ring);
      const lampLabel = new THREE.Mesh(letterPlaneGeometry(letter), lampLabelMat);
      lampLabel.rotation.x = -Math.PI / 2;
      lampLabel.position.set(x, DECK_TOP + 0.067, lampZ);
      lampLabel.scale.setScalar(0.25);
      root.add(lampLabel);
      lampCaps[index] = cap;
      lampPositions[index] = new THREE.Vector3(x, DECK_TOP + 0.12, lampZ);

      // Key (front rows of the deck).
      const group = new THREE.Group();
      group.position.set(x, DECK_TOP, KEY_ROW_Z[rowIndex]!);
      const key = new THREE.Mesh(keyGeometry, keyMat);
      key.position.y = 0.05;
      group.add(key);
      const keyLabel = new THREE.Mesh(letterPlaneGeometry(letter), keyLabelMat);
      keyLabel.rotation.x = -Math.PI / 2;
      keyLabel.position.y = 0.104;
      keyLabel.scale.setScalar(0.27);
      group.add(keyLabel);
      root.add(group);
      keyGroups[index] = group;
    });
  });

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowTexture(),
      color: 0xffc66e,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.scale.set(0.9, 0.9, 1);
  glow.visible = false;
  root.add(glow);
  const GLOW_OFFSET = new THREE.Vector3(0, 0.1, 0.07);

  /* ------------------------------------------------------------------ */
  /* Plugboard panel, sockets, letters and cables                        */
  /* ------------------------------------------------------------------ */

  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(5.95, 0.98, 0.05), plugPanelMat);
  frontPanel.position.set(0, 0.93, FRONT_Z);
  root.add(frontPanel);

  const jackRingGeometry = new THREE.RingGeometry(0.066, 0.1, 20);
  const jackHoleGeometry = new THREE.CircleGeometry(0.06, 16);
  const jackPositions: THREE.Vector3[] = [];
  for (let index = 0; index < 26; index += 1) {
    const row = index < 13 ? 0 : 1;
    const col = index % 13;
    const x = (col - 6) * 0.39;
    const y = row === 0 ? 1.16 : 0.72;
    const z = FRONT_Z + 0.03;

    const ring = new THREE.Mesh(jackRingGeometry, brassMat);
    ring.position.set(x, y, z);
    root.add(ring);
    const hole = new THREE.Mesh(jackHoleGeometry, jackHoleMat);
    hole.position.set(x, y, z + 0.002);
    root.add(hole);
    const label = new THREE.Mesh(letterPlaneGeometry(String.fromCharCode(65 + index)), keyLabelMat);
    label.position.set(x, y + 0.15, z);
    label.scale.setScalar(0.15);
    root.add(label);

    jackPositions[index] = new THREE.Vector3(x, y, z + 0.008);
  }

  const cablesGroup = new THREE.Group();
  root.add(cablesGroup);

  function setPlugboard(pairs: readonly PlugPair[]): void {
    while (cablesGroup.children.length > 0) {
      const child = cablesGroup.children.pop() as THREE.Mesh;
      child.geometry.dispose();
    }
    pairs.forEach(([a, b], index) => {
      if (a === b || a < 0 || a > 25 || b < 0 || b > 25) return;
      const start = jackPositions[a]!;
      const end = jackPositions[b]!;
      const distance = start.distanceTo(end);
      const droop = 0.3 + distance * 0.14 + (index % 3) * 0.05;
      const control = new THREE.Vector3(
        (start.x + end.x) / 2,
        Math.min(start.y, end.y) - droop + 0.14,
        start.z + 0.62 + distance * 0.12,
      );
      const curve = new THREE.QuadraticBezierCurve3(start.clone(), control, end.clone());
      const geometry = new THREE.TubeGeometry(curve, 22, 0.028, 6, false);
      const cable = new THREE.Mesh(geometry, cableMaterials[index % cableMaterials.length]!);
      cablesGroup.add(cable);
    });
    requestRender();
  }

  /* ------------------------------------------------------------------ */
  /* Rotor thumbwheels on the right side of the tower                    */
  /* ------------------------------------------------------------------ */

  const wheelPivots: THREE.Group[] = [];
  const wheelGeometry = new THREE.CylinderGeometry(0.2, 0.2, 0.15, 24);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x2a2219, roughness: 0.48, metalness: 0.35 });
  const hubGeometry = new THREE.CylinderGeometry(0.075, 0.075, 0.17, 16);
  for (let i = 0; i < 4; i += 1) {
    const pivot = new THREE.Group();
    pivot.position.set(2.86, 2.4, 0);
    const wheel = new THREE.Mesh(wheelGeometry, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    pivot.add(wheel);
    const hub = new THREE.Mesh(hubGeometry, brassMat);
    hub.rotation.z = Math.PI / 2;
    pivot.add(hub);
    root.add(pivot);
    wheelPivots.push(pivot);
  }

  /* ------------------------------------------------------------------ */
  /* Open lid, felt lining, brass plaque, hinges, deck plaque            */
  /* ------------------------------------------------------------------ */

  const lid = new THREE.Group();
  lid.position.set(0, 3.4, -2.68);
  lid.rotation.x = -0.22;
  root.add(lid);

  const lidShell = new THREE.Mesh(new RoundedBoxGeometry(7.0, 3.05, 0.2, 4, 0.07), woodMat);
  lid.add(lidShell);

  const felt = new THREE.Mesh(new THREE.BoxGeometry(6.05, 2.0, 0.04), feltMat);
  felt.position.set(0, 0, 0.108);
  lid.add(felt);

  const frameSideGeometry = new THREE.BoxGeometry(0.035, 2.06, 0.03);
  for (const x of [-3.042, 3.042]) {
    const bar = new THREE.Mesh(frameSideGeometry, brassDarkMat);
    bar.position.set(x, 0, 0.12);
    lid.add(bar);
  }
  const frameBarGeometry = new THREE.BoxGeometry(6.12, 0.035, 0.03);
  for (const y of [-1.017, 1.017]) {
    const bar = new THREE.Mesh(frameBarGeometry, brassDarkMat);
    bar.position.set(0, y, 0.12);
    lid.add(bar);
  }

  const plaqueGeometry = new THREE.PlaneGeometry(3.05, (3.05 * 320) / 1024);
  const lidPlaque = new THREE.Mesh(plaqueGeometry, plaqueMaterial);
  lidPlaque.position.set(0, 0.04, 0.138);
  lid.add(lidPlaque);

  const deckPlaque = new THREE.Mesh(plaqueGeometry, plaqueMaterial);
  deckPlaque.rotation.x = -Math.PI / 2;
  deckPlaque.scale.setScalar(0.55);
  deckPlaque.position.set(0, DECK_TOP + 0.008, 1.99);
  root.add(deckPlaque);

  for (const x of [-2.35, 2.35]) {
    const hinge = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.1, 0.26, 2, 0.03), brassDarkMat);
    hinge.position.set(x, 1.86, -2.38);
    root.add(hinge);
  }

  /* ------------------------------------------------------------------ */
  /* Orbit controls                                                      */
  /* ------------------------------------------------------------------ */

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = !reduceMotion;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.62;
  controls.zoomSpeed = 0.75;
  controls.minAzimuthAngle = -0.62;
  controls.maxAzimuthAngle = 0.78;
  controls.minPolarAngle = 0.78;
  controls.maxPolarAngle = 1.42;

  /* ------------------------------------------------------------------ */
  /* State, machine view and rotor animation                             */
  /* ------------------------------------------------------------------ */

  let needsRender = true;
  let raf = 0;
  let inView = true;
  let disposed = false;

  let currentKind: MachineKind | null = null;
  let plaqueKind: MachineKind = 'M3';
  let visibleCount = 3;
  let machineInitialised = false;

  const display: [number, number, number, number] = [0, 0, 0, 0];
  const targetLetter: [number, number, number, number] = [0, 0, 0, 0];
  const anims: (RotorAnim | null)[] = [null, null, null, null];

  let activeKey: number | null = null;
  let activeLamp: number | null = null;

  function applyRotation(): void {
    for (let i = 0; i < visibleCount; i += 1) {
      const value = display[i]!;
      const texture = stripTextures[i]!;
      texture.offset.y = THREE.MathUtils.euclideanModulo((25 - value) / 26, 1);
      wheelPivots[i]!.rotation.x = -value * ((Math.PI * 2) / 26);
    }
  }

  function applyKind(kind: MachineKind): void {
    const xs = WINDOW_X[kind];
    const count = xs.length;
    plate3.visible = kind === 'M3';
    plate4.visible = kind === 'M4';
    for (let i = 0; i < 4; i += 1) {
      const on = i < count;
      stripMeshes[i]!.visible = on;
      bezels[i]!.visible = on;
      wheelPivots[i]!.visible = on;
      if (on) {
        stripMeshes[i]!.position.x = xs[i]!;
        bezels[i]!.position.x = xs[i]!;
        wheelPivots[i]!.position.z = WHEEL_Z[kind][i]!;
      }
    }
    if (plaqueKind !== kind) {
      const next = makePlaqueTexture(kind);
      const previous = plaqueMaterial.map;
      plaqueMaterial.map = next;
      plaqueMaterial.needsUpdate = true;
      previous?.dispose();
      plaqueKind = kind;
    }
  }

  function updateAnimations(now: number): boolean {
    let changed = false;
    for (let i = 0; i < 4; i += 1) {
      const anim = anims[i];
      if (!anim) continue;
      const progress = Math.min(1, Math.max(0, (now - anim.start) / anim.dur));
      const eased = 1 - Math.pow(1 - progress, 3);
      display[i] = anim.from + (anim.to - anim.from) * eased;
      if (progress >= 1) {
        display[i] = anim.to;
        anims[i] = null;
      }
      changed = true;
    }
    if (changed) applyRotation();
    return changed;
  }

  function setMachine(view: SceneMachineView): void {
    const kindChanged = view.kind !== currentKind;
    const visibleNow = view.kind === 'M4' ? 4 : 3;
    const targets: number[] =
      view.kind === 'M4'
        ? [view.greekPosition, view.positions[0], view.positions[1], view.positions[2]]
        : [view.positions[0], view.positions[1], view.positions[2]];

    const deltas: [number, number, number, number] = [0, 0, 0, 0];
    let totalDelta = 0;
    if (machineInitialised && !kindChanged) {
      for (let i = 0; i < visibleNow; i += 1) {
        const delta = (targets[i]! - targetLetter[i]! + 26) % 26;
        deltas[i] = delta;
        totalDelta += delta;
      }
    }

    const animate =
      machineInitialised && !kindChanged && !reduceMotion && totalDelta > 0 && totalDelta <= 8;

    if (kindChanged) applyKind(view.kind);
    visibleCount = visibleNow;

    const now = performance.now();
    if (animate) {
      for (let i = 0; i < visibleNow; i += 1) {
        const delta = deltas[i]!;
        if (delta > 0) {
          anims[i] = {
            from: display[i]!,
            to: display[i]! + delta,
            start: now,
            dur: Math.min(420, 150 + 55 * (delta - 1)),
          };
        }
      }
    } else if (reduceMotion || !machineInitialised || kindChanged || totalDelta > 8) {
      for (let i = 0; i < 4; i += 1) {
        anims[i] = null;
        if (i < visibleNow) display[i] = targets[i]!;
      }
    }
    // totalDelta === 0 with a running animation: keep rolling to the same target.

    for (let i = 0; i < visibleNow; i += 1) targetLetter[i] = targets[i]!;
    for (let i = visibleNow; i < 4; i += 1) anims[i] = null;

    machineInitialised = true;
    currentKind = view.kind;
    applyRotation();
    requestRender();
  }

  function setHighlights(highlights: SceneHighlights): void {
    const toIndex = (letter: string | null): number | null => {
      if (!letter) return null;
      const code = letter.charCodeAt(0) - 65;
      return code >= 0 && code < 26 ? code : null;
    };
    const keyIndex = toIndex(highlights.input);
    const lampIndex = toIndex(highlights.output);

    let changed = false;
    if (activeKey !== keyIndex) {
      if (activeKey !== null) keyGroups[activeKey]!.position.y = DECK_TOP;
      if (keyIndex !== null) keyGroups[keyIndex]!.position.y = DECK_TOP - 0.045;
      activeKey = keyIndex;
      changed = true;
    }
    if (activeLamp !== lampIndex) {
      if (activeLamp !== null) lampCaps[activeLamp]!.material = lampOffMat;
      if (lampIndex !== null) {
        lampCaps[lampIndex]!.material = lampOnMat;
        glow.position.copy(lampPositions[lampIndex]!).add(GLOW_OFFSET);
        glow.visible = true;
      } else {
        glow.visible = false;
      }
      activeLamp = lampIndex;
      changed = true;
    }
    if (changed) requestRender();
  }

  /* ------------------------------------------------------------------ */
  /* Camera fit, resizing, render loop                                   */
  /* ------------------------------------------------------------------ */

  let fitDistance = 14;

  function cameraHome(distance: number): THREE.Vector3 {
    const direction = new THREE.Vector3(
      Math.sin(AZIMUTH) * Math.cos(ELEVATION),
      Math.sin(ELEVATION),
      Math.cos(AZIMUTH) * Math.cos(ELEVATION),
    );
    return TARGET.clone().addScaledVector(direction, distance);
  }

  function computeFit(): number {
    const { w, h } = measure();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const tanV = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV) / 2);
    const tanH = tanV * camera.aspect;
    return Math.max(FIT_HALF_HEIGHT / tanV, FIT_HALF_WIDTH / tanH);
  }

  function applyDistanceLimits(): void {
    controls.minDistance = fitDistance * 0.55;
    controls.maxDistance = fitDistance * 1.55;
  }

  function resetView(): void {
    fitDistance = computeFit();
    camera.position.copy(cameraHome(fitDistance));
    controls.target.copy(TARGET);
    applyDistanceLimits();
    // reset() clears any damping momentum left over from a drag, then calls update().
    controls.saveState();
    controls.reset();
    requestRender();
  }

  function renderNow(): void {
    renderer.render(scene, camera);
    needsRender = false;
  }

  function requestRender(): void {
    needsRender = true;
    if (reduceMotion) renderNow();
  }

  function frame(now: number): void {
    raf = requestAnimationFrame(frame);
    if (!inView || document.hidden || disposed) return;
    const animating = updateAnimations(now);
    controls.update();
    if (needsRender || animating) {
      renderNow();
    }
  }

  const resizeObserver = new ResizeObserver(() => {
    if (disposed) return;
    const previousFit = fitDistance;
    const { w, h } = measure();
    fitDistance = computeFit();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    applyDistanceLimits();

    const offset = camera.position.clone().sub(controls.target);
    const distance = offset.length();
    const clamped = Math.min(Math.max(distance, controls.minDistance), controls.maxDistance);
    if (Math.abs(clamped - distance) > 0.01) {
      if (Math.abs(fitDistance - previousFit) > previousFit * 0.12) {
        camera.position.copy(cameraHome(fitDistance));
        controls.target.copy(TARGET);
      } else {
        camera.position.copy(controls.target).addScaledVector(offset.normalize(), clamped);
      }
    }
    controls.update();
    requestRender();
  });
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      inView = entry ? entry.isIntersecting : true;
      if (inView) requestRender();
    },
    { threshold: 0.01 },
  );
  intersectionObserver.observe(container);

  const onVisibility = () => {
    if (!document.hidden) requestRender();
  };
  document.addEventListener('visibilitychange', onVisibility);

  controls.addEventListener('change', requestRender);

  // Initial camera placement and state.
  applyKind('M3');
  resetView();
  applyRotation();

  if (!reduceMotion) {
    raf = requestAnimationFrame(frame);
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    controls.removeEventListener('change', requestRender);
    controls.dispose();

    const seenGeometry = new Set<THREE.BufferGeometry>();
    const seenMaterial = new Set<THREE.Material>();
    const seenTextures = new Set<THREE.Texture>();
    const disposeMaterial = (material: THREE.Material) => {
      if (seenMaterial.has(material)) return;
      seenMaterial.add(material);
      const mapped = material as THREE.Material & { map?: THREE.Texture | null };
      if (mapped.map && !seenTextures.has(mapped.map)) {
        seenTextures.add(mapped.map);
        mapped.map.dispose();
      }
      material.dispose();
    };
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh & { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };
      if (mesh.geometry && !seenGeometry.has(mesh.geometry)) {
        seenGeometry.add(mesh.geometry);
        mesh.geometry.dispose();
      }
      const material = mesh.material;
      if (Array.isArray(material)) material.forEach(disposeMaterial);
      else if (material) disposeMaterial(material);
    });
    stripSource.dispose();
    envTarget.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
  }

  return {
    setMachine,
    setHighlights,
    setPlugboard,
    resetView,
    dispose,
  };
}
