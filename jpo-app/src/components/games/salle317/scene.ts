/*
 * Rendu three.js du jeu « La chasse aux bugs ».
 * La salle vient de la maquette Blender (v4), exportée en GLB dans public/salle317/.
 * On la regarde d'en haut, depuis le côté des fenêtres : le plafond et le mur des fenêtres
 * sont retirés pour voir toute la salle. Les tables du modèle servent d'obstacles.
 */

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Box, Bug, Chasse317, GameEvent, Level } from "./engine";

const ROOM_URL = "/salle317/salle-317.glb";
/** Tout ce qui dépasse cette hauteur est coupé (plafond, gaine, luminaires) */
const CUT_HEIGHT = 2.45;
/** Le mur des fenêtres (z ≈ 3,9) est retiré à partir de cette profondeur */
const CUT_FRONT = 3.6;
const SHELL = /^SALLE_321/;
/* Éléments du mur des fenêtres, entre la caméra et la salle */
const WINDOW_WALL = /^(S317_Fenetres|S317_Rideaux|S317_Tringle_Rideaux|S317_Radiateurs|Extension_mur)$/;
const STUDENT_TABLE = /^S317_Table_(\d+)$/;
const DESK = /^S317_Bureau_Enseignant$/;
/** Les tables 16 à 24 portent les PC : on les contourne. Les autres, on grimpe dessus. */
const FIRST_PC_TABLE = 16;

const PLAYER_SCALE = 1.3;
const BUG_SCALE = 1.15;
const HOODIE = 0x00a19a;

type Actor = { root: THREE.Group; body: THREE.Group; parts: Record<string, THREE.Object3D>; shadow: THREE.Mesh; seen: boolean };
type Floating = { sprite: THREE.Sprite; life: number };
type Particle = { mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number };

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);

