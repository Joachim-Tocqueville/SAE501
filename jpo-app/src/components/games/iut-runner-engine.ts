/*
 * Moteur du jeu de plateforme « Les couloirs de l'IUT ».
 * Tout est dessiné sur un canvas, sans image : décor, personnage, ennemis.
 * La logique tourne à 60 images par seconde avec un pas de temps fixe.
 */

export const VIEW_W = 960;
export const VIEW_H = 540;

const GRAVITY = 0.62;
const MOVE_ACCEL = 0.9;
const MAX_SPEED = 5.2;
const FRICTION = 0.78;
const JUMP_SPEED = 12.6;
const COYOTE_FRAMES = 7;
const JUMP_BUFFER_FRAMES = 8;
const GROUND_Y = 470;
const START_LIVES = 3;

type Box = { x: number; y: number; w: number; h: number };
type Solid = Box & { kind: "ground" | "desk" | "locker" | "box" | "stairs"; oneWay?: boolean };
type Subject = "dev" | "graph" | "video" | "com";
type Item = { x: number; y: number; subject: Subject; taken: boolean; bob: number };
type Bug = { x: number; y: number; w: number; h: number; vx: number; min: number; max: number; alive: boolean; squash: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; text?: string };

export type Input = { left: boolean; right: boolean; jump: boolean };

export type GameStatus = "playing" | "won" | "lost";

export type GameSummary = {
  status: GameStatus;
  score: number;
  items: number;
  totalItems: number;
  bugs: number;
  seconds: number;
};

export const SUBJECTS: Record<Subject, { label: string; glyph: string; color: string }> = {
  dev: { label: "Développement", glyph: "</>", color: "#00a19a" },
  graph: { label: "Graphisme", glyph: "Aa", color: "#4a44b0" },
  video: { label: "Audiovisuel", glyph: "▶", color: "#e0a400" },
  com: { label: "Communication", glyph: "@", color: "#d6457a" },
};

/* ----- Le niveau : trois étages mis bout à bout ----- */
/*
 * Décor inspiré de l'intérieur de l'IUT : béton brut, plafond blanc à fentes lumineuses,
 * sol gris foncé, grandes baies vitrées sur les arbres, touches de couleur (rouge, vert),
 * escaliers en béton à rampe métallique, suspensions rondes, stands JPO à nappe bleue.
 * Étages des salles (d'après la salle 317) : béton gris, gaine de ventilation galvanisée,
 * réglettes LED suspendues, portes à cadre vert-jaune, rideaux vert d'eau, tableaux blancs,
 * panneau acoustique perforé, chaises jaunes à assise en bois et écrans noirs.
 */
type Floor = {
  name: string;
  from: number;
  to: number;
  /** Couleur d'accent de l'étage (panneau, cadres de portes, bandeau) */
  stripe: string;
  doors: Array<{ x: number; label: string }>;
  /** Grandes baies vitrées [début, fin] */
  glass: Array<[number, number]>;
  /** Panneaux de couleur sur le béton */
  panels: Array<{ x: number; w: number; color: string }>;
  /** Poteaux blancs (hall) */
  pillars: number[];
  /** Suspensions rondes */
  lamps: number[];
  /** Étage de salles de cours : gaine, réglettes LED, rideaux, portes vert-jaune */
  classrooms?: boolean;
  /** Tableaux blancs (avec horloge au-dessus) */
  boards?: Array<{ x: number; w: number }>;
  /** Panneaux acoustiques blancs perforés [début, fin] */
  acoustic?: Array<[number, number]>;
};

const FLOORS: Floor[] = [
  {
    name: "Rez-de-chaussée",
    from: 0,
    to: 1700,
    stripe: "#2f2a85",
    doors: [
      { x: 260, label: "Accueil" },
      { x: 760, label: "Amphi" },
      { x: 990, label: "Réfectoire" },
    ],
    glass: [[1090, 1500]],
    panels: [
      { x: 560, w: 130, color: "#2d3a8c" },
      { x: 1515, w: 110, color: "#d8312a" },
    ],
    pillars: [150, 470],
    lamps: [1600],
  },
  {
    name: "1er étage",
    from: 1700,
    to: 3400,
    stripe: "#00a19a",
    doors: [
      { x: 1950, label: "101" },
      { x: 2450, label: "133" },
      { x: 2950, label: "141" },
    ],
    glass: [
      [2120, 2400],
      [2620, 2900],
    ],
    panels: [{ x: 3060, w: 90, color: "#8cc63f" }],
    pillars: [],
    lamps: [],
    classrooms: true,
    boards: [{ x: 1760, w: 170 }],
    acoustic: [[3160, 3292]],
  },
  {
    name: "2e étage",
    from: 3400,
    to: 5200,
    stripe: "#4a44b0",
    doors: [
      { x: 3650, label: "Bibliothèque" },
      { x: 4200, label: "215" },
    ],
    glass: [
      [3780, 4150],
      [4400, 4880],
    ],
    panels: [{ x: 4310, w: 70, color: "#d8312a" }],
    pillars: [],
    lamps: [],
    classrooms: true,
    boards: [{ x: 3440, w: 180 }],
  },
];

export const WORLD_W = 5200;
const GOAL: Box = { x: 4960, y: GROUND_Y - 120, w: 90, h: 120 };
const CHECKPOINTS = [80, 1760, 3460];

