"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Icon } from "@/components/ui/icon";
import { formatEventTime } from "@/lib/event-format";
import { useAuthenticatedEvents } from "@/lib/use-authenticated-events";
import { FLOORS, floorLabel, matchRoom, type Floor, type Room } from "./building-plan";
import { NAV_ROOMS, NAV_START, along, lengthOf, loadNav, route, stairName, type Nav, type NavPoint, type XZ } from "./nav-3d";
import type { Plan3DHighlight, Plan3DRoute, Plan3DWalker } from "./plan-3d";

/*
 * Parcours animé d'un visiteur dans la maquette 3D de l'IUT : un petit bonhomme part de l'entrée et
 * rejoint, dans l'ordre des horaires, les salles des ateliers choisis, en prenant les vrais escaliers.
 */

// three.js n'est chargé que dans le navigateur (WebGL), dans un morceau séparé
const Plan3D = dynamic(() => import("./plan-3d").then((m) => m.Plan3D), {
  ssr: false,
  loading: () => (
    <div className="plan3d">
      <div className="plan3d__status" role="status">
        <span className="plan3d__spinner" aria-hidden="true" />
        Chargement de la maquette…
      </div>
    </div>
  ),
});

type Stop = { id: string; title: string; time: string; lieu: string | null; room: Room | null };

// Exemple affiché tant que le visiteur n'est pas connecté (les événements réels demandent un compte)
const EXAMPLE_STOPS: Stop[] = [
  { id: "ex-1", title: "Présentation du BUT MMI", time: "10:00", lieu: "Amphithéâtre Luxembourg" },
  { id: "ex-2", title: "Atelier développement web", time: "11:00", lieu: "Salle 311" },
  { id: "ex-3", title: "Tournage sur fond vert", time: "13:30", lieu: "Studio fond vert" },
  { id: "ex-4", title: "Découverte de la bibliothèque", time: "14:30", lieu: "Bibliothèque" },
  { id: "ex-6", title: "Salle jeux vidéo", time: "15:00", lieu: "Salle 212" },
  { id: "ex-5", title: "Questions sur l’inscription", time: "15:30", lieu: "Scolarité" },
].map((stop) => ({ ...stop, room: matchRoom(stop.lieu) }));

type Item =
  | { kind: "walk"; leg: number; floor: Floor; points: XZ[]; length: number; start: number; duration: number }
  | { kind: "stairs"; leg: number; from: Floor; to: Floor; stair: string; a: XZ; b: XZ; start: number; duration: number }
  | { kind: "arrive"; leg: number; room: Room; at: NavPoint; start: number; duration: number };

type Leg = { stop: Stop; room: Room; directions: string[] };
type WithoutStart<T> = T extends unknown ? Omit<T, "start"> : never;

const SPEED = 12; // mètres par seconde (le bonhomme est pressé)
const STAIR_TIME = 0.9; // secondes par étage
const ARRIVE_TIME = 1.4;
const ENTRANCE = "l’entrée";

