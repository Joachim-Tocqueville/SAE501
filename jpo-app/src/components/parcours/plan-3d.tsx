"use client";

/*
 * Maquette 3D de l'IUT, étage par étage, coupée à hauteur d'appui (1,35 m) comme un plan d'architecte.
 * Les modèles (public/plans3d/etage-N.glb) sont exportés du fichier Blender du bâtiment.
 * - Vue « étage » : l'étage choisi est net, ceux du dessus s'envolent, ceux du dessous restent en transparence.
 * - Vue « éclatée » : tous les étages empilés et écartés ; un clic sur un étage le sélectionne.
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { PLAN3D_CUT, PLAN3D_FLOOR_HEIGHTS, PLAN3D_LABELS, type Plan3DLabel } from "./plan-3d-data";

const FLOOR_COUNT = PLAN3D_FLOOR_HEIGHTS.length;
const FLOOR_NAMES = ["RDC", "1er", "2e", "3e", "4e"];

/** Couleurs des matériaux exportés (nom Blender « p3d_xxx ») */
const COLORS: Record<string, string> = {
  wall: "#f7f5f0",
  door: "#e7e2d6",
  stairs: "#f2c94c",
  column: "#ffffff",
  slab: "#d9d5cc",
  furn: "#ffffff",
  furn_dark: "#8a8796",
  chair: "#f2b134",
  board: "#ffffff",
  glass: "#a9cbe0",
  cap: "#2b2765",
  sol_resto: "#f9d3a5",
  sol_biblio: "#cfe6c4",
  sol_mmi: "#b7e6df",
  sol_amphi: "#f6cfc7",
  sol_cours: "#dcd8f6",
  sol_sanit: "#d3e5f1",
  sol_circ: "#efece6",
  sol_admin: "#f5e5c6",
  sol_autre: "#e3e1dc",
};
const GLASS_OPACITY = 0.35;
/** Écart ajouté entre deux étages : vue étage / vue éclatée */
const GAP = { focus: 2.5, exploded: 9 };
/** Hauteur dont s'envolent les étages au-dessus de celui qu'on regarde */
const LIFT = 22;
const GHOST_OPACITY = 0.1;

export type Plan3DHighlight = { name: string; numbers: number[] };
/** Le bonhomme : position au sol, étage (de « from » à « to » dans un escalier, t de 0 à 1) */
export type Plan3DWalker = { x: number; z: number; from: number; to: number; t: number; heading: number; moving: boolean };
export type Plan3DRoute = { floor: number; leg: number; points: Array<{ x: number; z: number }> };

type Props = {
  floor: number;
  /** Salles du parcours (nom court du plan 2D) et leurs numéros d'étape */
  highlights: Plan3DHighlight[];
  onSelectFloor: (floor: number) => void;
  walker: Plan3DWalker;
  /** Trajets à pied, dessinés au sol de leur étage */
  routes: Plan3DRoute[];
  /** Étape en cours (son trajet est mis en avant) */
  activeLeg: number;
};

/** Ruban posé au sol le long d'un trajet (en pointillés si dash > 0) */
function ribbon(points: Array<{ x: number; z: number }>, width: number, y: number, dash = 0, gap = 0) {
  const pos: number[] = [];
  const half = width / 2;
  const quad = (ax: number, az: number, bx: number, bz: number) => {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 1e-3) return;
    const nx = (-dz / len) * half;
    const nz = (dx / len) * half;
    pos.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz, ax + nx, y, az + nz, bx - nx, y, bz - nz, ax - nx, y, az - nz);
  };
  const disc = (cx: number, cz: number) => {
    for (let k = 0; k < 12; k++) {
      const a0 = (k / 12) * Math.PI * 2;
      const a1 = ((k + 1) / 12) * Math.PI * 2;
      pos.push(cx, y, cz, cx + Math.cos(a0) * half, y, cz + Math.sin(a0) * half, cx + Math.cos(a1) * half, y, cz + Math.sin(a1) * half);
    }
  };
  let phase = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (!dash) {
      quad(a.x, a.z, b.x, b.z);
      disc(b.x, b.z);
      continue;
    }
    const ux = (b.x - a.x) / (len || 1);
    const uz = (b.z - a.z) / (len || 1);
    let s = 0;
    while (s < len) {
      const inDash = phase < dash;
      const step = Math.min((inDash ? dash : dash + gap) - phase, len - s);
      if (inDash) quad(a.x + ux * s, a.z + uz * s, a.x + ux * (s + step), a.z + uz * (s + step));
      s += step;
      phase = (phase + step) % (dash + gap);
    }
  }
  if (!dash && points.length) disc(points[0].x, points[0].z);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return geometry;
}