function buildSolids(): Solid[] {
  const ground = (x: number, w: number): Solid => ({ x, y: GROUND_Y, w, h: VIEW_H - GROUND_Y, kind: "ground" });
  const desk = (x: number, y: number, w = 120): Solid => ({ x, y, w, h: 14, kind: "desk", oneWay: true });
  const locker = (x: number, h: number): Solid => ({ x, y: GROUND_Y - h, w: 56, h, kind: "locker" });
  const crate = (x: number, y = GROUND_Y - 44): Solid => ({ x, y, w: 44, h: 44, kind: "box" });
  const stairs = (x: number): Solid[] =>
    [0, 1, 2, 3].map((i) => ({ x: x + i * 34, y: GROUND_Y - 24 * (i + 1), w: 136 - i * 34, h: 24 * (i + 1), kind: "stairs" as const }));

  return [
    // Rez-de-chaussée
    ground(0, 620),
    ground(700, 560),
    ground(1330, 470),
    desk(330, 380),
    crate(520),
    locker(880, 70),
    desk(980, 330, 110),
    desk(1140, 260, 100),
    crate(1420),
    crate(1420, GROUND_Y - 88),
    ...stairs(1540),
    // 1er étage
    ground(1800, 420),
    ground(2300, 300),
    ground(2680, 220),
    ground(2980, 520),
    desk(1900, 380),
    locker(2080, 90),
    desk(2200, 300, 90),
    desk(2400, 380, 100),
    desk(2590, 320, 80),
    crate(2740),
    desk(2880, 360, 90),
    locker(3120, 60),
    locker(3176, 110),
    ...stairs(3300),
    // 2e étage
    ground(3560, 380),
    ground(4020, 260),
    ground(4360, 840),
    desk(3620, 380, 110),
    locker(3760, 80),
    desk(3880, 330, 100),
    desk(3990, 260, 90),
    desk(4120, 350, 110),
    crate(4230),
    crate(4480),
    desk(4560, 380, 100),
    locker(4700, 90),
    desk(4800, 320, 110),
  ];
}

function buildItems(): Item[] {
  const spots: Array<[number, number, Subject]> = [
    [390, 340, "dev"],
    [540, 380, "graph"],
    [1030, 290, "video"],
    [1190, 220, "com"],
    [1440, 340, "dev"],
    [1950, 340, "graph"],
    [2240, 260, "video"],
    [2630, 280, "com"],
    [2930, 320, "dev"],
    [3200, 320, "graph"],
    [3930, 290, "video"],
    [4030, 220, "com"],
    [4600, 340, "dev"],
    [4850, 280, "graph"],
  ];
  return spots.map(([x, y, subject], i) => ({ x, y, subject, taken: false, bob: i * 0.7 }));
}

function buildBugs(): Bug[] {
  const bug = (x: number, min: number, max: number, speed = 1.3): Bug => ({
    x,
    y: GROUND_Y - 26,
    w: 34,
    h: 26,
    vx: speed,
    min,
    max,
    alive: true,
    squash: 0,
  });
  return [
    bug(760, 720, 860),
    bug(1200, 1150, 1255, 1.5),
    bug(1850, 1810, 2060),
    bug(2350, 2310, 2580, 1.6),
    bug(3050, 3000, 3110, 1.4),
    bug(3620, 3570, 3750),
    bug(4100, 4030, 4270, 1.7),
    bug(4580, 4530, 4690, 1.8),
    bug(4840, 4760, 4940, 1.6),
  ];
}

