/*
 * Moteur du jeu « La chasse aux bugs » dans la salle 317.
 *
 * On se promène librement dans toute la salle (on grimpe tout seul sur les tables des élèves)
 * et on attrape un maximum de bugs en 60 secondes, simplement en leur courant dessus.
 * Les bugs s'enfuient quand on approche. Un bug doré passe de temps en temps : il vaut plus.
 *
 * Tout est en mètres, dans le repère de la salle : x de gauche (tableau) à droite (fond),
 * z vers les fenêtres. Le moteur ne dessine rien : la scène three.js lit son état.
 */

export const GAME_SECONDS = 60;
const PLAYER_SPEED = 3.6;
const PLAYER_RADIUS = 0.22;
const BUG_RADIUS = 0.2;
const CATCH_DISTANCE = 0.55;
const COMBO_WINDOW = 2;
const BUG_POINTS = 100;
const GOLD_POINTS = 500;
/** Moments (en secondes de jeu) où un bug doré apparaît */
const GOLD_AT = [10, 24, 38, 50];

/** Rectangle au sol (meuble), avec la hauteur de son dessus */
export type Box = { x0: number; x1: number; z0: number; z1: number; top: number };
export type Level = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Meubles qu'on contourne (tables des PC, bureau du prof) */
  solids: Box[];
  /** Tables sur lesquelles on grimpe */
  tables: Box[];
};

export type Input = { x: number; z: number };

export type Player = { x: number; z: number; y: number; vx: number; vz: number; angle: number; walkPhase: number; moving: boolean };

export type Bug = {
  id: number;
  x: number;
  z: number;
  y: number;
  angle: number;
  gold: boolean;
  state: "spawning" | "run" | "caught";
  timer: number;
  fleeing: boolean;
  /** Temps restant avant de disparaître (bug doré) */
  life: number;
  phase: number;
  wx: number;
  wz: number;
  pause: number;
};

export type GameEvent =
  | { type: "go" }
  | { type: "catch"; x: number; y: number; z: number; points: number; combo: number; gold: boolean }
  | { type: "gold" }
  | { type: "tick"; left: number }
  | { type: "over" };

