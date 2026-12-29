"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { launchConfetti } from "@/lib/confetti";
import { Chasse317, GAME_SECONDS, type GameEvent, type Input, type Level } from "./salle317/engine";
import { Scene317 } from "./salle317/scene";
import { Sfx } from "./salle317/sound";
import { API_URL } from "@/lib/api";

/*
 * Mini-jeu « La chasse aux bugs » : on court dans toute la salle 317 (maquette 3D)
 * et on attrape un maximum de bugs en 60 secondes. Classement à la fin.
 */

type Screen = "loading" | "intro" | "playing" | "paused" | "over" | "error";
type ScoreRow = { pseudo: string; score: number };
type Summary = { score: number; caught: number; bestCombo: number };

const API = `${API_URL}/jeu/scores`;
const GAME_ID = "chasse-317";
const LOCAL_KEY = "jpo-chasse317-scores";
const STEP = 1 / 60;
const JOYSTICK_RADIUS = 46;

/* Touches lues par position physique (event.code) : ZQSD en AZERTY = WASD en QWERTY */
const KEYS = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
};
const GAME_KEYS = Object.values(KEYS).flat();

function isScoreRow(value: unknown): value is ScoreRow {
  return (
    typeof value === "object" &&
    value !== null &&
    "pseudo" in value &&
    typeof value.pseudo === "string" &&
    "score" in value &&
    typeof value.score === "number"
  );
}

/* ----- Classement : API Spring Boot, avec une copie sur l'appareil si elle ne répond pas ----- */
function readLocal(): ScoreRow[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter(isScoreRow) : [];
  } catch {
    return [];
  }
}

function writeLocal(row: ScoreRow) {
  try {
    const rows = [...readLocal(), row].sort((a, b) => b.score - a.score).slice(0, 20);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(rows));
  } catch {
    /* stockage indisponible (navigation privée) : tant pis */
  }
}

async function fetchBoard(): Promise<{ rows: ScoreRow[]; local: boolean }> {
  try {
    const response = await fetch(`${API}?limite=5&jeu=${GAME_ID}`);
    const payload: unknown = response.ok ? await response.json() : null;
    if (Array.isArray(payload) && payload.every(isScoreRow)) return { rows: payload, local: false };
  } catch {
    /* API éteinte : on passe au classement de l'appareil */
  }
  return { rows: readLocal().slice(0, 5), local: true };
}

async function saveScore(row: ScoreRow) {
  try {
    const response = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...row, jeu: GAME_ID }),
    });
    if (response.ok) return;
  } catch {
    /* API éteinte */
  }
  writeLocal(row);
}