const overlap = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export class IutRunner {
  /** Largeur visible (s'adapte à la forme de l'écran ; la hauteur reste VIEW_H) */
  viewW = VIEW_W;
  private solids = buildSolids();
  private items = buildItems();
  private bugs = buildBugs();
  private particles: Particle[] = [];
  private player = { x: CHECKPOINTS[0], y: GROUND_Y - 44, w: 26, h: 44, vx: 0, vy: 0, onGround: false, facing: 1, walk: 0 };
  private coyote = 0;
  private jumpBuffer = 0;
  private jumpHeld = false;
  private invincible = 0;
  private camera = 0;
  private frame = 0;
  private bannerFloor = -1;
  private banner = 0;
  lives = START_LIVES;
  score = 0;
  stomped = 0;
  status: GameStatus = "playing";

  get collected() {
    return this.items.filter((item) => item.taken).length;
  }

  get totalItems() {
    return this.items.length;
  }

  get seconds() {
    return Math.floor(this.frame / 60);
  }

  summary(): GameSummary {
    return {
      status: this.status,
      score: this.score,
      items: this.collected,
      totalItems: this.totalItems,
      bugs: this.stomped,
      seconds: this.seconds,
    };
  }

  /* ---------- Logique ---------- */
  step(input: Input) {
    if (this.status !== "playing") {
      this.updateParticles();
      return;
    }
    this.frame += 1;
    const p = this.player;

    // Déplacement horizontal
    if (input.left) p.vx -= MOVE_ACCEL;
    if (input.right) p.vx += MOVE_ACCEL;
    if (!input.left && !input.right) p.vx *= FRICTION;
    p.vx = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, p.vx));
    if (Math.abs(p.vx) < 0.05) p.vx = 0;
    if (input.left !== input.right) p.facing = input.left ? -1 : 1;

    // Saut : tampon de saut + « coyote time » pour un contrôle plus tolérant
    if (input.jump && !this.jumpHeld) this.jumpBuffer = JUMP_BUFFER_FRAMES;
    this.jumpHeld = input.jump;
    this.coyote = p.onGround ? COYOTE_FRAMES : Math.max(0, this.coyote - 1);
    if (this.jumpBuffer > 0) {
      this.jumpBuffer -= 1;
      if (this.coyote > 0) {
        p.vy = -JUMP_SPEED;
        this.coyote = 0;
        this.jumpBuffer = 0;
        p.onGround = false;
      }
    }
    // Saut plus court si on relâche tôt
    if (!input.jump && p.vy < -4) p.vy += 0.9;

    p.vy = Math.min(p.vy + GRAVITY, 15);

    // Axe X puis axe Y, avec résolution des collisions
    p.x += p.vx;
    p.x = Math.max(0, Math.min(WORLD_W - p.w, p.x));
    const wasOnGround = p.onGround;
    for (const s of this.solids) {
      if (s.oneWay || !overlap(p, s)) continue;
      // Petite marche (escalier) : on monte dessus sans sauter
      if (wasOnGround && p.y + p.h - s.y <= 26) {
        p.y = s.y - p.h;
        continue;
      }
      if (p.vx > 0) p.x = s.x - p.w;
      else if (p.vx < 0) p.x = s.x + s.w;
      p.vx = 0;
    }

    const previousBottom = p.y + p.h;
    p.y += p.vy;
    p.onGround = false;
    for (const s of this.solids) {
      if (!overlap(p, s)) continue;
      if (s.oneWay) {
        if (p.vy >= 0 && previousBottom <= s.y + 1) {
          p.y = s.y - p.h;
          p.vy = 0;
          p.onGround = true;
        }
        continue;
      }
      if (p.vy > 0) {
        p.y = s.y - p.h;
        p.onGround = true;
      } else if (p.vy < 0) {
        p.y = s.y + s.h;
      }
      p.vy = 0;
    }

    p.walk = p.onGround && Math.abs(p.vx) > 0.4 ? p.walk + Math.abs(p.vx) * 0.08 : 0;
    if (this.invincible > 0) this.invincible -= 1;

    // Chute dans un trou
    if (p.y > VIEW_H + 60) this.hurt(true);

    // Objets à ramasser
    for (const item of this.items) {
      if (item.taken) continue;
      if (overlap(p, { x: item.x - 14, y: item.y - 14, w: 28, h: 28 })) {
        item.taken = true;
        this.score += 100;
        this.burst(item.x, item.y, SUBJECTS[item.subject].color, "+100");
      }
    }

    // Bugs
    for (const bug of this.bugs) {
      if (!bug.alive) {
        bug.squash = Math.max(0, bug.squash - 1);
        continue;
      }
      bug.x += bug.vx;
      if (bug.x < bug.min || bug.x + bug.w > bug.max) bug.vx *= -1;
      if (!overlap(p, bug)) continue;
      const stomp = p.vy > 0 && previousBottom <= bug.y + 10;
      if (stomp) {
        bug.alive = false;
        bug.squash = 30;
        p.vy = -JUMP_SPEED * 0.7;
        this.stomped += 1;
        this.score += 50;
        this.burst(bug.x + bug.w / 2, bug.y, "#c23a2b", "Bug corrigé !");
      } else if (this.invincible === 0) {
        this.hurt(false);
        p.vx = bug.x > p.x ? -7 : 7;
        p.vy = -6;
      }
    }

    // Arrivée en salle 212 (même en passant au-dessus de la porte)
    if (overlap(p, GOAL) || p.x + p.w >= GOAL.x + GOAL.w / 2) {
      this.status = "won";
      const timeBonus = Math.max(0, 180 - this.seconds) * 10;
      this.score += 1000 + timeBonus + this.lives * 300;
      for (let i = 0; i < 4; i += 1) this.burst(GOAL.x + 45, GOAL.y + 30, ["#00a19a", "#fbda26", "#4a44b0", "#d6457a"][i]);
    }

    // Caméra
    const target = p.x + p.w / 2 - this.viewW * 0.35;
    this.camera += (Math.max(0, Math.min(WORLD_W - this.viewW, target)) - this.camera) * 0.12;

    // Bandeau d'étage
    const floorIndex = FLOORS.findIndex((f) => p.x >= f.from && p.x < f.to);
    if (floorIndex !== this.bannerFloor) {
      this.bannerFloor = floorIndex;
      this.banner = 120;
    }
    if (this.banner > 0) this.banner -= 1;

    this.updateParticles();
  }

  private hurt(fell: boolean) {
    this.lives -= 1;
    this.invincible = 90;
    this.burst(this.player.x + 13, this.player.y + 20, "#c23a2b", "-1 vie");
    if (this.lives <= 0) {
      this.status = "lost";
      return;
    }
    if (fell) {
      const checkpoint = [...CHECKPOINTS].reverse().find((x) => x <= this.player.x) ?? CHECKPOINTS[0];
      this.player.x = checkpoint;
      this.player.y = GROUND_Y - 120;
      this.player.vx = 0;
      this.player.vy = 0;
    }
  }

  private burst(x: number, y: number, color: string, text?: string) {
    for (let i = 0; i < 10; i += 1) {
      this.particles.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5 - 1, life: 40, color });
    }
    if (text) this.particles.push({ x, y: y - 10, vx: 0, vy: -1, life: 50, color, text });
  }

  private updateParticles() {
    for (const part of this.particles) {
      part.x += part.vx;
      part.y += part.vy;
      if (!part.text) part.vy += 0.25;
      part.life -= 1;
    }
    this.particles = this.particles.filter((part) => part.life > 0);
  }

  /* ---------- Dessin ---------- */
  draw(ctx: CanvasRenderingContext2D) {
    const cam = Math.round(this.camera);
    ctx.save();
    ctx.clearRect(0, 0, this.viewW, VIEW_H);
    this.drawBackground(ctx, cam);
    ctx.translate(-cam, 0);
    this.drawGoal(ctx);
    for (const s of this.solids) {
      if (s.x + s.w < cam - 10 || s.x > cam + this.viewW + 10) continue;
      this.drawSolid(ctx, s);
    }
    for (const item of this.items) if (!item.taken) this.drawItem(ctx, item);
    for (const bug of this.bugs) this.drawBug(ctx, bug);
    this.drawPlayer(ctx);
    for (const part of this.particles) {
      ctx.globalAlpha = Math.min(1, part.life / 25);
      if (part.text) {
        ctx.fillStyle = part.color;
        ctx.font = "800 16px 'DM Sans', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(part.text, part.x, part.y);
      } else {
        ctx.fillStyle = part.color;
        ctx.fillRect(part.x - 3, part.y - 3, 6, 6);
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    this.drawHud(ctx);
  }

  private drawBackground(ctx: CanvasRenderingContext2D, cam: number) {
    const font = "'DM Sans', system-ui, sans-serif";
    for (const floor of FLOORS) {
      const x0 = floor.from - cam;
      const x1 = floor.to - cam;
      if (x1 < 0 || x0 > this.viewW) continue;
      const left = Math.max(x0, -10);
      const right = Math.min(x1, this.viewW + 10);

      // Mur en béton brut : panneaux de coffrage légèrement différents, joints et trous de banche
      // hall : béton beige ; étages des salles : béton plus gris
      const [cr, cg, cb] = floor.classrooms ? [178, 177, 172] : [200, 192, 178];
      ctx.fillStyle = floor.classrooms ? "#b4b3ae" : "#cdc5b7";
      ctx.fillRect(left, 0, right - left, GROUND_Y);
      const panelW = 240;
      const firstPanel = Math.floor((cam - floor.from) / panelW) * panelW + floor.from;
      for (let px = Math.max(floor.from, firstPanel); px < floor.to && px - cam < this.viewW; px += panelW) {
        const sx = px - cam;
        const tone = Math.abs(Math.sin(px * 0.37)) * 10;
        ctx.fillStyle = `rgb(${cr + tone}, ${cg + tone}, ${cb + tone})`;
        ctx.fillRect(sx, 70, panelW, 190);
        ctx.fillStyle = `rgb(${cr + 5 - tone / 2}, ${cg + 5 - tone / 2}, ${cb + 5 - tone / 2})`;
        ctx.fillRect(sx, 260, panelW, GROUND_Y - 260);
        ctx.fillStyle = floor.classrooms ? "#9c9b96" : "#b5ac9c";
        ctx.fillRect(sx, 70, 2, GROUND_Y - 70);
        ctx.fillRect(sx, 259, panelW, 2);
        ctx.fillStyle = floor.classrooms ? "#93928d" : "#a99f8e";
        for (let hx = 30; hx < panelW; hx += 60) {
          for (const hy of [110, 200, 300, 400]) {
            ctx.beginPath();
            ctx.arc(sx + hx, hy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Plafond blanc et fentes lumineuses
      ctx.fillStyle = "#f4f3ef";
      ctx.fillRect(left, 0, right - left, 70);
      ctx.fillStyle = "#e4e2dc";
      ctx.fillRect(left, 62, right - left, 8);
      if (floor.classrooms) {
        // dalles blanches perforées, réglettes LED suspendues à des câbles
        ctx.fillStyle = "#d5d4cf";
        for (let x = Math.floor((cam - 20) / 14) * 14; x < cam + this.viewW + 14; x += 14) {
          if (x < floor.from || x > floor.to) continue;
          for (let y = 8; y < 30; y += 10) ctx.fillRect(x - cam, y, 1.6, 1.6);
        }
        for (let x = floor.from + 60; x < floor.to; x += 260) {
          const sx = x - cam;
          if (sx < -260 || sx > this.viewW + 20) continue;
          ctx.strokeStyle = "#9a9aa0";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx + 20, 0);
          ctx.lineTo(sx + 20, 44);
          ctx.moveTo(sx + 200, 0);
          ctx.lineTo(sx + 200, 44);
          ctx.stroke();
          const glow = ctx.createLinearGradient(0, 48, 0, 110);
          glow.addColorStop(0, "#ffffffaa");
          glow.addColorStop(1, "#ffffff00");
          ctx.fillStyle = glow;
          ctx.fillRect(sx, 48, 220, 62);
          ctx.fillStyle = "#26262c";
          ctx.fillRect(sx, 42, 220, 6);
          ctx.fillStyle = "#fffef6";
          ctx.fillRect(sx + 2, 48, 216, 3);
        }
      } else {
        for (let x = floor.from + 40; x < floor.to; x += 200) {
          const sx = x - cam;
          if (sx < -160 || sx > this.viewW) continue;
          ctx.fillStyle = "#2b2b33";
          ctx.fillRect(sx, 26, 140, 6);
          ctx.fillStyle = "#ffffff99";
          ctx.fillRect(sx + 4, 32, 132, 3);
        }
      }

      // Grandes baies vitrées sur les arbres
      for (const [gFrom, gTo] of floor.glass) {
        const gx = gFrom - cam;
        const gw = gTo - gFrom;
        if (gx > this.viewW || gx + gw < 0) continue;
        const sky = ctx.createLinearGradient(0, 70, 0, GROUND_Y);
        sky.addColorStop(0, "#e9f0f2");
        sky.addColorStop(1, "#cfdcd8");
        ctx.fillStyle = sky;
        ctx.fillRect(gx, 70, gw, GROUND_Y - 70);
        // immeubles au loin
        ctx.fillStyle = "#d9dde0";
        for (let b = 0; b < gw; b += 150) ctx.fillRect(gx + b + 20, 190 + ((b / 150) % 2) * 30, 90, GROUND_Y - 190);
        // arbres d'automne (parallaxe légère)
        const shift = cam * 0.15;
        for (let t = gFrom; t < gTo; t += 95) {
          const tx = t - cam + ((t * 7) % 40) - (shift % 95) + 30;
          if (tx < gx - 40 || tx > gx + gw + 40) continue;
          ctx.fillStyle = "#6b5a45";
          ctx.fillRect(tx - 3, 300, 6, GROUND_Y - 300);
          const leaves = ["#c9b24a", "#9fae4c", "#d7a73f"][Math.round(t / 95) % 3];
          ctx.fillStyle = leaves;
          ctx.beginPath();
          ctx.arc(tx, 270, 42, 0, Math.PI * 2);
          ctx.arc(tx - 28, 300, 30, 0, Math.PI * 2);
          ctx.arc(tx + 28, 298, 30, 0, Math.PI * 2);
          ctx.fill();
        }
        // haies
        ctx.fillStyle = "#6f8c4a";
        ctx.fillRect(gx, GROUND_Y - 46, gw, 46);
        ctx.save();
        ctx.beginPath();
        ctx.rect(gx, 70, gw, GROUND_Y - 70);
        ctx.clip();
        // reflets
        ctx.fillStyle = "#ffffff38";
        for (let r = -200; r < gw; r += 260) {
          ctx.beginPath();
          ctx.moveTo(gx + r, GROUND_Y);
          ctx.lineTo(gx + r + 60, GROUND_Y);
          ctx.lineTo(gx + r + 260, 70);
          ctx.lineTo(gx + r + 200, 70);
          ctx.fill();
        }
        ctx.restore();
        // montants
        ctx.fillStyle = "#5f6167";
        for (let m = 0; m <= gw; m += 70) ctx.fillRect(gx + Math.min(m, gw - 4), 70, 4, GROUND_Y - 70);
        ctx.fillRect(gx, 70, gw, 5);
        ctx.fillRect(gx, 200, gw, 3);
        // rideaux vert d'eau tirés de chaque côté, comme dans les salles
        if (floor.classrooms) {
          for (const cx of [gx - 22, gx + gw - 30]) {
            const fabric = ctx.createLinearGradient(cx, 0, cx + 52, 0);
            fabric.addColorStop(0, "#8fb3a6");
            fabric.addColorStop(0.5, "#b3d0c4");
            fabric.addColorStop(1, "#8fb3a6");
            ctx.fillStyle = fabric;
            ctx.fillRect(cx, 74, 52, GROUND_Y - 84);
            ctx.fillStyle = "#7fa395";
            for (let f = 8; f < 52; f += 11) ctx.fillRect(cx + f, 74, 2, GROUND_Y - 84);
            ctx.fillStyle = "#6f7378";
            ctx.fillRect(cx - 4, 72, 60, 3);
          }
        }
      }

      // Panneaux acoustiques blancs perforés
      for (const [aFrom, aTo] of floor.acoustic ?? []) {
        const ax = aFrom - cam;
        const aw = aTo - aFrom;
        if (ax > this.viewW || ax + aw < 0) continue;
        ctx.fillStyle = "#f1f1ee";
        ctx.fillRect(ax, 120, aw, 300);
        ctx.fillStyle = "#3a3a40";
        for (let hx = 5; hx < aw - 2; hx += 7) {
          for (let hy = 125; hy < 416; hy += 7) ctx.fillRect(ax + hx, hy, 1.6, 1.6);
        }
        ctx.strokeStyle = "#d4d3cf";
        ctx.lineWidth = 2;
        ctx.strokeRect(ax + 1, 121, aw - 2, 298);
      }

      // Tableaux blancs et horloge
      for (const board of floor.boards ?? []) {
        const bx = board.x - cam;
        if (bx > this.viewW + 40 || bx + board.w < -40) continue;
        // horloge
        const clockX = bx + board.w / 2;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(clockX, 168, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#2f3a6b";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.strokeStyle = "#1b1c20";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(clockX, 168);
        ctx.lineTo(clockX, 157);
        ctx.moveTo(clockX, 168);
        ctx.lineTo(clockX + 7, 172);
        ctx.stroke();
        // trois panneaux de tableau blanc, cadre alu
        const third = board.w / 3;
        for (let i = 0; i < 3; i += 1) {
          const px = bx + i * third;
          ctx.fillStyle = "#a9adb3";
          ctx.fillRect(px, 196, third - 3, 92);
          ctx.fillStyle = "#f6f7f5";
          ctx.fillRect(px + 3, 199, third - 9, 86);
        }
        ctx.fillStyle = "#e3e5e2";
        ctx.fillRect(bx + 10, 214, 30, 2);
        ctx.fillRect(bx + third + 12, 228, 40, 2);
        ctx.fillStyle = "#8d9197";
        ctx.fillRect(bx - 4, 288, board.w + 4, 4);
      }

      // Panneaux de couleur
      for (const panel of floor.panels) {
        const sx = panel.x - cam;
        if (sx > this.viewW || sx + panel.w < 0) continue;
        ctx.fillStyle = panel.color;
        ctx.fillRect(sx, 250, panel.w, GROUND_Y - 250);
      }

      // Poteaux blancs du hall
      for (const pillar of floor.pillars) {
        const sx = pillar - cam;
        if (sx < -60 || sx > this.viewW + 60) continue;
        const shade = ctx.createLinearGradient(sx - 22, 0, sx + 22, 0);
        shade.addColorStop(0, "#d9d8d4");
        shade.addColorStop(0.4, "#ffffff");
        shade.addColorStop(1, "#c9c8c3");
        ctx.fillStyle = shade;
        ctx.fillRect(sx - 22, 70, 44, GROUND_Y - 70);
      }

      // Portes : cadre de couleur et vantaux vitrés
      for (const door of floor.doors) {
        const dx = door.x - cam;
        if (dx < -200 || dx > this.viewW + 100) continue;
        if (floor.classrooms && /^\d+$/.test(door.label)) {
          // porte de salle : cadre vert-jaune, porte pleine entrouverte sur le couloir vert
          ctx.fillStyle = "#c3c955";
          ctx.fillRect(dx - 6, GROUND_Y - 156, 88, 156);
          ctx.fillStyle = "#58b14a";
          ctx.fillRect(dx, GROUND_Y - 150, 76, 150);
          ctx.fillStyle = "#4a9a3e";
          ctx.fillRect(dx, GROUND_Y - 150, 76, 10);
          ctx.fillStyle = "#d9dc7c";
          ctx.fillRect(dx, GROUND_Y - 150, 46, 150);
          ctx.fillStyle = "#c6c96a";
          ctx.fillRect(dx + 42, GROUND_Y - 150, 4, 150);
          ctx.fillStyle = "#8a8d92";
          ctx.fillRect(dx + 32, GROUND_Y - 76, 12, 4);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(dx + 10, GROUND_Y - 124, 18, 24);
          ctx.fillStyle = "#c7c9cc";
          for (let l = 0; l < 4; l += 1) ctx.fillRect(dx + 13, GROUND_Y - 120 + l * 5, 12, 1.5);
          ctx.font = `700 13px ${font}`;
          const w = ctx.measureText(door.label).width + 16;
          ctx.fillStyle = "#1e1a5c";
          ctx.fillRect(dx + 38 - w / 2, GROUND_Y - 184, w, 22);
          ctx.fillStyle = "#fff";
          ctx.textAlign = "center";
          ctx.fillText(door.label, dx + 38, GROUND_Y - 168);
          continue;
        }
        ctx.fillStyle = floor.stripe;
        ctx.fillRect(dx - 6, GROUND_Y - 156, 88, 156);
        ctx.fillStyle = "#cfd6d8";
        ctx.fillRect(dx, GROUND_Y - 150, 76, 150);
        ctx.fillStyle = "#e9eef0";
        ctx.fillRect(dx + 6, GROUND_Y - 144, 30, 138);
        ctx.fillRect(dx + 40, GROUND_Y - 144, 30, 138);
        ctx.fillStyle = "#ffffff80";
        ctx.fillRect(dx + 10, GROUND_Y - 140, 6, 120);
        ctx.fillStyle = "#5f6167";
        ctx.fillRect(dx + 37, GROUND_Y - 150, 2, 150);
        ctx.fillRect(dx + 30, GROUND_Y - 80, 4, 18);
        ctx.fillRect(dx + 42, GROUND_Y - 80, 4, 18);
        ctx.font = `700 13px ${font}`;
        const width = ctx.measureText(door.label).width + 16;
        ctx.fillStyle = "#1e1a5c";
        ctx.fillRect(dx + 38 - width / 2, GROUND_Y - 184, width, 22);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.fillText(door.label, dx + 38, GROUND_Y - 168);
      }

      // Suspensions rondes
      for (const lamp of floor.lamps) {
        const sx = lamp - cam;
        if (sx < -80 || sx > this.viewW + 80) continue;
        ctx.strokeStyle = "#8a8f9c";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, 70);
        ctx.lineTo(sx, 150);
        ctx.stroke();
        const glow = ctx.createRadialGradient(sx, 165, 10, sx, 165, 110);
        glow.addColorStop(0, "#fff8e0aa");
        glow.addColorStop(1, "#fff8e000");
        ctx.fillStyle = glow;
        ctx.fillRect(sx - 110, 60, 220, 220);
        ctx.fillStyle = "#fffdf5";
        ctx.beginPath();
        ctx.ellipse(sx, 162, 56, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e9e3cf";
        ctx.beginPath();
        ctx.ellipse(sx, 166, 56, 10, 0, 0, Math.PI);
        ctx.fill();
      }

      // Gaine de ventilation galvanisée le long du plafond
      if (floor.classrooms) {
        const dl = Math.max(floor.from - cam, -10);
        const dr = Math.min(floor.to - cam, this.viewW + 10);
        const duct = ctx.createLinearGradient(0, 74, 0, 100);
        duct.addColorStop(0, "#c9ccd0");
        duct.addColorStop(0.35, "#eef0f2");
        duct.addColorStop(1, "#8e9298");
        ctx.fillStyle = duct;
        ctx.fillRect(dl, 74, dr - dl, 26);
        ctx.fillStyle = "#a3a7ad";
        const start = Math.floor(cam / 9) * 9;
        for (let x = start; x < cam + this.viewW + 9; x += 9) {
          if (x < floor.from || x > floor.to) continue;
          ctx.fillRect(x - cam, 74, 1.5, 26);
        }
        ctx.fillStyle = "#26262c";
        ctx.fillRect(dl, 70, dr - dl, 4);
      }

      // Panneau d'étage
      const sx = floor.from + 40 - cam;
      ctx.fillStyle = floor.stripe;
      const signY = floor.classrooms ? 110 : 84;
      ctx.fillRect(sx, signY, 150, 30);
      ctx.fillStyle = "#fff";
      ctx.font = `800 14px ${font}`;
      ctx.textAlign = "left";
      ctx.fillText(floor.name.toUpperCase(), sx + 10, signY + 20);
    }
    // vide sous le plancher (trous)
    ctx.fillStyle = "#1e1a5c";
    ctx.fillRect(0, GROUND_Y, this.viewW, VIEW_H - GROUND_Y);
  }

  private drawSolid(ctx: CanvasRenderingContext2D, s: Solid) {
    switch (s.kind) {
      case "ground": {
        // sol gris foncé, légèrement brillant
        ctx.fillStyle = "#4b4c52";
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = "#5e6067";
        ctx.fillRect(s.x, s.y, s.w, 5);
        ctx.fillStyle = "#ffffff0d";
        for (let x = s.x + 20; x < s.x + s.w - 60; x += 160) ctx.fillRect(x, s.y + 12, 60, 3);
        ctx.fillStyle = "#43444a";
        for (let x = s.x; x < s.x + s.w; x += 80) ctx.fillRect(x, s.y + 5, 1, s.h);
        break;
      }
      case "desk": {
        // table du réfectoire : plateau blanc, pieds fins, chaises saumon si la table est basse
        const legH = GROUND_Y - s.y - s.h;
        // dans les étages de salles : pieds et chaises jaunes, assise en bois, écran noir
        const classroom = s.x >= FLOORS[1].from;
        ctx.fillStyle = classroom ? "#efc11a" : "#9a9ca3";
        ctx.fillRect(s.x + 8, s.y + s.h, 5, legH);
        ctx.fillRect(s.x + s.w - 13, s.y + s.h, 5, legH);
        if (classroom && legH < 110) {
          for (const cx of [s.x - 10, s.x + s.w - 14]) {
            ctx.fillStyle = "#efc11a";
            ctx.beginPath();
            ctx.roundRect(cx, GROUND_Y - 66, 24, 24, 5);
            ctx.fill();
            ctx.fillStyle = "#c99a5b";
            ctx.beginPath();
            ctx.roundRect(cx + 3, GROUND_Y - 63, 18, 16, 3);
            ctx.fill();
            ctx.fillStyle = "#efc11a";
            ctx.fillRect(cx + 2, GROUND_Y - 44, 3, 41);
            ctx.fillRect(cx + 19, GROUND_Y - 44, 3, 41);
            ctx.fillRect(cx - 3, GROUND_Y - 3, 30, 3);
            ctx.fillStyle = "#c99a5b";
            ctx.fillRect(cx, GROUND_Y - 30, 24, 5);
          }
        } else if (legH < 110) {
          for (const cx of [s.x - 10, s.x + s.w - 14]) {
            ctx.fillStyle = "#e7a08a";
            ctx.beginPath();
            ctx.roundRect(cx, GROUND_Y - 62, 24, 34, 6);
            ctx.fill();
            ctx.fillStyle = "#cf8a74";
            ctx.fillRect(cx + 3, GROUND_Y - 30, 18, 5);
            ctx.fillStyle = "#9a9ca3";
            ctx.fillRect(cx + 4, GROUND_Y - 25, 3, 25);
            ctx.fillRect(cx + 17, GROUND_Y - 25, 3, 25);
          }
        }
        ctx.fillStyle = "#f4f3f0";
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = "#d6d4ce";
        ctx.fillRect(s.x, s.y + s.h - 4, s.w, 4);
        // de temps en temps, un ordinateur posé dessus
        if (classroom && Math.round(s.x / 10) % 3 === 0) {
          // écran noir sur pied
          const mx = s.x + s.w / 2;
          ctx.fillStyle = "#1b1c20";
          ctx.fillRect(mx - 22, s.y - 32, 44, 26);
          ctx.fillStyle = "#2b2d34";
          ctx.fillRect(mx - 19, s.y - 29, 38, 19);
          ctx.fillStyle = "#3a3c42";
          ctx.fillRect(mx - 3, s.y - 6, 6, 5);
          ctx.fillRect(mx - 10, s.y - 2, 20, 2);
          ctx.fillStyle = "#1b1c20";
          ctx.fillRect(mx - 18, s.y - 2, 12, 2);
        } else if (!classroom && Math.round(s.x) % 3 === 0) {
          ctx.fillStyle = "#1e1a5c";
          ctx.fillRect(s.x + s.w / 2 - 18, s.y - 26, 36, 24);
          ctx.fillStyle = "#76d0c4";
          ctx.fillRect(s.x + s.w / 2 - 14, s.y - 22, 28, 16);
          ctx.fillStyle = "#1e1a5c";
          ctx.fillRect(s.x + s.w / 2 - 4, s.y - 2, 8, 2);
        }
        break;
      }
      case "locker": {
        // stand JPO : nappe bleue, plateau blanc, brochures et gobelets
        ctx.fillStyle = "#2d3a8c";
        ctx.fillRect(s.x - 4, s.y + 6, s.w + 8, s.h - 6);
        ctx.fillStyle = "#263277";
        for (let x = s.x + 6; x < s.x + s.w; x += 12) ctx.fillRect(x, s.y + 10, 2, s.h - 10);
        ctx.fillStyle = "#00a19a";
        ctx.fillRect(s.x - 4, s.y + 18, s.w + 8, 4);
        ctx.fillStyle = "#f4f3f0";
        ctx.fillRect(s.x - 6, s.y, s.w + 12, 7);
        ctx.fillStyle = "#c58a4a";
        ctx.fillRect(s.x + 4, s.y - 8, 16, 8);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(s.x + 26, s.y - 10, 7, 10);
        ctx.fillRect(s.x + 36, s.y - 10, 7, 10);
        ctx.fillStyle = "#e7a08a";
        ctx.fillRect(s.x + 46, s.y - 6, 8, 6);
        break;
      }
      case "box": {
        // carton de brochures
        ctx.fillStyle = "#d9a55c";
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = "#b9853f";
        ctx.fillRect(s.x, s.y + s.h / 2 - 3, s.w, 6);
        ctx.strokeStyle = "#a0702f";
        ctx.lineWidth = 2;
        ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(s.x + 8, s.y - 4, 26, 4);
        ctx.fillStyle = "#4a44b0";
        ctx.fillRect(s.x + 8, s.y - 4, 26, 1.5);
        break;
      }
      case "stairs": {
        // marche sombre, comme l'escalier du hall, avec un limon en béton
        ctx.fillStyle = "#55534f";
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = "#6c6a65";
        ctx.fillRect(s.x, s.y, s.w, 5);
        ctx.fillStyle = "#3a3936";
        ctx.fillRect(s.x, s.y + 5, s.w, 3);
        ctx.fillStyle = "#b3aa9a";
        ctx.fillRect(s.x + s.w - 6, s.y, 6, s.h);
        // rampe métallique, dessinée une fois par escalier (sur la première marche)
        if (s.w === 136) {
          ctx.strokeStyle = "#2b2b30";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(s.x - 10, GROUND_Y - 60);
          ctx.lineTo(s.x + 150, GROUND_Y - 140);
          ctx.stroke();
          ctx.lineWidth = 2;
          for (let i = 0; i < 4; i += 1) {
            const px = s.x + 17 + i * 34;
            const top = GROUND_Y - 60 - ((px - (s.x - 10)) * 80) / 160;
            ctx.beginPath();
            ctx.moveTo(px, top);
            ctx.lineTo(px, GROUND_Y - 24 * (i + 1));
            ctx.stroke();
          }
        }
        break;
      }
    }
  }

  private drawItem(ctx: CanvasRenderingContext2D, item: Item) {
    const subject = SUBJECTS[item.subject];
    const y = item.y + Math.sin(this.frame / 14 + item.bob) * 4;
    ctx.fillStyle = "#00000022";
    ctx.beginPath();
    ctx.ellipse(item.x, item.y + 22, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = subject.color;
    ctx.beginPath();
    ctx.roundRect(item.x - 15, y - 15, 30, 30, 8);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "800 13px 'DM Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(subject.glyph, item.x, y + 1);
    ctx.textBaseline = "alphabetic";
  }

  private drawBug(ctx: CanvasRenderingContext2D, bug: Bug) {
    if (!bug.alive && bug.squash === 0) return;
    const { x, y, w, h } = bug;
    if (!bug.alive) {
      ctx.globalAlpha = bug.squash / 30;
      ctx.fillStyle = "#c23a2b";
      ctx.fillRect(x, y + h - 8, w, 8);
      ctx.globalAlpha = 1;
      return;
    }
    const legs = Math.sin(this.frame / 4) * 3;
    ctx.strokeStyle = "#5a1a12";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const lx = x + 8 + i * 9;
      ctx.beginPath();
      ctx.moveTo(lx, y + h - 8);
      ctx.lineTo(lx + (i % 2 ? legs : -legs), y + h);
      ctx.stroke();
    }
    ctx.fillStyle = "#c23a2b";
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2 + 2, w / 2, h / 2 - 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8f2318";
    ctx.fillRect(x + w / 2 - 1, y + 4, 2, h - 8);
    const eye = bug.vx > 0 ? w - 8 : 8;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(x + eye, y + 9, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e1a5c";
    ctx.beginPath();
    ctx.arc(x + eye + (bug.vx > 0 ? 1 : -1), y + 9, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawGoal(ctx: CanvasRenderingContext2D) {
    const { x, y, w, h } = GOAL;
    const glow = 0.5 + Math.sin(this.frame / 12) * 0.25;
    ctx.fillStyle = `rgba(251, 218, 38, ${glow * 0.45})`;
    ctx.fillRect(x - 14, y - 14, w + 28, h + 14);
    ctx.fillStyle = "#1e1a5c";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#4a44b0";
    ctx.fillRect(x + 8, y + 8, w - 16, h - 8);
    // manette
    ctx.fillStyle = "#fbda26";
    ctx.beginPath();
    ctx.roundRect(x + w / 2 - 22, y + 36, 44, 24, 10);
    ctx.fill();
    ctx.fillStyle = "#1e1a5c";
    ctx.fillRect(x + w / 2 - 14, y + 46, 10, 3);
    ctx.fillRect(x + w / 2 - 10.5, y + 42.5, 3, 10);
    ctx.beginPath();
    ctx.arc(x + w / 2 + 10, y + 45, 2.5, 0, Math.PI * 2);
    ctx.arc(x + w / 2 + 15, y + 51, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e1a5c";
    ctx.fillRect(x - 10, y - 42, w + 20, 26);
    ctx.fillStyle = "#fbda26";
    ctx.font = "800 14px 'DM Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("212 · Jeux vidéo", x + w / 2, y - 24);
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    if (this.invincible > 0 && Math.floor(this.invincible / 5) % 2 === 0 && this.status === "playing") return;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    const stride = Math.sin(p.walk) * 6;
    // jambes
    ctx.fillStyle = "#1e1a5c";
    ctx.fillRect(x + 5 + (p.onGround ? stride : -3), y + 32, 7, 12);
    ctx.fillRect(x + 14 - (p.onGround ? stride : -3), y + 32, 7, 12);
    // sweat MMI
    ctx.fillStyle = "#2f2a85";
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 16, 24, 19, 5);
    ctx.fill();
    ctx.fillStyle = "#00a19a";
    ctx.fillRect(x + 6, y + 23, 14, 3);
    // bras
    ctx.fillStyle = "#2f2a85";
    const arm = p.onGround ? -stride * 0.6 : -6;
    ctx.fillRect(x + (p.facing > 0 ? 20 : -1), y + 19 + arm * 0.3, 6, 12);
    // tête
    ctx.fillStyle = "#f3c7a6";
    ctx.beginPath();
    ctx.arc(x + 13, y + 9, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3b2417";
    ctx.beginPath();
    ctx.arc(x + 13, y + 6, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + (p.facing > 0 ? 4 : 15), y + 5, 7, 4);
    // œil
    ctx.fillStyle = "#1e1a5c";
    ctx.fillRect(x + 13 + p.facing * 4, y + 9, 2, 3);
    // sac à dos
    ctx.fillStyle = "#fbda26";
    ctx.fillRect(x + (p.facing > 0 ? -3 : 22), y + 18, 6, 14);
  }

  private drawHud(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "#1e1a5ce6";
    ctx.beginPath();
    const compact = this.viewW < 520;
    ctx.roundRect(14, 14, compact ? this.viewW - 28 : 420, 40, 12);
    ctx.fill();
    ctx.font = "700 16px 'DM Sans', system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff";
    ctx.fillText(`${"♥".repeat(Math.max(0, this.lives))}${"♡".repeat(Math.max(0, START_LIVES - this.lives))}`, 28, 40);
    ctx.fillText(`Matières ${this.collected}/${this.totalItems}`, 100, 40);
    ctx.fillText(`Score ${this.score}`, 230, 40);
    if (!compact) ctx.fillText(`${this.seconds} s`, 360, 40);

    if (this.banner > 0 && this.bannerFloor >= 0) {
      const floor = FLOORS[this.bannerFloor];
      ctx.globalAlpha = Math.min(1, this.banner / 30);
      ctx.fillStyle = floor.stripe;
      ctx.beginPath();
      ctx.roundRect(this.viewW / 2 - 120, 126, 240, 44, 22);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "800 20px 'DM Sans', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(floor.name, this.viewW / 2, 155);
      ctx.globalAlpha = 1;
    }
  }
}