/** Petit bonhomme aux couleurs du site, avec bras et jambes qui balancent */
function makePerson() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  const mat = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const shirt = mat("#00a19a");
  const pants = mat("#1e1a5c");
  const skin = mat("#f3c9a4");
  const hair = mat("#2b2765");
  const limb = (radius: number, length: number, material: THREE.Material, x: number, y: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 4, 10), material);
    mesh.position.y = -(length / 2 + radius);
    pivot.add(mesh);
    body.add(pivot);
    return pivot;
  };
  const legs = [limb(0.1, 0.5, pants, -0.12, 0.78), limb(0.1, 0.5, pants, 0.12, 0.78)];
  const arms = [limb(0.075, 0.42, shirt, -0.35, 1.38), limb(0.075, 0.42, shirt, 0.35, 1.38)];
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.42, 6, 14), shirt);
  torso.position.y = 1.13;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), skin);
  head.position.y = 1.68;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.235, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hair);
  cap.position.y = 1.7;
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.2), hair);
  brim.position.set(0, 1.72, 0.24);
  body.add(torso, head, cap, brim);
  body.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  const flat = (geometry: THREE.BufferGeometry, color: number, opacity: number) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 13;
    group.add(mesh);
    return mesh;
  };
  flat(new THREE.CircleGeometry(0.45, 24), 0x1e1a5c, 0.25).position.y = 0.03;
  const halo = flat(new THREE.RingGeometry(0.62, 0.8, 32), 0x00a19a, 0.85);
  halo.position.y = 0.05;
  group.add(body);
  group.scale.setScalar(2.3);
  return { group, body, legs, arms, halo };
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

/** La salle du parcours correspond-elle à cette étiquette du modèle 3D ? */
/** Salles nommées autrement sur le plan 2D et dans le modèle Blender */
const ALIASES: Record<string, string> = { "fond vert": "studio 314" };

function matches(label: Plan3DLabel, name: string) {
  const a = normalize(label.label);
  const b = ALIASES[normalize(name)] ?? normalize(name);
  if (a === b || a.startsWith(`${b} `)) return true;
  const num = b.match(/\b\d{3}\b/);
  return num !== null && new RegExp(`\\b${num[0]}\\b`).test(a);
}

type FloorState = {
  group: THREE.Group;
  materials: Array<{ mat: THREE.MeshStandardMaterial; base: number }>;
  y: number;
  opacity: number;
  targetY: number;
  targetOpacity: number;
  solid: boolean;
};

type Pin = { mesh: THREE.Group; floor: number; pos: THREE.Vector3 };

type View = { floor: number; exploded: boolean; highlights: Plan3DHighlight[] };