export function Arcade317Game() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const view = useRef<Scene317 | null>(null);
  const level = useRef<Level | null>(null);
  const game = useRef<Chasse317 | null>(null);
  const sfx = useRef<Sfx | null>(null);
  const keysDown = useRef(new Set<string>());
  const drag = useRef<{ id: number; x: number; y: number; dx: number; dy: number } | null>(null);
  const screenRef = useRef<Screen>("loading");
  const overTimer = useRef(0);

  const [screen, setScreenState] = useState<Screen>("loading");
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [banner, setBanner] = useState<{ title: string; text: string; key: number } | null>(null);
  const [muted, setMuted] = useState(false);
  const [best, setBest] = useState(0);

  const setScreen = useCallback((next: Screen) => {
    screenRef.current = next;
    setScreenState(next);
  }, []);

  const showBanner = useCallback((title: string, text: string, duration = 1600) => {
    const key = Date.now();
    setBanner({ title, text, key });
    window.setTimeout(() => setBanner((b) => (b && b.key === key ? null : b)), duration);
  }, []);

  /* Meilleur score affiché dans le bandeau */
  useEffect(() => {
    let alive = true;
    fetchBoard().then(({ rows }) => {
      if (alive && rows.length) setBest(rows[0].score);
    });
    return () => {
      alive = false;
    };
  }, []);

  /* Scène 3D + boucle de jeu */
  useEffect(() => {
    const el = canvas.current;
    const box = stage.current;
    if (!el || !box) return;
    let scene: Scene317;
    try {
      scene = new Scene317(el);
    } catch {
      // WebGL indisponible : on l'annonce juste après le rendu
      queueMicrotask(() => setScreen("error"));
      return;
    }
    view.current = scene;
    sfx.current = new Sfx();

    const resize = () => {
      const rect = box.getBoundingClientRect();
      scene.resize(Math.round(rect.width), Math.round(rect.height));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(box);

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(box);

    let alive = true;
    scene
      .load((ratio) => alive && setProgress(ratio))
      .then((loaded) => {
        if (!alive) return;
        level.current = loaded;
        game.current = new Chasse317(loaded, true, 317);
        setScreen("intro");
      })
      .catch(() => {
        if (alive) setScreen("error");
      });

    const readInput = (): Input => {
      const down = keysDown.current;
      const has = (keys: string[]) => keys.some((k) => down.has(k));
      let x = (has(KEYS.right) ? 1 : 0) - (has(KEYS.left) ? 1 : 0);
      let z = (has(KEYS.down) ? 1 : 0) - (has(KEYS.up) ? 1 : 0);
      const d = drag.current;
      if (d && Math.hypot(d.dx, d.dy) > 8) {
        x = d.dx / JOYSTICK_RADIUS;
        z = d.dy / JOYSTICK_RADIUS;
      }
      return { x, z };
    };

    const onEvents = (events: GameEvent[]) => {
      const fx = sfx.current;
      for (const e of events) {
        if (e.type === "go") {
          fx?.phase();
        } else if (e.type === "catch") {
          if (e.gold) fx?.extra();
          else fx?.kick();
        } else if (e.type === "gold") {
          fx?.token();
          showBanner("Bug doré !", "Il vaut 500 points, vite !", 1400);
        } else if (e.type === "tick") {
          fx?.flip();
        } else if (e.type === "over") {
          fx?.clear();
          showBanner("Terminé !", "", 1300);
        }
      }
    };

    let shown = "";
    const updateHud = (current: Chasse317) => {
      const node = hud.current;
      if (!node) return;
      const seconds = Math.ceil(current.timeLeft);
      const key = `${current.score}|${seconds}|${current.combo}`;
      if (key === shown) return;
      shown = key;
      const set = (name: string, value: string) => {
        const target = node.querySelector<HTMLElement>(`[data-${name}]`);
        if (target) target.textContent = value;
      };
      set("score", String(current.score));
      set("time", String(seconds));
      set("combo", current.combo > 1 ? `Combo ×${current.combo}` : `${current.caught} bug${current.caught > 1 ? "s" : ""}`);
      node.classList.toggle("arcade317__hud--hurry", seconds <= 10);
    };

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.25);
      last = now;
      const current = game.current;
      const s = screenRef.current;
      if (!current || !visible || s === "loading" || s === "error" || document.hidden) return;

      const paused = s === "paused";
      if (!paused) {
        acc += dt;
        const input = s === "playing" ? readInput() : { x: 0, z: 0 };
        while (acc >= STEP) {
          current.step(STEP, input);
          acc -= STEP;
        }
      }
      const events = current.takeEvents();
      onEvents(events);
      scene.render(current, paused ? 0 : dt, events);
      updateHud(current);

      if (s === "playing" && current.status === "over") {
        overTimer.current += dt;
        if (overTimer.current > 1.4) {
          overTimer.current = 0;
          setSummary({ score: current.score, caught: current.caught, bestCombo: current.bestCombo });
          setScreen("over");
          keysDown.current.clear();
          drag.current = null;
          if (current.score >= 1500) launchConfetti();
        }
      }
    };
    raf = requestAnimationFrame(loop);

    const onHidden = () => {
      if (document.hidden && screenRef.current === "playing") setScreen("paused");
    };
    document.addEventListener("visibilitychange", onHidden);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onHidden);
      scene.dispose();
      sfx.current?.dispose();
      view.current = null;
      game.current = null;
    };
  }, [setScreen, showBanner]);

  function start() {
    if (!level.current) return;
    view.current?.reset();
    game.current = new Chasse317(level.current);
    keysDown.current.clear();
    drag.current = null;
    overTimer.current = 0;
    setSummary(null);
    setScreen("playing");
    showBanner("Attrapez les bugs !", `${GAME_SECONDS} secondes, c’est parti`, 1700);
    sfx.current?.unlock();
    stage.current?.focus();
  }

  function backToMenu() {
    if (!level.current) return;
    view.current?.reset();
    game.current = new Chasse317(level.current, true, 317);
    setSummary(null);
    setScreen("intro");
  }

  function resume() {
    setScreen("playing");
    stage.current?.focus();
  }

  function toggleMute() {
    const fx = sfx.current;
    if (!fx) return;
    fx.muted = !fx.muted;
    setMuted(fx.muted);
  }

  function toggleFullscreen() {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => undefined);
    stage.current?.focus();
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>, down: boolean) {
    if (event.target instanceof HTMLElement && event.target.closest("input, button, form")) return;
    const code = event.code;
    const current = screenRef.current;
    if (down && (code === "KeyP" || code === "Escape") && (current === "playing" || current === "paused")) {
      event.preventDefault();
      if (current === "playing") {
        keysDown.current.clear();
        setScreen("paused");
      } else resume();
      return;
    }
    if (current !== "playing") {
      if (down && (code === "Enter" || code === "Space") && current === "intro") {
        event.preventDefault();
        start();
      }
      return;
    }
    if (!GAME_KEYS.includes(code)) return;
    event.preventDefault();
    if (down) keysDown.current.add(code);
    else keysDown.current.delete(code);
  }

  /* Joystick : on pose le doigt (ou la souris) n'importe où et on glisse */
  function moveStick() {
    const node = stick.current;
    const d = drag.current;
    const box = stage.current?.getBoundingClientRect();
    if (!node) return;
    if (!d || !box) {
      node.style.display = "none";
      return;
    }
    node.style.display = "block";
    node.style.left = `${d.x - box.left}px`;
    node.style.top = `${d.y - box.top}px`;
    node.style.setProperty("--dx", `${d.dx}px`);
    node.style.setProperty("--dy", `${d.dy}px`);
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (screenRef.current !== "playing" || event.target !== canvas.current) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* pointeur déjà relâché : le joystick marche quand même */
    }
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
    sfx.current?.unlock();
    moveStick();
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    let dx = event.clientX - d.x;
    let dy = event.clientY - d.y;
    const len = Math.hypot(dx, dy);
    if (len > JOYSTICK_RADIUS) {
      dx = (dx / len) * JOYSTICK_RADIUS;
      dy = (dy / len) * JOYSTICK_RADIUS;
    }
    d.dx = dx;
    d.dy = dy;
    moveStick();
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    moveStick();
  }

  const inGame = screen === "playing" || screen === "paused";

  return (
    <div className="arcade317 runner" ref={root}>
      <div
        ref={stage}
        className="runner__stage arcade317__stage"
        tabIndex={0}
        role="application"
        aria-roledescription="jeu"
        aria-label="Jeu La chasse aux bugs dans la salle 317. Flèches ou Z Q S D pour se déplacer et attraper les bugs, P pour la pause."
        onKeyDown={(event) => onKey(event, true)}
        onKeyUp={(event) => onKey(event, false)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onBlur={(event) => {
          if (!root.current?.contains(event.relatedTarget) && screenRef.current === "playing") {
            keysDown.current.clear();
            setScreen("paused");
          }
        }}
      >
        <canvas ref={canvas} className="runner__canvas" aria-hidden="true" />
        <div className="arcade317__stick" ref={stick} aria-hidden="true">
          <span />
        </div>

        {inGame && (
          <div className="arcade317__hud" ref={hud} aria-hidden="true">
            <div className="arcade317__player">
              <span className="arcade317__label">Score</span>
              <strong data-score>0</strong>
              <span className="arcade317__lives" data-combo>
                0 bug
              </span>
            </div>
            <div className="arcade317__center arcade317__timer">
              <strong data-time>{GAME_SECONDS}</strong>
              <span>secondes</span>
            </div>
            <div className="arcade317__player arcade317__player--right arcade317__player--best">
              <span className="arcade317__label">Record</span>
              <strong>{best}</strong>
            </div>
          </div>
        )}

        {banner && screen === "playing" && (
          <div className="arcade317__banner" key={banner.key} aria-live="polite">
            <strong>{banner.title}</strong>
            {banner.text && <span>{banner.text}</span>}
          </div>
        )}

        <div className="arcade317__tools">
          <button className="arcade317__mute" type="button" onClick={toggleMute} aria-label={muted ? "Remettre le son" : "Couper le son"} aria-pressed={muted}>
            {muted ? "🔇" : "🔊"}
          </button>
          <button className="arcade317__mute" type="button" onClick={toggleFullscreen} aria-label="Plein écran">
            ⛶
          </button>
        </div>

        {screen === "loading" && (
          <div className="runner__overlay">
            <span className="runner__tag">Salle 317 · maquette 3D</span>
            <h3>Chargement de la salle…</h3>
            <div className="arcade317__progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
              <span style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          </div>
        )}

        {screen === "error" && (
          <div className="runner__overlay">
            <h3>La 3D ne peut pas s’afficher ici</h3>
            <p>Votre navigateur ne permet pas d’afficher la salle en 3D (WebGL). Essayez avec un autre navigateur ou sur ordinateur.</p>
          </div>
        )}

        {screen === "intro" && (
          <div className="runner__overlay arcade317__intro">
            <span className="runner__tag">Mini-jeu · salle 317</span>
            <h3>La chasse aux bugs</h3>
            <p>
              Des bugs se promènent dans notre salle ! Courez partout, grimpez sur les tables et attrapez-en un maximum en{" "}
              <strong>{GAME_SECONDS} secondes</strong>. Il suffit de leur foncer dessus.
            </p>
            <ul className="arcade317__rules">
              <li>
                <span aria-hidden="true">🐞</span> 100 points
              </li>
              <li>
                <span aria-hidden="true">🌟</span> bug doré : 500 points
              </li>
              <li>
                <span aria-hidden="true">⚡</span> enchaînez pour multiplier
              </li>
            </ul>
            <button className="tf-start" type="button" onClick={start}>
              Jouer
              <Icon name="play" size={18} />
            </button>
            <p className="runner__keys">
              <kbd>←</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd> ou <kbd>Z</kbd> <kbd>Q</kbd> <kbd>S</kbd> <kbd>D</kbd> pour courir · <kbd>P</kbd> pause
            </p>
            <p className="arcade317__touchhint">Posez le doigt sur l’écran et glissez pour courir.</p>
          </div>
        )}

        {screen === "paused" && (
          <div className="runner__overlay">
            <h3>Pause</h3>
            <div className="arcade317__modes">
              <button className="tf-start" type="button" onClick={resume}>
                Reprendre
                <Icon name="play" size={18} />
              </button>
              <button className="tf-start arcade317__duo" type="button" onClick={backToMenu}>
                Quitter
              </button>
            </div>
          </div>
        )}

        {screen === "over" && summary && <EndScreen summary={summary} onReplay={start} onMenu={backToMenu} onBest={setBest} />}
      </div>
    </div>
  );
}

