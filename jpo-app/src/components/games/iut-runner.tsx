"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { launchConfetti } from "@/lib/confetti";
import { IutRunner, SUBJECTS, VIEW_H, VIEW_W, type GameSummary, type Input } from "./iut-runner-engine";
import { API_URL } from "@/lib/api";

/*
 * Jeu de plateforme « Les couloirs de l'IUT » : traverser le rez-de-chaussée,
 * le 1er et le 2e étage en ramassant les matières MMI, en sautant sur les bugs,
 * jusqu'à la salle 212 (jeux vidéo).
 */

type Screen = "intro" | "playing" | "paused" | "over";
type ScoreRow = { pseudo: string; score: number };

const API = `${API_URL}/jeu/scores`;
/** Identifiant du jeu côté back : chaque jeu a son propre classement */
const GAME_ID = "couloirs";
const KEYS_LEFT = new Set(["ArrowLeft", "q", "a"]);
const KEYS_RIGHT = new Set(["ArrowRight", "d"]);
const KEYS_JUMP = new Set(["ArrowUp", " ", "z", "w"]);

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

export function IutRunnerGame() {
  const root = useRef<HTMLDivElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<IutRunner | null>(null);
  const input = useRef<Input>({ left: false, right: false, jump: false });
  const screenRef = useRef<Screen>("intro");
  const [screen, setScreenState] = useState<Screen>("intro");
  const [summary, setSummary] = useState<GameSummary | null>(null);

  const setScreen = useCallback((next: Screen) => {
    screenRef.current = next;
    setScreenState(next);
  }, []);

  const resetInput = () => {
    input.current = { left: false, right: false, jump: false };
  };

  /* Boucle de jeu : pas de temps fixe de 1/60 s */
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    if (!game.current) game.current = new IutRunner();

    // La hauteur du monde visible reste fixe ; la largeur suit la forme du cadre
    let viewW = VIEW_W;
    const resize = () => {
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const scale = box.height / VIEW_H;
      viewW = Math.min(VIEW_W, Math.round(box.width / scale));
      el.width = Math.round(viewW * scale * ratio);
      el.height = Math.round(box.height * ratio);
      ctx.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
      if (game.current) game.current.viewW = viewW;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const STEP = 1000 / 60;

    const loop = (now: number) => {
      acc = Math.min(acc + (now - last), 250);
      last = now;
      const current = game.current;
      if (current) {
        while (acc >= STEP) {
          if (screenRef.current === "playing" || current.status !== "playing") current.step(input.current);
          acc -= STEP;
        }
        current.viewW = viewW;
        current.draw(ctx);
        if (screenRef.current === "playing" && current.status !== "playing") {
          const result = current.summary();
          setSummary(result);
          setScreen("over");
          resetInput();
          if (result.status === "won") launchConfetti();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onHidden = () => {
      if (document.hidden && screenRef.current === "playing") setScreen("paused");
    };
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [setScreen]);

  function start() {
    game.current = new IutRunner();
    resetInput();
    setSummary(null);
    setScreen("playing");
    wrapper.current?.focus();
  }

  function resume() {
    setScreen("playing");
    wrapper.current?.focus();
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>, down: boolean) {
    if (event.target instanceof HTMLElement && event.target.closest("input, button, form")) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (down && (key === "p" || key === "Escape") && (screenRef.current === "playing" || screenRef.current === "paused")) {
      event.preventDefault();
      if (screenRef.current === "playing") setScreen("paused");
      else resume();
      return;
    }
    if (screenRef.current !== "playing") {
      if (down && (key === "Enter" || key === " ") && screenRef.current === "intro") {
        event.preventDefault();
        start();
      }
      return;
    }
    let handled = true;
    if (KEYS_LEFT.has(key)) input.current.left = down;
    else if (KEYS_RIGHT.has(key)) input.current.right = down;
    else if (KEYS_JUMP.has(key)) input.current.jump = down;
    else handled = false;
    if (handled) event.preventDefault();
  }

  const touch = (control: keyof Input) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      input.current[control] = true;
    },
    onPointerUp: () => {
      input.current[control] = false;
    },
    onPointerCancel: () => {
      input.current[control] = false;
    },
  });

  return (
    <div className="runner" ref={root}>
      <div
        ref={wrapper}
        className="runner__stage"
        tabIndex={0}
        role="application"
        aria-roledescription="jeu"
        aria-label="Jeu de plateforme Les couloirs de l’IUT. Flèches ou Q et D pour avancer, espace ou flèche du haut pour sauter, P pour mettre en pause."
        onKeyDown={(event) => onKey(event, true)}
        onKeyUp={(event) => onKey(event, false)}
        onBlur={(event) => {
          if (!root.current?.contains(event.relatedTarget) && screenRef.current === "playing") {
            resetInput();
            setScreen("paused");
          }
        }}
      >
        <canvas ref={canvas} className="runner__canvas" aria-hidden="true" />

        {screen === "intro" && (
          <div className="runner__overlay runner__overlay--intro">
            <span className="runner__tag">Jeu de plateforme</span>
            <h3>Les couloirs de l’IUT</h3>
            <p>
              Traversez le rez-de-chaussée, le 1er et le 2e étage jusqu’à la <strong>salle 212</strong>, celle des jeux
              vidéo. Ramassez les matières MMI et sautez sur les bugs pour les corriger !
            </p>
            <ul className="runner__legend">
              {Object.values(SUBJECTS).map((subject) => (
                <li key={subject.label}>
                  <span style={{ background: subject.color }}>{subject.glyph}</span>
                  {subject.label}
                </li>
              ))}
            </ul>
            <button className="tf-start" type="button" onClick={start}>
              Jouer
              <Icon name="play" size={18} />
            </button>
            <p className="runner__keys">
              <kbd>←</kbd> <kbd>→</kbd> ou <kbd>Q</kbd> <kbd>D</kbd> pour avancer · <kbd>Espace</kbd> pour sauter ·{" "}
              <kbd>P</kbd> pause
            </p>
          </div>
        )}

        {screen === "paused" && (
          <div className="runner__overlay">
            <h3>Pause</h3>
            <button className="tf-start" type="button" onClick={resume}>
              Reprendre
              <Icon name="play" size={18} />
            </button>
          </div>
        )}

        {screen === "over" && summary && <EndScreen summary={summary} onReplay={start} />}
      </div>
      {screen === "playing" && (
        <div className="runner__touch" aria-hidden="true">
          <div>
            <button type="button" tabIndex={-1} {...touch("left")}>
              <Icon name="arrowLeft" size={26} />
            </button>
            <button type="button" tabIndex={-1} {...touch("right")}>
              <Icon name="arrow" size={26} />
            </button>
          </div>
          <button type="button" tabIndex={-1} className="runner__jump" {...touch("jump")}>
            <Icon name="arrowUp" size={28} />
          </button>
        </div>
      )}
    </div>
  );
}

