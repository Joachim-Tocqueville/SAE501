/*
 * Itinéraires dans la maquette 3D de l'IUT.
 *
 * public/plans3d/nav.json contient, pour chaque étage, une grille de 25 cm où l'on peut marcher
 * (sols des salles moins les murs, portes ouvertes), exportée du modèle Blender par scripts/export-nav3d.py.
 * Le chemin est cherché sur cette grille (on garde ses distances avec les murs), les étages sont reliés
 * par les vrais escaliers du bâtiment. Règle de l'IUT : on ne passe du bâtiment A au B qu'au 2e étage
 * (les autres passages sont fermés dans la grille).
 * Coordonnées : celles de la maquette (glTF), x et z en mètres.
 */
import type { Floor } from "./building-plan";

export type NavPoint = { floor: Floor; x: number; z: number };
export type XZ = { x: number; z: number };

export type StairId = "principal" | "nord" | "sud" | "aile" | "fond";

export const STAIRS: Array<{ id: StairId; name: string; landings: Partial<Record<Floor, [number, number]>> }> = [
  {
    id: "principal",
    name: "l’escalier principal",
    landings: { 0: [18.9, 0.1], 1: [16.8, 0.2], 2: [16.8, 0.2], 3: [16.8, 0.2], 4: [16.8, 0.2] },
  },
  { id: "nord", name: "l’escalier nord", landings: { 0: [17.1, -13.9], 1: [17.9, -23.3], 2: [20.5, -27.8], 3: [19.7, -21.1] } },
  { id: "sud", name: "l’escalier sud", landings: { 0: [22, 46], 1: [21.7, 47.4], 2: [21.6, 47.2], 3: [21.7, 47.2], 4: [21, 46] } },
  { id: "aile", name: "l’escalier du bâtiment B", landings: { 0: [4.2, 10.4], 1: [1.7, 8.1], 2: [5.3, 9.6], 3: [9.1, 9.3] } },
  { id: "fond", name: "l’escalier du fond du bâtiment B", landings: { 0: [-20.8, -1.8], 1: [-21.4, 1.6], 2: [-20.1, 4.2], 3: [-21.4, 2.3] } },
];

/** Entrée du public (sas du hall, rez-de-chaussée) */
export const NAV_START: NavPoint = { floor: 0, x: 19.9, z: 20 };

/** Où se trouve, dans la maquette, chaque salle du plan (identifiants de building-plan) */
export const NAV_ROOMS: Record<string, NavPoint> = {
  "amphi-luxembourg": { floor: 0, x: 27.8, z: 31.6 },
  "amphi-bossuet": { floor: 0, x: 27.9, z: -9.2 },
  "salle-manger": { floor: 0, x: -17.8, z: 16.5 },
  scolarite: { floor: 1, x: 30.4, z: -14.8 },
  "salle-fayol": { floor: 1, x: 29.5, z: -7.7 },
  secretariat: { floor: 1, x: 31.6, z: 29.6 },
  "salle-133": { floor: 1, x: -15.4, z: 4 },
  "salle-141": { floor: 1, x: -4.6, z: 15.6 },
  "salle-204": { floor: 2, x: 27, z: 14.7 },
  "salle-b4": { floor: 2, x: 27.2, z: 0.3 },
  bibliotheque: { floor: 2, x: -19.3, z: 16.6 },
  "salle-215": { floor: 2, x: -0.6, z: 15.3 },
  "salle-212": { floor: 2, x: -15.1, z: 4 },
  "salle-316": { floor: 3, x: -27.8, z: 17.2 },
  "salle-317": { floor: 3, x: -17.7, z: 16.5 },
  "salle-318": { floor: 3, x: -7.8, z: 15.8 },
  "salle-319": { floor: 3, x: 0.3, z: 15.2 },
  "salle-315": { floor: 3, x: -30.7, z: 11.1 },
  "fond-vert": { floor: 3, x: -30.5, z: -2.1 },
  regie: { floor: 3, x: -23.2, z: -2.6 },
  "salle-312": { floor: 3, x: -16, z: 4 },
  "salle-311": { floor: 3, x: -8.7, z: 3.5 },
};