export class Scene317 {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 2, 0.1, 80);
  private player: Actor | null = null;
  private bugs = new Map<number, Actor>();
  private floating: Floating[] = [];
  private particles: Particle[] = [];
  private textCache = new Map<string, THREE.CanvasTexture>();
  private shadowTex: THREE.Texture;
  private particleGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
  private target = new THREE.Vector3(0, 0, 0);
  private time = 0;
  private reduceMotion: boolean;
  private disposed = false;
  private ready = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.localClippingEnabled = true;
    this.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();
    this.scene.background = new THREE.Color(0x1e1a5c);

    this.scene.add(new THREE.HemisphereLight(0xfffbf0, 0x6b6257, 1.3));
    const sun = new THREE.DirectionalLight(0xfff4e0, 1.5);
    sun.position.set(-3, 8, 5);
    this.scene.add(sun);
    this.shadowTex = this.makeShadowTexture();
  }

  /* ----- Chargement de la salle : renvoie les obstacles lus dans le modèle ----- */
  async load(onProgress: (ratio: number) => void): Promise<Level> {
    const draco = new DRACOLoader();
    draco.setDecoderPath("/draco/");
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    let level: Level;
    try {
      const gltf = await loader.loadAsync(ROOM_URL, (event) => {
        if (event.total) onProgress(Math.min(0.95, event.loaded / event.total));
      });
      level = this.setupRoom(gltf.scene);
    } finally {
      draco.dispose();
    }
    this.ready = !this.disposed;
    onProgress(1);
    return level;
  }

  private setupRoom(root: THREE.Object3D): Level {
    root.updateMatrixWorld(true);
    // On remet la salle droite et centrée : le repère de la salle devient l'origine
    const fix = new THREE.Group();
    const repere = root.getObjectByName("S317_Repere");
    if (repere) {
      fix.matrixAutoUpdate = false;
      fix.matrix.copy(repere.matrixWorld).invert();
    }
    fix.add(root);
    this.scene.add(fix);
    fix.updateMatrixWorld(true);

    const top = new THREE.Plane(new THREE.Vector3(0, -1, 0), CUT_HEIGHT);
    const front = new THREE.Plane(new THREE.Vector3(0, 0, -1), CUT_FRONT);
    const clipped = new Map<THREE.Material, THREE.Material>();
    const clip = (material: THREE.Material, planes: THREE.Plane[]) => {
      let copy = clipped.get(material);
      if (!copy) {
        copy = material.clone();
        copy.clippingPlanes = planes;
        clipped.set(material, copy);
      }
      return copy;
    };

    const level: Level = { minX: -4.75, maxX: 4.75, minZ: -3.55, maxZ: 3.3, solids: [], tables: [] };
    const box = new THREE.Box3();
    const center = new THREE.Vector3();
    const toHide: THREE.Object3D[] = [];
    const asBox = (o: THREE.Object3D): Box => {
      box.setFromObject(o);
      return { x0: box.min.x, x1: box.max.x, z0: box.min.z, z1: box.max.z, top: box.max.y };
    };

    root.traverse((object) => {
      const table = STUDENT_TABLE.exec(object.name);
      if (table) (Number(table[1]) >= FIRST_PC_TABLE ? level.solids : level.tables).push(asBox(object));
      else if (DESK.test(object.name)) level.solids.push(asBox(object));

      if (!(object instanceof THREE.Mesh)) return;
      let shell = false;
      let windowWall = false;
      for (let o: THREE.Object3D | null = object; o && o !== root; o = o.parent) {
        if (SHELL.test(o.name)) shell = true;
        if (WINDOW_WALL.test(o.name)) windowWall = true;
      }
      if (windowWall) {
        toHide.push(object);
        return;
      }
      const planes = shell ? [top, front] : [top];
      if (!shell) {
        box.setFromObject(object).getCenter(center);
        // Rideaux, fenêtres, radiateurs : entre la caméra et la salle. Luminaires et projecteur : au-dessus.
        if (center.z > CUT_FRONT - 0.15 || box.min.y > CUT_HEIGHT - 0.1) {
          toHide.push(object);
          return;
        }
      }
      object.material = Array.isArray(object.material) ? object.material.map((m) => clip(m, planes)) : clip(object.material, planes);
    });
    toHide.forEach((o) => (o.visible = false));
    return level;
  }

  /* ----- Personnages ----- */
  private makeStudent(): Actor {
    const mat = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    const skin = mat(0xf2c39f);
    const jeans = mat(0x2b3550);
    const hoodie = mat(HOODIE);
    const shoe = mat(0xf7f7f7);
    const dark = mat(0x1e1a5c);

    const leg = (x: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.2, 0);
      const l = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.18, 0.1, 2, 0.03), jeans);
      l.position.y = -0.09;
      const s = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.05, 0.14, 2, 0.02), shoe);
      s.position.set(0, -0.175, 0.02);
      pivot.add(l, s);
      body.add(pivot);
      return pivot;
    };
    const arm = (x: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.37, 0);
      const a = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.17, 0.08, 2, 0.03), hoodie);
      a.position.y = -0.075;
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), skin);
      h.position.y = -0.17;
      pivot.add(a, h);
      body.add(pivot);
      return pivot;
    };
    const legL = leg(-0.05);
    const legR = leg(0.05);
    const torso = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.2, 0.15, 3, 0.05), hoodie);
    torso.position.y = 0.29;
    body.add(torso);
    const armL = arm(-0.145);
    const armR = arm(0.145);

    const head = new THREE.Group();
    head.position.y = 0.47;
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), skin);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.122, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0x5b3a24));
    hair.rotation.x = -0.35;
    hair.position.y = 0.01;
    const eyeMat = mat(0x1d1b2e, { roughness: 0.3 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeMat);
    eyeL.position.set(-0.04, 0.005, 0.105);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.04;
    // Casque audio (étudiant MMI)
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.014, 6, 20, Math.PI), dark);
    const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 14), dark);
    cupL.rotation.z = Math.PI / 2;
    cupL.position.set(-0.122, -0.01, 0);
    const cupR = cupL.clone();
    cupR.position.x = 0.122;
    head.add(face, hair, eyeL, eyeR, band, cupL, cupR);
    body.add(head);

    // Anneau au sol pour repérer son personnage
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.26, 28),
      new THREE.MeshBasicMaterial({ color: 0x76d0c4, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.012;
    root.add(ring);

    this.scene.add(root);
    return { root, body, parts: { legL, legR, armL, armR, head, ring }, shadow: this.makeShadow(0.26), seen: true };
  }

  private makeBug(gold: boolean): Actor {
    const root = new THREE.Group();
    const body = new THREE.Group();
    body.position.y = 0.13;
    root.add(body);
    const shellMat = new THREE.MeshStandardMaterial(
      gold ? { color: 0xfbda26, roughness: 0.25, metalness: 0.6, emissive: 0x8a6a00, emissiveIntensity: 0.7 } : { color: 0x3fb950, roughness: 0.35, metalness: 0.1 },
    );
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x2a2438, roughness: 0.5 });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.2, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), shellMat);
    shell.scale.set(1.1, 0.8, 0.9);
    shell.position.y = -0.04;
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.012, 0.014), darkMat);
    line.position.y = 0.118;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), darkMat);
    head.position.set(0.2, 0, 0);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4 });
    const pupil = new THREE.MeshStandardMaterial({ color: 0x111111 });
    for (const z of [-0.04, 0.04]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
      e.position.set(0.25, 0.045, z);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), pupil);
      p.position.set(0.272, 0.058, z);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 4), darkMat);
      ant.position.set(0.29, 0.09, z);
      ant.rotation.set(z * 10, 0, -0.9);
      body.add(e, p, ant);
    }
    const legs = new THREE.Group();
    for (const x of [-0.11, 0, 0.11]) {
      for (const z of [-1, 1]) {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 5), darkMat);
        l.position.set(x, -0.07, z * 0.16);
        l.rotation.x = z * 0.8;
        legs.add(l);
      }
    }
    body.add(shell, line, head, legs);
    if (gold) {
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.shadowTex, color: 0xffd84a, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      glow.scale.set(0.9, 0.9, 1);
      body.add(glow);
    }
    this.scene.add(root);
    return { root, body, parts: { legs }, shadow: this.makeShadow(0.26), seen: true };
  }

  private makeShadow(radius: number) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2, radius * 2),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 2;
    this.scene.add(mesh);
    return mesh;
  }

  private makeShadowTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    if (g) {
      const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /** Texture de texte (mise en cache) */
  private text(value: string, color: string) {
    const key = `${value}|${color}`;
    const cached = this.textCache.get(key);
    if (cached) return cached;
    const size = 56;
    const c = document.createElement("canvas");
    const g = c.getContext("2d");
    const font = `800 ${size}px "Poppins", "Segoe UI", system-ui, sans-serif`;
    let w = 128;
    if (g) {
      g.font = font;
      w = Math.ceil(g.measureText(value).width + size * 0.8);
    }
    c.width = w;
    c.height = size * 1.6;
    if (g) {
      g.font = font;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineWidth = size * 0.18;
      g.lineJoin = "round";
      g.strokeStyle = "#1e1a5c";
      g.strokeText(value, c.width / 2, c.height / 2);
      g.fillStyle = color;
      g.fillText(value, c.width / 2, c.height / 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    this.textCache.set(key, t);
    return t;
  }

  /* ----- Effets ----- */
  private popText(value: string, x: number, y: number, z: number, color: string, height = 0.42) {
    const tex = this.text(value, color);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    const img = tex.image as HTMLCanvasElement;
    sprite.scale.set((height * img.width) / img.height, height, 1);
    sprite.position.set(x, y, z);
    sprite.renderOrder = 20;
    this.scene.add(sprite);
    this.floating.push({ sprite, life: 1 });
  }

  private burst(x: number, y: number, z: number, color: number, count: number) {
    if (this.reduceMotion) count = Math.ceil(count / 3);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, new THREE.MeshBasicMaterial({ color, transparent: true }));
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2;
      this.scene.add(mesh);
      this.particles.push({ mesh, vx: Math.cos(a) * speed, vy: 2 + Math.random() * 2.5, vz: Math.sin(a) * speed, life: 0.5 + Math.random() * 0.4 });
    }
  }

  private handleEvents(events: GameEvent[]) {
    for (const e of events) {
      if (e.type !== "catch") continue;
      this.burst(e.x, e.y + 0.2, e.z, e.gold ? 0xfbda26 : 0x3fb950, e.gold ? 22 : 12);
      const label = e.combo > 1 ? `+${e.points} ×${e.combo}` : `+${e.points}`;
      this.popText(label, e.x, e.y + 0.9, e.z, e.gold ? "#fbda26" : "#ffffff", e.gold ? 0.55 : 0.42);
    }
  }

  /* ----- Mise à jour de l'image ----- */
  resize(width: number, height: number) {
    if (width === 0 || height === 0) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  render(game: Chasse317, dt: number, events: GameEvent[]) {
    if (!this.ready || this.disposed) return;
    this.time += dt;
    this.handleEvents(events);

    // Caméra en hauteur côté fenêtres. Elle suit le joueur seulement si la salle ne tient pas à l'écran.
    const demo = game.status === "demo";
    const p = game.player;
    const up = 10.2;
    const back = 7.4;
    const dist = Math.hypot(up, back);
    const tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const halfW = dist * tanV * this.camera.aspect;
    const limX = Math.max(0, 5.3 - halfW);
    const limZ = this.camera.aspect > 1.6 ? 0.5 : 1.3;
    const wantX = demo ? 0 : THREE.MathUtils.clamp(p.x, -limX, limX);
    const wantZ = demo ? 0 : THREE.MathUtils.clamp(p.z, -limZ, limZ);
    const k = Math.min(1, dt * 4);
    this.target.x += (wantX - this.target.x) * k;
    this.target.z += (wantZ - this.target.z) * k;
    this.camera.position.set(this.target.x, up, this.target.z + back);
    this.camera.lookAt(this.target.x, 0.3, this.target.z + 0.15);

    this.syncPlayer(game, dt);
    this.syncBugs(game);

    this.floating = this.floating.filter((f) => {
      f.life -= dt;
      f.sprite.position.y += dt * 0.9;
      (f.sprite.material as THREE.SpriteMaterial).opacity = Math.min(1, f.life * 2.5);
      if (f.life > 0) return true;
      this.scene.remove(f.sprite);
      f.sprite.material.dispose();
      return false;
    });
    this.particles = this.particles.filter((q) => {
      q.life -= dt;
      q.vy -= 9 * dt;
      q.mesh.position.x += q.vx * dt;
      q.mesh.position.y += q.vy * dt;
      q.mesh.position.z += q.vz * dt;
      q.mesh.rotation.x += dt * 8;
      q.mesh.rotation.y += dt * 6;
      (q.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, q.life * 3);
      if (q.life > 0) return true;
      this.scene.remove(q.mesh);
      (q.mesh.material as THREE.Material).dispose();
      return false;
    });

    this.renderer.render(this.scene, this.camera);
  }

  private syncPlayer(game: Chasse317, dt: number) {
    if (game.status === "demo") {
      if (this.player) {
        this.player.root.visible = false;
        this.player.shadow.visible = false;
      }
      return;
    }
    if (!this.player) this.player = this.makeStudent();
    const { root, body, parts, shadow } = this.player;
    const p = game.player;
    root.visible = true;
    root.position.set(p.x, p.y, p.z);
    root.scale.setScalar(PLAYER_SCALE);
    let diff = p.angle - root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    root.rotation.y += diff * Math.min(1, dt * 16);

    const swing = p.moving ? Math.sin(p.walkPhase) : 0;
    parts.legL.rotation.x = swing * 0.9;
    parts.legR.rotation.x = -swing * 0.9;
    parts.armL.rotation.x = -swing * 0.8;
    parts.armR.rotation.x = swing * 0.8;
    body.position.y = p.moving ? Math.abs(Math.cos(p.walkPhase)) * 0.03 : 0;
    body.rotation.x = p.moving ? 0.18 : 0;
    parts.head.rotation.z = p.moving ? 0 : Math.sin(this.time * 2) * 0.05;
    parts.ring.scale.setScalar(1 + Math.sin(this.time * 4) * 0.06);
    if (game.status === "over") {
      // Bras en l'air à la fin
      parts.armL.rotation.x = Math.PI;
      parts.armR.rotation.x = Math.PI;
    }

    shadow.visible = true;
    shadow.position.set(p.x, game.height(p.x, p.z) + 0.006, p.z);
  }

  private syncBugs(game: Chasse317) {
    for (const a of this.bugs.values()) a.seen = false;
    for (const b of game.bugs) {
      let actor = this.bugs.get(b.id);
      if (!actor) {
        actor = this.makeBug(b.gold);
        this.bugs.set(b.id, actor);
      }
      actor.seen = true;
      this.poseBug(actor, b, game);
    }
    for (const [id, actor] of this.bugs) {
      if (actor.seen) continue;
      this.disposeActor(actor);
      this.bugs.delete(id);
    }
  }

  private poseBug(actor: Actor, b: Bug, game: Chasse317) {
    const { root, body, parts, shadow } = actor;
    let scale = 1;
    if (b.state === "spawning") scale = easeOut(Math.min(1, 1 - b.timer / 0.45));
    else if (b.state === "caught") scale = Math.max(0.01, b.timer / 0.35);
    else if (b.gold && b.life < 2) scale = Math.floor(b.life * 8) % 2 === 0 ? 1 : 0.75; // clignote avant de partir
    root.position.set(b.x, b.y, b.z);
    root.scale.setScalar(Math.max(0.01, scale) * BUG_SCALE);
    root.rotation.y = -b.angle;
    const speed = b.fleeing ? 26 : b.pause > 0 ? 0 : 12;
    parts.legs.children.forEach((leg, i) => {
      leg.rotation.z = Math.sin(b.phase * speed + i * 1.7) * 0.5;
    });
    body.rotation.z = b.state === "caught" ? this.time * 14 : 0;
    body.position.y = 0.13 + (b.fleeing ? Math.abs(Math.sin(b.phase * 14)) * 0.05 : 0);
    shadow.visible = b.state !== "caught";
    shadow.position.set(b.x, game.height(b.x, b.z) + 0.005, b.z);
    shadow.scale.setScalar(scale * 1.1);
  }

  private disposeActor(actor: Actor) {
    this.scene.remove(actor.root, actor.shadow);
    actor.root.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
        const list = Array.isArray(o.material) ? o.material : [o.material];
        list.forEach((m: THREE.Material) => m.dispose());
      }
    });
    actor.shadow.geometry.dispose();
    (actor.shadow.material as THREE.Material).dispose();
  }

  /** Supprime tous les personnages (nouvelle partie) */
  reset() {
    if (this.player) this.disposeActor(this.player);
    this.player = null;
    for (const actor of this.bugs.values()) this.disposeActor(actor);
    this.bugs.clear();
    this.floating.forEach((f) => {
      this.scene.remove(f.sprite);
      f.sprite.material.dispose();
    });
    this.particles.forEach((q) => {
      this.scene.remove(q.mesh);
      (q.mesh.material as THREE.Material).dispose();
    });
    this.floating = [];
    this.particles = [];
  }

  dispose() {
    this.disposed = true;
    this.reset();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const list = Array.isArray(o.material) ? o.material : [o.material];
        list.forEach((m: THREE.Material) => {
          Object.values(m).forEach((v) => {
            if (v instanceof THREE.Texture) v.dispose();
          });
          m.dispose();
        });
      }
    });
    this.textCache.forEach((t) => t.dispose());
    this.shadowTex.dispose();
    this.particleGeo.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