export function Plan3D({ floor, highlights, onSelectFloor, walker, routes, activeLeg }: Props) {
  const walkerRef = useRef(walker);
  const routesRef = useRef({ routes, activeLeg });
  const pokeRef = useRef<(() => void) | null>(null);
  const routesApplyRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    walkerRef.current = walker;
    pokeRef.current?.();
  }, [walker]);

  useEffect(() => {
    routesRef.current = { routes, activeLeg };
    routesApplyRef.current?.();
  }, [routes, activeLeg]);

  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef(new Map<string, HTMLSpanElement>());
  const [exploded, setExploded] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [progress, setProgress] = useState(0);
  const viewRef = useRef<View>({ floor, exploded, highlights });
  const applyRef = useRef<(() => void) | null>(null);
  const recenterRef = useRef<(() => void) | null>(null);
  const selectRef = useRef(onSelectFloor);

  useEffect(() => {
    selectRef.current = onSelectFloor;
  }, [onSelectFloor]);

  useEffect(() => {
    viewRef.current = { floor, exploded, highlights };
    applyRef.current?.();
  }, [floor, exploded, highlights]);

  // Scène three.js : créée une fois, mise à jour via viewRef / applyRef
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.className = "plan3d__canvas";
    mount.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 1, 2000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 25;
    controls.maxDistance = 420;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.screenSpacePanning = true;

    scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d4ea, 1.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(60, 110, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    scene.add(sun);
    scene.add(sun.target);

    const floors: Array<FloorState | null> = Array.from({ length: FLOOR_COUNT }, () => null);
    const pins: Pin[] = [];
    const box = new THREE.Box3();
    /** Échantillon de points (x, z) du bâtiment, pour cadrer au plus juste */
    const footprint: Array<[number, number]> = [];
    let dirty = true;
    let disposed = false;
    let frame = 0;

    const baseY = (i: number, gap: number) => PLAN3D_FLOOR_HEIGHTS[i] + i * gap;

    // Où doit être chaque étage, et à quel point il est visible
    const apply = () => {
      const { floor: current, exploded: isExploded } = viewRef.current;
      const gap = isExploded ? GAP.exploded : GAP.focus;
      floors.forEach((state, i) => {
        if (!state) return;
        if (isExploded) {
          state.targetY = baseY(i, gap);
          state.targetOpacity = 1;
        } else {
          state.targetY = baseY(i, gap) + (i > current ? LIFT : 0);
          state.targetOpacity = i === current ? 1 : i < current ? GHOST_OPACITY : 0;
        }
        if (reduceMotion) {
          state.y = state.targetY;
          state.opacity = state.targetOpacity;
        }
      });
      updatePins();
      dirty = true;
    };
    applyRef.current = apply;

    // Repères (épingles) au-dessus des salles du parcours
    const pinMaterial = new THREE.MeshStandardMaterial({ color: 0x2f2a85, roughness: 0.4 });
    const pinGeometry = { head: new THREE.SphereGeometry(0.9, 24, 16), tip: new THREE.ConeGeometry(0.62, 1.7, 24) };
    const updatePins = () => {
      pins.forEach((pin) => scene.remove(pin.mesh));
      pins.length = 0;
      PLAN3D_LABELS.forEach((label) => {
        if (!viewRef.current.highlights.some((h) => matches(label, h.name))) return;
        const g = new THREE.Group();
        const head = new THREE.Mesh(pinGeometry.head, pinMaterial);
        head.position.y = 2.6;
        const tip = new THREE.Mesh(pinGeometry.tip, pinMaterial);
        tip.rotation.x = Math.PI;
        tip.position.y = 1.6;
        g.add(head, tip);
        g.traverse((o) => (o.castShadow = true));
        scene.add(g);
        pins.push({ mesh: g, floor: label.floor, pos: new THREE.Vector3(...label.pos) });
      });
    };

    const frameCamera = (instant: boolean) => {
      if (box.isEmpty()) return;
      const { floor: current, exploded: isExploded } = viewRef.current;
      // Volume à cadrer : l'étage ouvert, ou toute la pile en vue éclatée
      const low = isExploded ? 0 : baseY(current, GAP.focus);
      const high = isExploded ? baseY(FLOOR_COUNT - 1, GAP.exploded) + 3 : low + PLAN3D_CUT;
      const center = box.getCenter(new THREE.Vector3());
      const target = new THREE.Vector3(center.x, (low + high) / 2, center.z);
      // Vue axonométrique : bâtiment A en biais devant, aile B derrière
      if (!footprint.length) return;
      const dir = new THREE.Vector3(0.7, isExploded ? 0.52 : 0.72, 0.36).normalize();
      // On recule la caméra et on recentre jusqu'à ce que le bâtiment (points réels du modèle) remplisse l'image
      const points = footprint.flatMap(([x, z]) => [new THREE.Vector3(x, low, z), new THREE.Vector3(x, high, z)]);
      const probe = camera.clone();
      let distance = 300;
      for (let pass = 0; pass < 4; pass++) {
        probe.position.copy(target).addScaledVector(dir, distance);
        probe.lookAt(target);
        probe.updateMatrixWorld();
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        points.forEach((point) => {
          const p = point.clone().project(probe);
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          minY = Math.min(minY, p.y);
          maxY = Math.max(maxY, p.y);
        });
        const depth = target.clone().project(probe).z;
        const middle = new THREE.Vector3((minX + maxX) / 2, (minY + maxY) / 2, depth).unproject(probe);
        target.add(middle.sub(target));
        distance *= Math.max((maxX - minX) / 2, (maxY - minY) / 2) / 0.88;
      }
      const position = target.clone().addScaledVector(dir, distance);
      if (instant) {
        controls.target.copy(target);
        camera.position.copy(position);
      } else {
        flight = { fromT: controls.target.clone(), toT: target, fromP: camera.position.clone(), toP: position, t: 0 };
      }
      dirty = true;
    };
    let flight: { fromT: THREE.Vector3; toT: THREE.Vector3; fromP: THREE.Vector3; toP: THREE.Vector3; t: number } | null =
      null;
    recenterRef.current = () => frameCamera(reduceMotion);

    // Le bonhomme
    const person = makePerson();
    scene.add(person.group);
    let heading = walkerRef.current.heading;
    let stride = 0;
    pokeRef.current = () => (dirty = true);

    // Trajets au sol : pointillés violets, étape en cours en vert (visibles à travers les murs)
    let routeMeshes: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; floor: number; base: number }> = [];
    const applyRoutes = () => {
      routeMeshes.forEach(({ mesh, mat }) => {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mat.dispose();
      });
      routeMeshes = [];
      const { routes: list, activeLeg: active } = routesRef.current;
      list.forEach((r) => {
        const state = floors[r.floor];
        if (!state || r.points.length < 2) return;
        const isActive = r.leg === active;
        const y = PLAN3D_FLOOR_HEIGHTS[r.floor] + 0.1;
        const geometry = isActive ? ribbon(r.points, 0.7, y) : ribbon(r.points, 0.45, y, 0.7, 0.6);
        const mat = new THREE.MeshBasicMaterial({
          color: isActive ? 0x00a19a : 0x2f2a85,
          transparent: true,
          opacity: isActive ? 0.95 : 0.7,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geometry, mat);
        mesh.renderOrder = isActive ? 12 : 11;
        mesh.raycast = () => {};
        state.group.add(mesh);
        routeMeshes.push({ mesh, mat, floor: r.floor, base: mat.opacity });
      });
      dirty = true;
    };
    routesApplyRef.current = applyRoutes;

    // Garder le même cadrage quand on change d'étage : on déplace la caméra avec l'étage
    let lastFloor = viewRef.current.floor;
    let lastExploded = viewRef.current.exploded;
    const followView = () => {
      const { floor: current, exploded: isExploded } = viewRef.current;
      if (isExploded !== lastExploded) {
        frameCamera(reduceMotion);
      } else if (current !== lastFloor && !isExploded) {
        const dy = baseY(current, GAP.focus) - baseY(lastFloor, GAP.focus);
        const toT = controls.target.clone().add(new THREE.Vector3(0, dy, 0));
        const toP = camera.position.clone().add(new THREE.Vector3(0, dy, 0));
        if (reduceMotion) {
          controls.target.copy(toT);
          camera.position.copy(toP);
        } else {
          flight = { fromT: controls.target.clone(), toT, fromP: camera.position.clone(), toP, t: 0 };
        }
      }
      lastFloor = current;
      lastExploded = isExploded;
    };

    // Chargement des étages
    const draco = new DRACOLoader();
    draco.setDecoderPath("/draco/");
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    let loaded = 0;
    Promise.all(
      PLAN3D_FLOOR_HEIGHTS.map((_, i) =>
        loader.loadAsync(`/plans3d/etage-${i}.glb`).then((gltf) => {
          if (disposed) return;
          const group = new THREE.Group();
          group.add(gltf.scene);
          const materials: FloorState["materials"] = [];
          const cache = new Map<string, THREE.MeshStandardMaterial>();
          gltf.scene.traverse((object) => {
            if (!(object instanceof THREE.Mesh)) return;
            const key = String((object.material as THREE.Material).name ?? "").replace(/^p3d_/, "");
            let mat = cache.get(key);
            if (!mat) {
              const glass = key === "glass";
              mat = new THREE.MeshStandardMaterial({
                color: COLORS[key] ?? COLORS.wall,
                roughness: glass ? 0.15 : key === "cap" ? 1 : 0.85,
                metalness: 0,
                name: key,
                transparent: glass,
                opacity: glass ? GLASS_OPACITY : 1,
                depthWrite: !glass,
                side: THREE.DoubleSide,
              });
              cache.set(key, mat);
              materials.push({ mat, base: mat.opacity });
            }
            (object.material as THREE.Material).dispose();
            object.material = mat;
            object.castShadow = key !== "glass";
            object.receiveShadow = true;
          });
          scene.add(group);
          floors[i] = { group, materials, y: 0, opacity: 0, targetY: 0, targetOpacity: 0, solid: true };
          loaded += 1;
          setProgress(loaded / FLOOR_COUNT);
        }),
      ),
    )
      .then(() => {
        if (disposed) return;
        floors.forEach((state) => {
          if (!state) return;
          box.expandByObject(state.group);
          state.group.updateMatrixWorld(true);
          state.group.traverse((o) => {
            if (!(o instanceof THREE.Mesh)) return;
            const position = o.geometry.getAttribute("position");
            const v = new THREE.Vector3();
            for (let k = 0; k < position.count; k += 40) {
              v.fromBufferAttribute(position, k).applyMatrix4(o.matrixWorld);
              footprint.push([v.x, v.z]);
            }
          });
        });
        const size = box.getSize(new THREE.Vector3());
        const shadow = sun.shadow.camera;
        const half = Math.max(size.x, size.z) * 0.7;
        shadow.left = -half;
        shadow.right = half;
        shadow.top = half;
        shadow.bottom = -half;
        shadow.far = 400;
        shadow.updateProjectionMatrix();
        apply();
        // Apparition : les étages descendent en place
        floors.forEach((state) => {
          if (!state) return;
          state.y = reduceMotion ? state.targetY : state.targetY + 12;
          state.opacity = reduceMotion ? state.targetOpacity : 0;
        });
        frameCamera(true);
        applyRoutes();
        setStatus("ready");
      })
      .catch(() => {
        if (!disposed) setStatus("error");
      });

    // Taille du canvas
    const resize = () => {
      const { width, height } = mount.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      dirty = true;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    controls.addEventListener("change", () => (dirty = true));
    controls.addEventListener("start", () => (flight = null));

    // Clic sur un étage (vue éclatée) : on l'ouvre
    const raycaster = new THREE.Raycaster();
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      down = null;
      const rect = renderer.domElement.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const visible = floors.filter((s): s is FloorState => !!s && s.opacity > 0.5).map((s) => s.group);
      const hit = raycaster.intersectObjects(visible, true)[0];
      if (!hit) return;
      const index = floors.findIndex((s) => {
        let o: THREE.Object3D | null = hit.object;
        while (o && o !== s?.group) o = o.parent;
        return o !== null;
      });
      if (index >= 0 && viewRef.current.exploded) {
        setExploded(false);
        selectRef.current(index);
      }
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    // Boucle de rendu (on ne redessine que si quelque chose bouge)
    const projected = new THREE.Vector3();
    const corner = new THREE.Vector3();
    const timer = new THREE.Timer();
    const placeLabels = () => {
      const { width, height } = renderer.domElement.getBoundingClientRect();
      labelRefs.current.forEach((el, key) => {
        const [kind, index] = key.split(":");
        let floorIndex: number;
        if (kind === "floor") {
          floorIndex = Number(index);
          const state = floors[floorIndex];
          if (!state || box.isEmpty()) return void (el.style.opacity = "0");
          // Étiquette d'étage posée sur le coin du bâtiment le plus à gauche à l'écran
          let best = Infinity;
          for (const x of [box.min.x, box.max.x]) {
            for (const z of [box.min.z, box.max.z]) {
              corner.set(x, state.y + 1.2, z).project(camera);
              if (corner.x < best) {
                best = corner.x;
                projected.set(x, state.y + 1.2, z);
              }
            }
          }
          el.style.opacity = String(state.opacity);
        } else {
          const label = PLAN3D_LABELS[Number(index)];
          floorIndex = label.floor;
          const state = floors[floorIndex];
          if (!state) return void (el.style.opacity = "0");
          projected.set(label.pos[0], label.pos[1] - PLAN3D_FLOOR_HEIGHTS[floorIndex] + state.y, label.pos[2]);
          el.style.opacity = String(Math.max(0, state.opacity - 0.2) / 0.8);
        }
        projected.project(camera);
        let x = (projected.x * 0.5 + 0.5) * width;
        if (kind === "floor") x = Math.max(34, x - 28);
        const y = (-projected.y * 0.5 + 0.5) * height;
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
        if (projected.z > 1) el.style.opacity = "0";
      });
    };

    const tick = (now?: number) => {
      frame = requestAnimationFrame(tick);
      timer.update(now);
      const dt = Math.min(timer.getDelta(), 0.05);
      followView();
      let moving = controls.update();
      if (flight) {
        flight.t = Math.min(1, flight.t + dt / 0.7);
        const k = 1 - Math.pow(1 - flight.t, 3);
        controls.target.lerpVectors(flight.fromT, flight.toT, k);
        camera.position.lerpVectors(flight.fromP, flight.toP, k);
        if (flight.t >= 1) flight = null;
        moving = true;
      }
      const ease = 1 - Math.exp(-dt * 7);
      floors.forEach((state, i) => {
        if (!state) return;
        const dy = state.targetY - state.y;
        const dOpacity = state.targetOpacity - state.opacity;
        if (Math.abs(dy) > 0.005 || Math.abs(dOpacity) > 0.004) {
          state.y += dy * ease;
          state.opacity += dOpacity * ease;
          moving = true;
        } else {
          state.y = state.targetY;
          state.opacity = state.targetOpacity;
        }
        // Les modèles sont déjà à la hauteur réelle de leur étage : on n'ajoute que le décalage
        state.group.position.y = state.y - PLAN3D_FLOOR_HEIGHTS[i];
        state.group.visible = state.opacity > 0.01;
        const solid = state.opacity > 0.99;
        state.materials.forEach(({ mat, base }) => (mat.opacity = base * state.opacity));
        if (solid !== state.solid) {
          state.solid = solid;
          state.materials.forEach(({ mat, base }) => {
            mat.transparent = !solid || base < 1;
            mat.depthWrite = solid && base >= 1;
            mat.needsUpdate = true;
          });
          state.group.traverse((o) => {
            if (o instanceof THREE.Mesh) o.castShadow = solid && (o.material as THREE.Material).name !== "glass";
          });
        }
      });
      // Épingles : elles flottent au-dessus de la salle
      const t = timer.getElapsed();
      pins.forEach((pin, i) => {
        const state = floors[pin.floor];
        if (!state) return;
        pin.mesh.visible = state.opacity > 0.5;
        pin.mesh.position.set(
          pin.pos.x,
          pin.pos.y - PLAN3D_FLOOR_HEIGHTS[pin.floor] + state.y + (reduceMotion ? 0.4 : 0.4 + Math.sin(t * 2.4 + i) * 0.35),
          pin.pos.z,
        );
      });
      if (pins.length && !reduceMotion) moving = true;

      // Trajets : ils s'effacent avec leur étage
      routeMeshes.forEach((r) => (r.mat.opacity = r.base * (floors[r.floor]?.opacity ?? 0)));

      // Bonhomme : sur son étage, ou entre deux étages dans l'escalier
      const w = walkerRef.current;
      const fromState = floors[w.from];
      const toState = floors[w.to];
      if (fromState && toState) {
        // Dans l'escalier : il gravit (ou descend) un demi-étage, puis arrive sur l'étage suivant,
        // pour rester toujours sur l'étage affiché (les autres s'envolent ou s'effacent)
        const up = w.to >= w.from ? 1 : -1;
        const y = w.from === w.to ? fromState.y : w.t < 0.5 ? fromState.y + up * w.t * 3 : toState.y - up * (1 - w.t) * 3;
        person.group.position.set(w.x, y, w.z);
        const turn = Math.atan2(Math.sin(w.heading - heading), Math.cos(w.heading - heading));
        heading += reduceMotion ? turn : turn * Math.min(1, dt * 10);
        person.group.rotation.y = heading;
        person.group.visible = Math.max(fromState.opacity, toState.opacity) > 0.5;
        if (w.moving && !reduceMotion) {
          stride += dt * 11;
          moving = true;
        } else {
          stride = 0;
        }
        const swing = Math.sin(stride) * 0.6;
        person.legs[0].rotation.x = swing;
        person.legs[1].rotation.x = -swing;
        person.arms[0].rotation.x = -swing * 0.8;
        person.arms[1].rotation.x = swing * 0.8;
        person.body.position.y = Math.abs(Math.cos(stride)) * 0.05;
        if (!reduceMotion) person.halo.scale.setScalar(1 + Math.sin(t * 3) * 0.12);
        if (!reduceMotion) moving = true;
      } else {
        person.group.visible = false;
      }
      if (moving || dirty) {
        renderer.render(scene, camera);
        placeLabels();
        dirty = false;
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        }
      });
      pinGeometry.head.dispose();
      pinGeometry.tip.dispose();
      draco.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      applyRef.current = null;
      pokeRef.current = null;
      routesApplyRef.current = null;
      recenterRef.current = null;
    };
  }, []);

  // Étiquettes visibles : l'étage ouvert (ou toutes les salles du parcours en vue éclatée)
  const shown = PLAN3D_LABELS.map((label, index) => ({ label, index })).filter(({ label }) => {
    const target = highlights.some((h) => matches(label, h.name));
    return exploded ? target : label.floor === floor;
  });

  return (
    <div className="plan3d" ref={mountRef}>
      <div className="plan3d__labels" aria-hidden="true">
        {status === "ready" &&
          shown.map(({ label, index }) => {
            const target = highlights.find((h) => matches(label, h.name));
            return (
              <span
                key={`room:${index}`}
                ref={(el) => {
                  if (el) labelRefs.current.set(`room:${index}`, el);
                  else labelRefs.current.delete(`room:${index}`);
                }}
                className={`plan3d__label${target ? " is-target" : ""}${label.label === "TD" ? " is-minor" : ""}`}
              >
                {target && <b>{target.numbers.join(" · ")}</b>}
                {label.label}
              </span>
            );
          })}
        {status === "ready" &&
          exploded &&
          FLOOR_NAMES.map((name, i) => (
            <span
              key={`floor:${i}`}
              ref={(el) => {
                if (el) labelRefs.current.set(`floor:${i}`, el);
                else labelRefs.current.delete(`floor:${i}`);
              }}
              className={`plan3d__floor-tag${i === floor ? " is-active" : ""}`}
            >
              {name}
            </span>
          ))}
      </div>

      {status !== "ready" && (
        <div className="plan3d__status" role="status">
          {status === "loading" ? (
            <>
              <span className="plan3d__spinner" aria-hidden="true" />
              Chargement de la maquette… {Math.round(progress * 100)} %
            </>
          ) : (
            "La maquette 3D n’a pas pu être chargée. Le plan 2D reste disponible."
          )}
        </div>
      )}

      <div className="plan3d__tools">
        <button
          type="button"
          className={`plan3d__tool${exploded ? " is-active" : ""}`}
          aria-pressed={exploded}
          onClick={() => setExploded((value) => !value)}
          disabled={status !== "ready"}
        >
          {exploded ? "Vue de l’étage" : "Vue éclatée"}
        </button>
        <button
          type="button"
          className="plan3d__tool"
          onClick={() => recenterRef.current?.()}
          disabled={status !== "ready"}
        >
          Recentrer
        </button>
      </div>
      <p className="plan3d__hint">
        {exploded ? "Cliquez sur un étage pour l’ouvrir · " : ""}Glissez pour tourner · molette ou pincement pour zoomer
      </p>
    </div>
  );
}