/* ----- Écran de fin + classement ----- */
function EndScreen({ summary, onReplay }: { summary: GameSummary; onReplay: () => void }) {
  const [pseudo, setPseudo] = useState("");
  const [sent, setSent] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [board, setBoard] = useState<ScoreRow[] | null>(null);
  const [boardError, setBoardError] = useState(false);

  const loadBoard = useCallback(() => {
    fetch(`${API}?limite=5&jeu=${GAME_ID}`)
      .then(async (response) => {
        const payload: unknown = response.ok ? await response.json() : null;
        if (Array.isArray(payload) && payload.every(isScoreRow)) setBoard(payload);
        else setBoardError(true);
      })
      .catch(() => setBoardError(true));
  }, []);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = pseudo.trim();
    if (!name) return;
    setSent("sending");
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pseudo: name, score: summary.score, jeu: GAME_ID }),
      });
      if (!response.ok) throw new Error();
      setSent("done");
      setBoardError(false);
      loadBoard();
    } catch {
      setSent("error");
    }
  }

  const won = summary.status === "won";
  return (
    <div className="runner__overlay runner__overlay--end">
      <span className="runner__tag">{won ? "Salle 212 atteinte !" : "Game over"}</span>
      <h3>{won ? "Bienvenue en salle des jeux vidéo 🎮" : "Les bugs ont eu raison de vous…"}</h3>
      <div className="runner__stats">
        <div>
          <strong>{summary.score}</strong>
          <span>points</span>
        </div>
        <div>
          <strong>
            {summary.items}/{summary.totalItems}
          </strong>
          <span>matières</span>
        </div>
        <div>
          <strong>{summary.bugs}</strong>
          <span>bugs corrigés</span>
        </div>
        <div>
          <strong>{summary.seconds} s</strong>
          <span>temps</span>
        </div>
      </div>

      {sent === "done" ? (
        <p className="runner__saved">Score enregistré ✔</p>
      ) : (
        <form className="runner__form" onSubmit={submit}>
          <label className="sr-only" htmlFor="runner-pseudo">
            Votre pseudo
          </label>
          <input
            id="runner-pseudo"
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
      {sent === "error" && <p className="runner__note">Le classement n’est pas encore disponible : réessayez plus tard.</p>}

      {board && board.length > 0 ? (
        <ol className="runner__board" aria-label="Meilleurs scores">
          {board.map((row, i) => (
            <li key={`${row.pseudo}-${i}`}>
              <span>{i + 1}</span>
              {row.pseudo}
              <strong>{row.score}</strong>
            </li>
          ))}
        </ol>
      ) : (
        boardError && <p className="runner__note">Classement de la journée bientôt disponible.</p>
      )}

      <button className="tf-start" type="button" onClick={onReplay}>
        Rejouer
        <Icon name="arrow" size={18} />
      </button>
    </div>
  );
}