export type Status = "demo" | "ready" | "play" | "over";

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Chasse317 {
  status: Status;
  player: Player = { x: 0, z: 1.2, y: 0, vx: 0, vz: 0, angle: 0, walkPhase: 0, moving: false };
  bugs: Bug[] = [];
  events: GameEvent[] = [];
  score = 0;
  caught = 0;
  combo = 0;
  bestCombo = 0;
  timeLeft = GAME_SECONDS;
  time = 0;
  readonly level: Level;
  private comboTimer = 0;
  private readyTimer = 1.8;
  private goldIndex = 0;
  private nextId = 1;
  private random: () => number;

  constructor(level: Level, demo = false, seed = Date.now()) {
    this.level = level;
    this.status = demo ? "demo" : "ready";
    this.random = rng(seed);
    // Départ au milieu de la salle si la place est libre
    if (this.inside(this.player.x, this.player.z, level.solids, 0.3)) {
      const start = this.freeSpot(0);
      this.player.x = start.x;
      this.player.z = start.z;
    }
    this.player.y = this.height(this.player.x, this.player.z);
    for (let i = 0; i < 6; i++) this.spawn(false, 2.5);
  }

  get elapsed() {
    return GAME_SECONDS - this.timeLeft;
  }

  /* ----- Géométrie ----- */
  private inside(x: number, z: number, boxes: Box[], margin = 0) {
    return boxes.some((b) => x > b.x0 - margin && x < b.x1 + margin && z > b.z0 - margin && z < b.z1 + margin);
  }

  /** Hauteur du sol à cet endroit (dessus d'une table ou 0) */
  height(x: number, z: number) {
    for (const b of this.level.tables) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return b.top;
    return 0;
  }

  /** Repousse un cercle hors des meubles pleins et le garde dans la salle */
  private resolve(x: number, z: number, r: number) {
    for (const b of this.level.solids) {
      const cx = clamp(x, b.x0, b.x1);
      const cz = clamp(z, b.z0, b.z1);
      const dx = x - cx;
      const dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        x = cx + (dx / d) * r;
        z = cz + (dz / d) * r;
      } else {
        // Centre à l'intérieur : on sort par le côté le plus proche
        const left = x - b.x0;
        const right = b.x1 - x;
        const back = z - b.z0;
        const front = b.z1 - z;
        const m = Math.min(left, right, back, front);
        if (m === left) x = b.x0 - r;
        else if (m === right) x = b.x1 + r;
        else if (m === back) z = b.z0 - r;
        else z = b.z1 + r;
      }
    }
    const l = this.level;
    return { x: clamp(x, l.minX, l.maxX), z: clamp(z, l.minZ, l.maxZ) };
  }

  private freeSpot(awayFromPlayer: number) {
    const l = this.level;
    let x = 0;
    let z = 0;
    for (let i = 0; i < 40; i++) {
      x = l.minX + this.random() * (l.maxX - l.minX);
      z = l.minZ + this.random() * (l.maxZ - l.minZ);
      if (this.inside(x, z, l.solids, 0.3)) continue;
      if (Math.hypot(x - this.player.x, z - this.player.z) < awayFromPlayer) continue;
      break;
    }
    return { x, z };
  }

  /* ----- Boucle ----- */
  step(dt: number, input: Input) {
    this.time += dt;
    if (this.status === "ready") {
      this.readyTimer -= dt;
      if (this.readyTimer <= 0) {
        this.status = "play";
        this.events.push({ type: "go" });
      }
    }
    if (this.status === "play") {
      const before = Math.ceil(this.timeLeft);
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      const after = Math.ceil(this.timeLeft);
      if (after !== before && after <= 5 && after > 0) this.events.push({ type: "tick", left: after });
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
      this.updatePlayer(dt, input);
      this.updateSpawns();
    }
    this.updateBugs(dt);
    if (this.status === "play" && this.timeLeft <= 0) {
      this.status = "over";
      this.player.moving = false;
      this.events.push({ type: "over" });
    }
  }

  private updatePlayer(dt: number, input: Input) {
    const p = this.player;
    let ix = input.x;
    let iz = input.z;
    const len = Math.hypot(ix, iz);
    if (len > 1) {
      ix /= len;
      iz /= len;
    }
    const k = Math.min(1, dt * 14);
    p.vx += (ix * PLAYER_SPEED - p.vx) * k;
    p.vz += (iz * PLAYER_SPEED - p.vz) * k;
    const pos = this.resolve(p.x + p.vx * dt, p.z + p.vz * dt, PLAYER_RADIUS);
    p.x = pos.x;
    p.z = pos.z;
    const speed = Math.hypot(p.vx, p.vz);
    p.moving = speed > 0.3;
    if (p.moving) {
      p.angle = Math.atan2(p.vx, p.vz);
      p.walkPhase += dt * speed * 4.2;
    }
    const ground = this.height(p.x, p.z);
    p.y += (ground - p.y) * Math.min(1, dt * (ground > p.y ? 16 : 11));
  }

  private updateSpawns() {
    const normal = this.bugs.filter((b) => !b.gold && b.state !== "caught").length;
    const wanted = Math.min(9, 6 + Math.floor(this.elapsed / 15));
    if (normal < wanted) this.spawn(false, 3);
    if (this.goldIndex < GOLD_AT.length && this.elapsed >= GOLD_AT[this.goldIndex]) {
      this.goldIndex += 1;
      this.spawn(true, 3.5);
      this.events.push({ type: "gold" });
    }
  }

  private spawn(gold: boolean, away: number) {
    const spot = this.freeSpot(this.status === "demo" ? 0 : away);
    const target = this.freeSpot(0);
    this.bugs.push({
      id: this.nextId++,
      x: spot.x,
      z: spot.z,
      y: this.height(spot.x, spot.z),
      angle: this.random() * Math.PI * 2,
      gold,
      state: "spawning",
      timer: 0.45,
      fleeing: false,
      life: gold ? 9 : Infinity,
      phase: this.random() * 10,
      wx: target.x,
      wz: target.z,
      pause: 0,
    });
  }

  private updateBugs(dt: number) {
    const p = this.player;
    const l = this.level;
    const playing = this.status === "play";
    for (const b of this.bugs) {
      b.phase += dt;
      if (b.state === "spawning") {
        b.timer -= dt;
        if (b.timer <= 0) b.state = "run";
        continue;
      }
      if (b.state === "caught") {
        b.timer -= dt;
        b.y += dt * 2.2;
        continue;
      }
      if (b.gold && playing) {
        b.life -= dt;
        if (b.life <= 0) {
          b.state = "caught";
          b.timer = 0.3;
          continue;
        }
      }

      const dx = b.x - p.x;
      const dz = b.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (playing && dist < CATCH_DISTANCE) {
        this.catchBug(b);
        continue;
      }
      b.fleeing = playing && dist < (b.fleeing ? 3 : 2.1);

      let dirX = 0;
      let dirZ = 0;
      let speed = 0;
      if (b.fleeing) {
        dirX = dx / (dist || 1);
        dirZ = dz / (dist || 1);
        // Près d'un mur, le bug glisse le long au lieu de se coincer
        const wall = 0.9;
        const push = 1.6;
        if (b.x - l.minX < wall) dirX += ((wall - (b.x - l.minX)) / wall) * push;
        if (l.maxX - b.x < wall) dirX -= ((wall - (l.maxX - b.x)) / wall) * push;
        if (b.z - l.minZ < wall) dirZ += ((wall - (b.z - l.minZ)) / wall) * push;
        if (l.maxZ - b.z < wall) dirZ -= ((wall - (l.maxZ - b.z)) / wall) * push;
        // Petit zigzag
        const wobble = Math.sin(b.phase * 5 + b.id) * 0.45;
        const px = -dirZ;
        const pz = dirX;
        dirX += px * wobble;
        dirZ += pz * wobble;
        speed = b.gold ? 3.15 : Math.min(2.9, 2.35 + this.elapsed * 0.009);
        b.pause = 0;
        b.wx = b.x;
        b.wz = b.z;
      } else if (b.pause > 0) {
        b.pause -= dt;
      } else {
        dirX = b.wx - b.x;
        dirZ = b.wz - b.z;
        if (Math.hypot(dirX, dirZ) < 0.3) {
          const target = this.freeSpot(0);
          b.wx = target.x;
          b.wz = target.z;
          b.pause = b.gold ? 0 : 0.3 + this.random() * 1.2;
        }
        speed = b.gold ? 2.2 : 1.1;
      }
      const len = Math.hypot(dirX, dirZ);
      if (len > 0.001 && speed > 0) {
        dirX /= len;
        dirZ /= len;
        const pos = this.resolve(b.x + dirX * speed * dt, b.z + dirZ * speed * dt, BUG_RADIUS);
        b.x = pos.x;
        b.z = pos.z;
        const want = Math.atan2(dirZ, dirX);
        let diff = want - b.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        b.angle += diff * Math.min(1, dt * 12);
      }
      const ground = this.height(b.x, b.z);
      b.y += (ground - b.y) * Math.min(1, dt * 14);
    }
    this.bugs = this.bugs.filter((b) => !(b.state === "caught" && b.timer <= 0));
  }

  private catchBug(b: Bug) {
    this.combo = this.comboTimer > 0 ? Math.min(this.combo + 1, 5) : 1;
    this.comboTimer = COMBO_WINDOW;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const points = (b.gold ? GOLD_POINTS : BUG_POINTS) * this.combo;
    this.score += points;
    this.caught += 1;
    b.state = "caught";
    b.timer = 0.35;
    this.events.push({ type: "catch", x: b.x, y: b.y, z: b.z, points, combo: this.combo, gold: b.gold });
  }

  takeEvents() {
    const list = this.events;
    this.events = [];
    return list;
  }
}