function verdict(caught: number) {
  if (caught >= 25) return "Débogueur de légende 🏆";
  if (caught >= 15) return "La 317 vous dit merci 🎮";
  if (caught >= 6) return "Bien joué !";
  return "Les bugs courent vite…";
}

/* ----- Écran de fin + classement ----- */
function EndScreen({
  summary,
  onReplay,
  onMenu,
  onBest,
}: {
  summary: Summary;
  onReplay: () => void;
  onMenu: () => void;
  onBest: (score: number) => void;
}) {
  const [pseudo, setPseudo] = useState("");
  const [sent, setSent] = useState<"idle" | "sending" | "done">("idle");
  const [board, setBoard] = useState<ScoreRow[] | null>(null);
  const [local, setLocal] = useState(false);

  const loadBoard = useCallback(() => {
    fetchBoard().then(({ rows, local: isLocal }) => {
      setBoard(rows);
      setLocal(isLocal);
      if (rows.length) onBest(rows[0].score);
    });
  }, [onBest]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = pseudo.trim();
    if (!name) return;
    setSent("sending");
    await saveScore({ pseudo: name, score: summary.score });
    setSent("done");
    loadBoard();
  }

  return (
    <div className="runner__overlay runner__overlay--end">
      <span className="runner__tag">Temps écoulé</span>
      <h3>{verdict(summary.caught)}</h3>
      <div className="runner__stats arcade317__stats">
        <div>
          <strong>{summary.score}</strong>
          <span>points</span>
        </div>
        <div>
          <strong>{summary.caught}</strong>
          <span>bugs attrapés</span>
        </div>
        <div>
          <strong>×{Math.max(1, summary.bestCombo)}</strong>
          <span>meilleur combo</span>
        </div>
      </div>

      {sent === "done" ? (
        <p className="runner__saved">Score enregistré ✔</p>
      ) : (
        <form className="runner__form" onSubmit={submit}>
          <label className="sr-only" htmlFor="arcade317-pseudo">
            Votre pseudo
          </label>
          <input
            id="arcade317-pseudo"
            value={pseudo}
            maxLength={20}
            placeholder="Votre pseudo"
            autoComplete="off"
            onChange={(event) => setPseudo(event.target.value)}
          />
          <button className="button button--primary" type="submit" disabled={!pseudo.trim() || sent === "sending"}>
            {sent === "sending" ? "Envoi…" : "Enregistrer mon score"}
          </button>
        </form>
      )}

      {board && board.length > 0 && (
        <ol className="runner__board" aria-label="Meilleurs scores">
          {board.map((row, i) => (
            <li key={`${row.pseudo}-${i}`}>
              <span>{i + 1}</span>
              {row.pseudo}
              <strong>{row.score}</strong>
            </li>
          ))}
        </ol>
      )}
      {local && <p className="runner__note">Le serveur des scores ne répond pas : le classement est gardé sur cet appareil.</p>}

      <div className="arcade317__modes">
        <button className="tf-start" type="button" onClick={onReplay}>
          Rejouer
          <Icon name="arrow" size={18} />
        </button>
        <button className="tf-start arcade317__duo" type="button" onClick={onMenu}>
          Menu
        </button>
      </div>
    </div>
  );
}