/** Découpe chaque trajet en marches et en escaliers, et rédige les indications */
function buildTimeline(stops: Stop[], nav: Nav) {
  const legs: Leg[] = [];
  const items: Item[] = [];
  let time = 0;
  let from: NavPoint = NAV_START;
  let fromLabel = ENTRANCE;

  const push = (item: WithoutStart<Item>) => {
    items.push({ ...item, start: time } as Item);
    time += item.duration;
  };

  for (const stop of stops) {
    if (!stop.room) continue;
    const room = stop.room;
    const target = NAV_ROOMS[room.id];
    const leg = legs.length;
    if (!target) {
      legs.push({ stop, room, directions: ["Cette salle n’est pas encore placée sur la maquette."] });
      continue;
    }
    const steps = route(nav, from, target);
    const directions: string[] = [];

    if (steps.length === 0) {
      directions.push(
        from.floor === target.floor && Math.hypot(from.x - target.x, from.z - target.z) < 1
          ? "Vous êtes déjà sur place : restez dans la salle."
          : "Itinéraire introuvable sur la maquette : demandez à l’accueil.",
      );
    } else {
      directions.push(`Depuis ${fromLabel}, suivez le couloir.`);
      steps.forEach((step, i) => {
        if (step.kind === "walk") {
          const length = lengthOf(step.points);
          push({ kind: "walk", leg, floor: step.floor, points: step.points, length, duration: Math.max(length / SPEED, 0.3) });
          // Marche entre deux escaliers différents (ex. traverser le 2e étage pour passer dans le bâtiment B)
          const before = steps[i - 1];
          const after = steps[i + 1];
          if (before?.kind === "stairs" && after?.kind === "stairs" && before.stair !== after.stair) {
            directions.push(`Au ${floorLabel(step.floor).toLowerCase()}, suivez le couloir jusqu’à ${stairName(after.stair)}.`);
          }
        } else {
          const name = stairName(step.stair);
          push({
            kind: "stairs",
            leg,
            from: step.from,
            to: step.to,
            stair: name,
            a: step.start,
            b: step.end,
            duration: STAIR_TIME * Math.abs(step.to - step.from) + 0.4,
          });
          directions.push(`${step.to > step.from ? "Montez" : "Descendez"} par ${name} jusqu’au ${floorLabel(step.to).toLowerCase()}.`);
        }
      });
      directions.push(`Entrez dans la salle : ${room.name}.`);
    }
    push({ kind: "arrive", leg, room, at: target, duration: ARRIVE_TIME });
    legs.push({ stop, room, directions });
    from = target;
    fromLabel = room.phrase;
  }
  return { legs, items, total: time };
}

/** Où en est le visiteur à l'instant t ? */
function stateAt(items: Item[], t: number) {
  const index = items.findIndex((item) => t < item.start + item.duration);
  const current = index === -1 ? items[items.length - 1] : items[index];
  const local = current ? Math.min(Math.max((t - current.start) / current.duration, 0), 1) : 1;
  return { current, local, done: index === -1 };
}