export type NavFile = { res: number; x0: number; z0: number; w: number; h: number; floors: string[] };

type Grid = {
  walk: Uint8Array;
  /** Distance au mur le plus proche, en cases (plafonnée) */
  clear: Uint8Array;
  /** Numéro de zone connexe et taille de chaque zone */
  comp: Int32Array;
  sizes: number[];
};

export type Nav = { res: number; x0: number; z0: number; w: number; h: number; grids: Grid[] };

/** Un trajet : des marches sur un étage, séparées par des escaliers */
export type RouteStep =
  | { kind: "walk"; floor: Floor; points: XZ[] }
  | { kind: "stairs"; stair: StairId; from: Floor; to: Floor; start: XZ; end: XZ };

const MAIN_ZONE = 1500; // cases : en dessous, c'est un placard ou un palier isolé

export function parseNav(file: NavFile): Nav {
  const n = file.w * file.h;
  const grids = file.floors.map((b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const walk = new Uint8Array(n);
    for (let i = 0; i < n; i++) walk[i] = (bytes[i >> 3] >> (7 - (i & 7))) & 1;

    // Distance aux murs (parcours en largeur depuis toutes les cases bloquées)
    const clear = new Uint8Array(n).fill(255);
    const queue = new Int32Array(n);
    let head = 0;
    let tail = 0;
    for (let i = 0; i < n; i++) {
      if (!walk[i]) {
        clear[i] = 0;
        queue[tail++] = i;
      }
    }
    while (head < tail) {
      const i = queue[head++];
      const x = i % file.w;
      const d = clear[i] + 1;
      if (d > 12) continue;
      for (const j of [i - 1, i + 1, i - file.w, i + file.w]) {
        if (j < 0 || j >= n || (j === i - 1 && x === 0) || (j === i + 1 && x === file.w - 1)) continue;
        if (clear[j] > d) {
          clear[j] = d;
          queue[tail++] = j;
        }
      }
    }

    // Zones connexes
    const comp = new Int32Array(n);
    const sizes = [0];
    for (let s = 0; s < n; s++) {
      if (!walk[s] || comp[s]) continue;
      const id = sizes.length;
      let size = 0;
      head = 0;
      tail = 0;
      queue[tail++] = s;
      comp[s] = id;
      while (head < tail) {
        const i = queue[head++];
        size++;
        const x = i % file.w;
        for (const j of [i - 1, i + 1, i - file.w, i + file.w]) {
          if (j < 0 || j >= n || (j === i - 1 && x === 0) || (j === i + 1 && x === file.w - 1)) continue;
          if (walk[j] && !comp[j]) {
            comp[j] = id;
            queue[tail++] = j;
          }
        }
      }
      sizes.push(size);
    }
    return { walk, clear, comp, sizes };
  });
  return { res: file.res, x0: file.x0, z0: file.z0, w: file.w, h: file.h, grids };
}

let loading: Promise<Nav> | null = null;
export function loadNav(): Promise<Nav> {
  loading ??= fetch("/plans3d/nav.json")
    .then((response) => {
      if (!response.ok) throw new Error(`nav.json : ${response.status}`);
      return response.json() as Promise<NavFile>;
    })
    .then(parseNav);
  return loading;
}

const cellOf = (nav: Nav, x: number, z: number) => {
  const i = Math.min(nav.w - 1, Math.max(0, Math.floor((x - nav.x0) / nav.res)));
  const j = Math.min(nav.h - 1, Math.max(0, Math.floor((z - nav.z0) / nav.res)));
  return j * nav.w + i;
};
const pointOf = (nav: Nav, cell: number): XZ => ({
  x: nav.x0 + ((cell % nav.w) + 0.5) * nav.res,
  z: nav.z0 + (Math.floor(cell / nav.w) + 0.5) * nav.res,
});

/** Case marchable d'une grande zone la plus proche d'un point (portes, paliers, centres de salle) */
function snap(nav: Nav, floor: Floor, x: number, z: number): number {
  const g = nav.grids[floor];
  const start = cellOf(nav, x, z);
  const sx = start % nav.w;
  const sy = Math.floor(start / nav.w);
  for (let r = 0; r < 60; r++) {
    let best = -1;
    let bestScore = Infinity;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const cx = sx + dx;
        const cy = sy + dy;
        if (cx < 0 || cy < 0 || cx >= nav.w || cy >= nav.h) continue;
        const c = cy * nav.w + cx;
        if (!g.walk[c] || g.sizes[g.comp[c]] < MAIN_ZONE) continue;
        // Préférer une case un peu dégagée (pas collée au mur)
        const score = Math.hypot(dx, dy) - Math.min(g.clear[c], 3) * 0.6;
        if (score < bestScore) {
          bestScore = score;
          best = c;
        }
      }
    }
    if (best >= 0) return best;
  }
  return start;
}

/* ---------- Plus courts chemins sur la grille d'un étage ---------- */

class Heap {
  private items: Array<[number, number]> = [];
  get size() {
    return this.items.length;
  }
  push(cost: number, value: number) {
    const a = this.items;
    a.push([cost, value]);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): [number, number] {
    const a = this.items;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

type Field = { dist: Float64Array; prev: Int32Array };
const fields = new WeakMap<Nav, Map<string, Field>>();

/** Distances depuis une case vers tout l'étage (Dijkstra, 8 voisins, on évite de raser les murs) */
function fieldFrom(nav: Nav, floor: Floor, source: number): Field {
  let cache = fields.get(nav);
  if (!cache) fields.set(nav, (cache = new Map()));
  const key = `${floor}:${source}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const g = nav.grids[floor];
  const n = nav.w * nav.h;
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const heap = new Heap();
  dist[source] = 0;
  heap.push(0, source);
  const w = nav.w;
  const steps = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];
  const penalty = (c: number) => {
    const d = g.clear[c];
    return d <= 1 ? 3 : d === 2 ? 1.2 : d === 3 ? 0.4 : d === 4 ? 0.1 : 0;
  };
  while (heap.size) {
    const [d, i] = heap.pop();
    if (d > dist[i]) continue;
    const x = i % w;
    const y = (i - x) / w;
    for (const [dx, dy, len] of steps) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= nav.h) continue;
      const j = ny * w + nx;
      if (!g.walk[j]) continue;
      if (dx && dy && (!g.walk[y * w + nx] || !g.walk[ny * w + x])) continue; // pas de coin coupé
      const nd = d + len * (1 + penalty(j));
      if (nd < dist[j]) {
        dist[j] = nd;
        prev[j] = i;
        heap.push(nd, j);
      }
    }
  }
  const field = { dist, prev };
  cache.set(key, field);
  return field;
}

/** Une case voit-elle l'autre sans passer près d'un mur ? (pour lisser le chemin) */
function sees(nav: Nav, floor: Floor, a: number, b: number) {
  const g = nav.grids[floor];
  const ax = a % nav.w;
  const ay = Math.floor(a / nav.w);
  const bx = b % nav.w;
  const by = Math.floor(b / nav.w);
  const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  for (let k = 1; k < n; k++) {
    const x = Math.round(ax + ((bx - ax) * k) / n);
    const y = Math.round(ay + ((by - ay) * k) / n);
    const c = y * nav.w + x;
    if (!g.walk[c] || g.clear[c] < 3) return false;
  }
  return true;
}

function walkPoints(nav: Nav, floor: Floor, field: Field, target: number): XZ[] {
  const cells: number[] = [];
  for (let c = target; c !== -1; c = field.prev[c]) cells.unshift(c);
  // Lissage : on file tout droit tant que la vue est dégagée
  const kept = [cells[0]];
  let i = 0;
  while (i < cells.length - 1) {
    let j = i + 1;
    while (j + 1 < cells.length && sees(nav, floor, cells[i], cells[j + 1])) j++;
    kept.push(cells[j]);
    i = j;
  }
  return kept.map((c) => pointOf(nav, c));
}

/* ---------- Itinéraire complet, d'un étage à l'autre ---------- */

const STAIR_COST = 9; // mètres « équivalents » par étage monté ou descendu
const STAIR_CHANGE = 6; // petite pénalité pour un changement d'escalier

type Node = { key: string; floor: Floor; cell: number; stair?: StairId };

export function route(nav: Nav, from: NavPoint, to: NavPoint): RouteStep[] {
  const nodes = new Map<string, Node>();
  const add = (node: Node) => nodes.set(node.key, node);
  add({ key: "from", floor: from.floor, cell: snap(nav, from.floor, from.x, from.z) });
  add({ key: "to", floor: to.floor, cell: snap(nav, to.floor, to.x, to.z) });
  for (const stair of STAIRS) {
    for (const [f, [x, z]] of Object.entries(stair.landings) as Array<[string, [number, number]]>) {
      const floor = Number(f) as Floor;
      add({ key: `${stair.id}:${floor}`, floor, cell: snap(nav, floor, x, z), stair: stair.id });
    }
  }

  // Dijkstra sur les points clés ; les marches d'un étage sont mesurées sur la grille
  const best = new Map<string, number>([["from", 0]]);
  const back = new Map<string, string>();
  const done = new Set<string>();
  const heap = new Heap();
  const keys = [...nodes.keys()];
  heap.push(0, 0);
  const indexOf = new Map(keys.map((k, i) => [k, i]));
  while (heap.size) {
    const [d, index] = heap.pop();
    const key = keys[index];
    if (done.has(key)) continue;
    done.add(key);
    if (key === "to") break;
    const node = nodes.get(key)!;
    const relax = (next: Node, cost: number) => {
      const nd = d + cost;
      if (nd < (best.get(next.key) ?? Infinity)) {
        best.set(next.key, nd);
        back.set(next.key, key);
        heap.push(nd, indexOf.get(next.key)!);
      }
    };
    // À pied sur le même étage
    const field = fieldFrom(nav, node.floor, node.cell);
    for (const other of nodes.values()) {
      if (other.floor !== node.floor || other.key === key) continue;
      const cost = field.dist[other.cell];
      if (Number.isFinite(cost)) relax(other, cost * nav.res + (other.stair && node.stair && other.stair !== node.stair ? STAIR_CHANGE : 0));
    }
    // Par l'escalier, un étage plus haut ou plus bas
    if (node.stair) {
      for (const f of [node.floor - 1, node.floor + 1]) {
        const next = nodes.get(`${node.stair}:${f}`);
        if (next) relax(next, STAIR_COST);
      }
    }
  }
  if (!back.has("to") && !(from.floor === to.floor && nodes.get("from")!.cell === nodes.get("to")!.cell)) return [];

  const chain: Node[] = [];
  for (let k: string | undefined = "to"; k; k = back.get(k)) chain.unshift(nodes.get(k)!);

  const steps: RouteStep[] = [];
  for (let i = 1; i < chain.length; i++) {
    const a = chain[i - 1];
    const b = chain[i];
    if (a.floor === b.floor) {
      const points = walkPoints(nav, a.floor, fieldFrom(nav, a.floor, a.cell), b.cell);
      if (points.length > 1) steps.push({ kind: "walk", floor: a.floor, points });
    } else {
      const last = steps[steps.length - 1];
      if (last?.kind === "stairs" && last.stair === a.stair && last.to === a.floor) {
        last.to = b.floor;
        last.end = pointOf(nav, b.cell);
      } else {
        steps.push({ kind: "stairs", stair: a.stair!, from: a.floor, to: b.floor, start: pointOf(nav, a.cell), end: pointOf(nav, b.cell) });
      }
    }
  }
  // Dernier pas : jusqu'au centre de la salle
  const end = steps[steps.length - 1];
  if (end?.kind === "walk") end.points.push({ x: to.x, z: to.z });
  return steps;
}

export const stairName = (id: StairId) => STAIRS.find((s) => s.id === id)!.name;

export const lengthOf = (points: XZ[]) =>
  points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.z - points[i].z), 0);

/** Position à une distance donnée le long d'une ligne, et direction de la marche */
export function along(points: XZ[], distance: number): { at: XZ; heading: number } {
  let left = distance;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const step = Math.hypot(b.x - a.x, b.z - a.z);
    const heading = Math.atan2(b.x - a.x, b.z - a.z);
    if (left <= step || i === points.length - 1) {
      const k = step === 0 ? 0 : Math.min(left / step, 1);
      return { at: { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }, heading };
    }
    left -= step;
  }
  return { at: points[0], heading: 0 };
}