export function ParcoursMap() {
  const result = useAuthenticatedEvents();
  const isExample = result.status !== "ready" || result.events.length === 0;

  const stops: Stop[] = useMemo(() => {
    if (isExample || result.status !== "ready") return EXAMPLE_STOPS;
    return [...result.events]
      .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut))
      .map((event) => ({
        id: String(event.id),
        title: event.titre,
        time: formatEventTime(event.dateDebut),
        lieu: event.lieu,
        room: matchRoom(event.lieu),
      }));
  }, [isExample, result]);

  // Grille de déplacement de la maquette (chargée une fois)
  const [nav, setNav] = useState<Nav | null>(null);
  const [navFailed, setNavFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    loadNav()
      .then((loaded) => alive && setNav(loaded))
      .catch(() => alive && setNavFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  // Ateliers retirés du parcours par le visiteur (tous sont pris par défaut)
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const chosen = useMemo(() => stops.filter((stop) => stop.room && !removed.has(stop.id)), [stops, removed]);
  const { legs, items, total } = useMemo(() => {
    if (nav) return buildTimeline(chosen, nav);
    const waiting = navFailed ? "L’itinéraire n’a pas pu être calculé." : "Calcul de l’itinéraire…";
    return { legs: chosen.map((stop) => ({ stop, room: stop.room!, directions: [waiting] })), items: [] as Item[], total: 0 };
  }, [chosen, nav, navFailed]);

  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [viewFloor, setViewFloor] = useState<Floor | null>(null);
  const frame = useRef<number | null>(null);
  const timeRef = useRef(0);

  const selectFloor = useCallback((id: number) => {
    setViewFloor(id as Floor);
    setPlaying(false);
  }, []);

  // Avance (ou recule) le visiteur à l'instant t du parcours
  const seek = (t: number) => {
    timeRef.current = t;
    setTime(t);
  };

  // Boucle d'animation
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = ((now - last) / 1000) * speed;
      last = now;
      const next = Math.min(timeRef.current + delta, total);
      timeRef.current = next;
      setTime(next);
      if (next >= total) {
        setPlaying(false);
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [playing, speed, total]);

  const reduceMotion = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const playFrom = (start: number, end = total) => {
    setViewFloor(null);
    if (reduceMotion()) {
      seek(end);
      setPlaying(false);
      return;
    }
    seek(start >= total ? 0 : start);
    setPlaying(true);
  };

  const toggleStop = (id: string) => {
    setRemoved((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    seek(0);
    setPlaying(false);
  };

  const { current, local, done } = stateAt(items, time);
  const started = time > 0;

  // Étage affiché : celui du visiteur, sauf si on en a choisi un à la main
  let followFloor: Floor = NAV_START.floor;
  if (current?.kind === "walk") followFloor = current.floor;
  else if (current?.kind === "stairs") followFloor = local < 0.5 ? current.from : current.to;
  else if (current?.kind === "arrive") followFloor = current.at.floor;
  if (!started) followFloor = NAV_START.floor;
  const floor = viewFloor ?? followFloor;

  // Le bonhomme : position, étage (ou entre deux étages dans l'escalier) et direction
  let walker: Plan3DWalker = { x: NAV_START.x, z: NAV_START.z, from: NAV_START.floor, to: NAV_START.floor, t: 0, heading: -Math.PI / 2, moving: false };
  if (started && current?.kind === "walk") {
    const { at, heading } = along(current.points, current.length * local);
    walker = { ...at, from: current.floor, to: current.floor, t: 0, heading, moving: playing && local < 1 };
  } else if (started && current?.kind === "stairs") {
    walker = {
      x: current.a.x + (current.b.x - current.a.x) * local,
      z: current.a.z + (current.b.z - current.a.z) * local,
      from: current.from,
      to: current.to,
      t: local,
      heading: Math.atan2(current.b.x - current.a.x, current.b.z - current.a.z),
      moving: playing,
    };
  } else if (started && current?.kind === "arrive") {
    const previous = items[items.indexOf(current) - 1];
    const end = previous?.kind === "walk" ? along(previous.points, previous.length) : null;
    walker = { x: current.at.x, z: current.at.z, from: current.at.floor, to: current.at.floor, t: 0, heading: end?.heading ?? 0, moving: false };
  }

  const currentLeg = current && started ? current.leg : -1;
  const usedFloors = new Set<Floor>([NAV_START.floor, ...legs.map((leg) => leg.room.floor)]);
  items.forEach((item) => item.kind === "stairs" && usedFloors.add(item.to));

  // Trajets dessinés sur la maquette, et salles du parcours à repérer
  const routes3d: Plan3DRoute[] = useMemo(
    () => items.flatMap((item) => (item.kind === "walk" ? [{ floor: item.floor, leg: item.leg, points: item.points }] : [])),
    [items],
  );
  const highlights3d = useMemo(() => {
    const byRoom = new Map<string, Plan3DHighlight>();
    legs.forEach((leg, i) => {
      const entry = byRoom.get(leg.room.id) ?? { name: leg.room.short, numbers: [] };
      entry.numbers.push(i + 1);
      byRoom.set(leg.room.id, entry);
    });
    return [...byRoom.values()];
  }, [legs]);

  const stairsItem = current?.kind === "stairs" && started && !done ? current : null;
  const stairsFloor = stairsItem
    ? Math.round(stairsItem.from + (stairsItem.to - stairsItem.from) * local)
    : null;

  return (
    <div className="parcours">
      {/* Colonne de gauche : ateliers choisis et indications */}
      <div className="parcours__panel">
        {isExample && (
          <p className="parcours__notice">
            <Icon name="info" size={15} />
            Exemple de parcours. Connectez-vous pour composer le vôtre avec le vrai programme.
          </p>
        )}

        <ol className="parcours__stops">
          {stops.map((stop) => {
            const legIndex = legs.findIndex((leg) => leg.stop.id === stop.id);
            const leg = legs[legIndex];
            const active = legIndex !== -1 && legIndex === currentLeg;
            const legItems = items.filter((item) => item.leg === legIndex);
            const legStart = legItems[0]?.start ?? 0;
            const legEnd = legItems.reduce((end, item) => item.start + item.duration, 0);
            return (
              <li key={stop.id} className={`parcours-stop${active ? " is-active" : ""}${!stop.room ? " is-unknown" : ""}`}>
                <label className="parcours-stop__head">
                  <input
                    type="checkbox"
                    checked={Boolean(stop.room) && !removed.has(stop.id)}
                    disabled={!stop.room}
                    onChange={() => toggleStop(stop.id)}
                  />
                  <span className="parcours-stop__number" aria-hidden="true">
                    {legIndex === -1 ? "–" : legIndex + 1}
                  </span>
                  <span className="parcours-stop__text">
                    <span className="parcours-stop__time">{stop.time}</span>
                    <strong>{stop.title}</strong>
                    <span className="parcours-stop__room">
                      <Icon name="pin" size={12} />
                      {stop.room
                        ? `${stop.room.name} · ${floorLabel(stop.room.floor)}`
                        : `${stop.lieu ?? "Lieu à préciser"} (pas encore placé sur le plan)`}
                    </span>
                  </span>
                </label>
                {leg && (
                  <div className="parcours-stop__directions">
                    <ul>
                      {leg.directions.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                    {legItems.length > 0 && (
                      <button type="button" className="parcours-stop__play" onClick={() => playFrom(legStart, legEnd)}>
                        <Icon name="play" size={12} />
                        Voir ce trajet
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* Maquette 3D animée */}
      <div className="parcours__stage">
        <div className="parcours__toolbar">
          <div className="parcours__floors" role="group" aria-label="Choisir l’étage affiché">
            {FLOORS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`parcours__floor${floor === f.id ? " is-active" : ""}${usedFloors.has(f.id) ? " is-used" : ""}`}
                aria-pressed={floor === f.id}
                onClick={() => selectFloor(f.id)}
              >
                {f.short}
              </button>
            ))}
          </div>
          <div className="parcours__controls">
            <button
              type="button"
              className="button button--primary button--small"
              onClick={() => (playing ? setPlaying(false) : playFrom(done ? 0 : time))}
              disabled={items.length === 0}
            >
              <Icon name={playing ? "pause" : "play"} size={13} />
              {playing ? "Pause" : done && started ? "Rejouer" : started ? "Reprendre" : "Lancer le parcours"}
            </button>
            <button
              type="button"
              className="parcours__speed"
              onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              aria-label={`Vitesse : ×${speed}`}
            >
              ×{speed}
            </button>
          </div>
        </div>

        <div className="parcours__map">
          <Plan3D
            floor={floor}
            highlights={highlights3d}
            onSelectFloor={selectFloor}
            walker={walker}
            routes={routes3d}
            activeLeg={currentLeg}
          />

          {/* Changement d'étage */}
          {stairsItem && stairsFloor !== null && (
            <div className="parcours__stairs" role="status">
              <span className="parcours__stairs-arrow">{stairsItem.to > stairsItem.from ? "↑" : "↓"}</span>
              <div>
                <strong>{FLOORS[stairsFloor].label}</strong>
                <span>Par {stairsItem.stair}</span>
              </div>
            </div>
          )}

          {/* Arrivée dans une salle */}
          {current?.kind === "arrive" && started && (
            <div className="parcours__arrival" role="status" key={current.leg}>
              <span>Étape {current.leg + 1}</span>
              <strong>{legs[current.leg]?.stop.title}</strong>
              <small>{current.room.name}</small>
            </div>
          )}

          <span className="parcours__floor-label">{floorLabel(floor)}</span>
        </div>

        <div className="parcours__progress" aria-hidden="true">
          <span style={{ width: `${total ? (time / total) * 100 : 0}%` }} />
        </div>
        <p className="parcours__legend">
          <span className="parcours__legend-route" /> Trajet prévu
          <span className="parcours__legend-done" /> Trajet en cours
          <span className="parcours__legend-stairs" /> Escaliers
          <em>Maquette tirée du modèle 3D de l’IUT.</em>
        </p>
      </div>
    </div>
  );
}
