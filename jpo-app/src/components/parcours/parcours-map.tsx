"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { formatEventTime } from "@/lib/event-format";
import { useAuthenticatedEvents } from "@/lib/use-authenticated-events";
import {
  FLOORS,
  GEOMETRY,
  ROOMS,
  START,
  START_NODE,
  STAIR_NAMES,
  findPath,
  floorLabel,
  matchRoom,
  roomDoor,
  NODES,
  type Floor,
  type PlanNode,
  type Point,
  type Room,
} from "./building-plan";

/*
 * Parcours animé d'un visiteur dans l'IUT : il part de l'entrée et rejoint, dans l'ordre
 * des horaires, les salles des ateliers choisis. Le plan change d'étage quand il prend un escalier.
 */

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

/** Cadre de chaque étage, zoomé sur le bâtiment, au même format pour que la carte ne change pas de taille */
const ASPECT = 0.75;
function frameOf(floor: Floor) {
  const box = GEOMETRY[floor].viewBox;
  const width = Math.max(box.width, box.height / ASPECT);
  const height = width * ASPECT;
  return { x: box.x - (width - box.width) / 2, y: box.y - (height - box.height) / 2, width, height };
}

/** Taille du nom d'une salle pour qu'il tienne dans sa case (sur une ou deux lignes) */
function labelOf(room: Room, u: number) {
  const base = 14 * u;
  const w = room.box.width - 10;
  const h = room.box.height - 8;
  const char = 0.58;
  const one = Math.min(base, w / (room.short.length * char), h / 1.2);
  const words = room.short.split(" ");
  if (words.length > 1 && one < base * 0.8) {
    const longest = Math.max(...words.map((word) => word.length));
    const two = Math.min(base, w / (longest * char), h / 2.4);
    if (two > one) return { lines: words.length > 2 ? [words[0], words.slice(1).join(" ")] : words, size: two };
  }
  return { lines: [room.short], size: one };
}

type Item =
  | { kind: "walk"; leg: number; floor: Floor; points: Point[]; length: number; start: number; duration: number }
  | { kind: "stairs"; leg: number; from: Floor; to: Floor; stair: string; at: Point; start: number; duration: number }
  | { kind: "arrive"; leg: number; room: Room; start: number; duration: number };

type Leg = { stop: Stop; room: Room; directions: string[] };
type WithoutStart<T> = T extends unknown ? Omit<T, "start"> : never;

const SPEED = 560; // unités du plan par seconde
const STAIR_TIME = 0.75; // secondes par étage
const ARRIVE_TIME = 1.4;

const lengthOf = (points: Point[]) =>
  points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);

/** Les points d'une ligne jusqu'à une distance donnée (pour dessiner le chemin parcouru) */
function partial(points: Point[], distance: number): Point[] {
  const out: Point[] = [points[0]];
  let left = distance;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const step = Math.hypot(b.x - a.x, b.y - a.y);
    if (left >= step) {
      out.push(b);
      left -= step;
    } else {
      const k = step === 0 ? 0 : left / step;
      out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
      break;
    }
  }
  return out;
}

const toPoints = (points: Point[]) => points.map((p) => `${p.x},${p.y}`).join(" ");

const roomCenter = (room: Room): Point => ({
  x: room.box.x + room.box.width / 2,
  y: room.box.y + room.box.height / 2,
});

/** Découpe le chemin en marches (même étage) et en escaliers, et rédige les indications */
function buildTimeline(stops: Stop[]) {
  const legs: Leg[] = [];
  const items: Item[] = [];
  let time = 0;
  let from = START_NODE;
  let fromLabel = START.label;

  const push = (item: WithoutStart<Item>) => {
    items.push({ ...item, start: time } as Item);
    time += item.duration;
  };

  for (const stop of stops) {
    if (!stop.room) continue;
    const room = stop.room;
    const leg = legs.length;
    const path = findPath(from, roomDoor(room));
    const directions: string[] = [];

    if (path.length <= 1) {
      directions.push(`Vous êtes déjà sur place : restez dans la salle.`);
    } else {
      directions.push(`Depuis ${fromLabel}, suivez le couloir.`);
      let run: PlanNode[] = [path[0]];
      for (let i = 1; i < path.length; i++) {
        const prev = path[i - 1];
        const node = path[i];
        if (node.floor === prev.floor) {
          run.push(node);
          continue;
        }
        // Changement d'étage : on termine la marche puis on regroupe les étages montés d'un coup
        if (run.length > 1) {
          const points = run.map(({ x, y }) => ({ x, y }));
          push({ kind: "walk", leg, floor: run[0].floor, points, length: lengthOf(points), duration: Math.max(lengthOf(points) / SPEED, 0.3) });
          // Marche entre deux escaliers (ex. traverser le 2e étage pour passer dans le bâtiment B)
          if (run[0].stair && prev.stair && prev.stair !== run[0].stair) {
            directions.push(`Au ${floorLabel(prev.floor).toLowerCase()}, suivez le couloir jusqu’à ${STAIR_NAMES[prev.stair]}.`);
          }
        }
        let j = i;
        while (j + 1 < path.length && path[j + 1].floor !== path[j].floor && path[j + 1].stair === node.stair) j++;
        const target = path[j];
        const stair = node.stair ? STAIR_NAMES[node.stair] : "l’escalier";
        const floors = Math.abs(target.floor - prev.floor);
        push({ kind: "stairs", leg, from: prev.floor, to: target.floor, stair, at: { x: node.x, y: node.y }, duration: STAIR_TIME * floors + 0.4 });
        directions.push(
          `${target.floor > prev.floor ? "Montez" : "Descendez"} par ${stair} jusqu’au ${floorLabel(target.floor).toLowerCase()}.`,
        );
        run = [target];
        i = j;
      }
      // Dernière marche : jusqu'à la porte puis à l'intérieur de la salle
      const points = [...run.map(({ x, y }) => ({ x, y })), roomCenter(room)];
      push({ kind: "walk", leg, floor: room.floor, points, length: lengthOf(points), duration: Math.max(lengthOf(points) / SPEED, 0.3) });
      directions.push(`Entrez dans la salle : ${room.name}.`);
    }
    push({ kind: "arrive", leg, room, duration: ARRIVE_TIME });
    legs.push({ stop, room, directions });
    from = roomDoor(room);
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

  // Ateliers retirés du parcours par le visiteur (tous sont pris par défaut)
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const chosen = useMemo(() => stops.filter((stop) => stop.room && !removed.has(stop.id)), [stops, removed]);
  const { legs, items, total } = useMemo(() => buildTimeline(chosen), [chosen]);

  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [viewFloor, setViewFloor] = useState<Floor | null>(null);
  const frame = useRef<number | null>(null);
  const timeRef = useRef(0);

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
  let followFloor: Floor = START.floor;
  if (current?.kind === "walk") followFloor = current.floor;
  else if (current?.kind === "stairs") followFloor = local < 0.5 ? current.from : current.to;
  else if (current?.kind === "arrive") followFloor = current.room.floor;
  if (!started) followFloor = START.floor;
  const floor = viewFloor ?? followFloor;
  const geometry = GEOMETRY[floor];
  const VIEW = frameOf(floor);
  // Échelle des pictos (visiteur, pastilles, entrée) : même taille à l'écran sur tous les étages
  const U = VIEW.width / 1000;

  // Position du visiteur
  let marker: Point | null = null;
  if (current?.kind === "walk") {
    const pts = partial(current.points, current.length * local);
    marker = pts[pts.length - 1];
  } else if (current?.kind === "stairs") {
    marker = current.at;
  } else if (current?.kind === "arrive") {
    marker = roomCenter(current.room);
  }
  if (!started) marker = NODES.get(START_NODE) ?? null;
  const markerVisible = marker && floor === followFloor;

  const currentLeg = current && started ? current.leg : -1;
  const usedFloors = new Set<Floor>([START.floor, ...legs.map((leg) => leg.room.floor)]);
  items.forEach((item) => item.kind === "stairs" && usedFloors.add(item.to));

  // Ordre des salles à visiter, pour les numéros sur le plan
  const order = new Map<string, number[]>();
  legs.forEach((leg, i) => order.set(leg.room.id, [...(order.get(leg.room.id) ?? []), i + 1]));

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
            const legStart = items.find((item) => item.leg === legIndex)?.start ?? 0;
            const legEnd = items.filter((item) => item.leg === legIndex).reduce((end, item) => item.start + item.duration, 0);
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
                    <button type="button" className="parcours-stop__play" onClick={() => playFrom(legStart, legEnd)}>
                      <Icon name="play" size={12} />
                      Voir ce trajet
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* Plan animé */}
      <div className="parcours__stage">
        <div className="parcours__toolbar">
          <div className="parcours__floors" role="group" aria-label="Choisir l’étage affiché">
            {FLOORS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`parcours__floor${floor === f.id ? " is-active" : ""}${usedFloors.has(f.id) ? " is-used" : ""}`}
                aria-pressed={floor === f.id}
                onClick={() => {
                  setViewFloor(f.id);
                  setPlaying(false);
                }}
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
              disabled={legs.length === 0}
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
          <svg
            viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
            role="img"
            aria-label={`Plan de l’IUT, ${floorLabel(floor).toLowerCase()}`}
          >
            <defs>
              <pattern id="parcours-grid" width={20 * U} height={20 * U} patternUnits="userSpaceOnUse">
                <path d={`M${20 * U} 0H0V${20 * U}`} fill="none" stroke="#ebe9f5" strokeWidth={U} />
              </pattern>
              <pattern id="parcours-hatch" width={9 * U} height={9 * U} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <path d={`M0 0V${9 * U}`} stroke="#d8d6e8" strokeWidth={2.5 * U} />
              </pattern>
            </defs>
            <rect x={VIEW.x} y={VIEW.y} width={VIEW.width} height={VIEW.height} fill="url(#parcours-grid)" />

            {/* Bâtiment, relevé sur les plans d'évacuation */}
            <g key={floor} className="parcours-floor">
              {geometry.outlines.map((d) => (
                <path key={d} d={d} className="plan-outline" />
              ))}
              {geometry.walls.map((d) => (
                <path key={d} d={d} className="plan-wall" />
              ))}
              {geometry.voids.map((zone) => (
                <path key={zone.d} d={zone.d} className="plan-void" fill="url(#parcours-hatch)" />
              ))}

              {/* Couloirs */}
              {geometry.corridors.map((line, i) => (
                <polyline key={i} points={toPoints(line)} className="plan-corridor" strokeWidth={30} />
              ))}

              {/* Cloisons */}
              {geometry.partitions.map(([x1, y1, x2, y2]) => (
                <line key={`${x1}-${y1}-${x2}-${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} className="plan-partition" />
              ))}
              {geometry.walls.map((d) => (
                <path key={`contour-${d}`} d={d} className="plan-wall-line" />
              ))}
              {geometry.voids.map((zone) =>
                zone.label ? (
                  <text key={`t${zone.d}`} x={zone.at.x} y={zone.at.y} textAnchor="middle" dominantBaseline="middle" className="plan-note">
                    {zone.label}
                  </text>
                ) : null,
              )}

              {/* Salles des ateliers */}
              {ROOMS.filter((room) => room.floor === floor).map((room) => {
                const numbers = order.get(room.id);
                const isTarget = current?.kind === "arrive" && current.room.id === room.id && started;
                const { lines, size } = labelOf(room, U);
                const cx = room.box.x + room.box.width / 2;
                const cy = room.box.y + room.box.height / 2;
                return (
                  <g key={room.id} className={`plan-room${numbers ? " is-stop" : ""}${isTarget ? " is-target" : ""}`}>
                    <title>{room.name}</title>
                    {room.path ? (
                      <path d={room.path} />
                    ) : (
                      <rect x={room.box.x + 3} y={room.box.y + 3} width={room.box.width - 6} height={room.box.height - 6} rx={3 * U} />
                    )}
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" style={{ fontSize: size }}>
                      {lines.map((line, i) => (
                        <tspan key={line} x={cx} dy={i === 0 ? `${-(lines.length - 1) * 0.55}em` : "1.1em"}>
                          {line}
                        </tspan>
                      ))}
                    </text>
                    {numbers && (
                      <g transform={`translate(${room.box.x + room.box.width - 4} ${room.box.y + 4}) scale(${U})`}>
                        <circle r="11" className="plan-room__badge" />
                        <text y="4" textAnchor="middle" className="plan-room__badge-text">
                          {numbers.join(",")}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Rotondes sans fonction particulière */}
              {geometry.rounds.map((round) => (
                <circle key={`r-${round.cx}`} cx={round.cx} cy={round.cy} r={round.r} className="plan-round" />
              ))}

$1
              {geometry.toilets.map((box) => (
                <g key={`wc-${box.x}-${box.y}`} className="plan-toilets plan-toilets--box">
                  <title>Toilettes</title>
                  <rect {...box} rx={2 * U} />
                  <text x={box.x + box.width / 2} y={box.y + box.height / 2} textAnchor="middle" dominantBaseline="middle">
                    WC
                  </text>
                </g>
              ))}

$1
              {geometry.wc && (
                <g className="plan-toilets">
                  <title>Toilettes</title>
                  <circle cx={geometry.wc.cx} cy={geometry.wc.cy} r={geometry.wc.r} />
                  <text x={geometry.wc.cx} y={geometry.wc.cy} textAnchor="middle" dominantBaseline="middle">
                    WC
                  </text>
                </g>
              )}

              {/* Escaliers : marches dans le sens de la longueur */}
              {geometry.stairs.map((stair) => {
                const { x, y, width, height } = stair.box;
                const vertical = height > width;
                const steps = Math.max(3, Math.round((vertical ? height : width) / 12));
                return (
                  <g key={stair.id} className="plan-stairs">
                    <title>{STAIR_NAMES[stair.id]}</title>
                    <rect x={x} y={y} width={width} height={height} />
                    {Array.from({ length: steps - 1 }, (_, i) => {
                      const k = (i + 1) / steps;
                      return vertical ? (
                        <line key={i} x1={x} x2={x + width} y1={y + height * k} y2={y + height * k} />
                      ) : (
                        <line key={i} x1={x + width * k} x2={x + width * k} y1={y} y2={y + height} />
                      );
                    })}
                  </g>
                );
              })}

              {/* Ascenseurs */}
              {geometry.lifts.map((lift) => (
                <g key={`${lift.x}-${lift.y}`} className="plan-lift" transform={`translate(${lift.x} ${lift.y}) scale(${U})`}>
                  <title>Ascenseur</title>
                  <rect x="-8" y="-8" width="16" height="16" rx="2" />
                  <path d="M-4 -1 L0 -5 L4 -1 M-4 2 L0 6 L4 2" />
                </g>
              ))}

              {/* Entrée */}
              {floor === START.floor && (
                <g className="plan-entrance" transform={`translate(${START.x} ${START.y}) scale(${U})`}>
                  <circle r="8" />
                  <text x="13" y="5">
                    Entrée
                  </text>
                </g>
              )}

              {/* Trajets : tout le parcours en pointillés, le chemin déjà fait en couleur */}
              {items.map((item, i) =>
                item.kind === "walk" && item.floor === floor ? (
                  <polyline key={`all-${i}`} points={toPoints(item.points)} className="plan-route" />
                ) : null,
              )}
              {started &&
                items.map((item, i) => {
                  if (item.kind !== "walk" || item.floor !== floor || item.start > time) return null;
                  const progress = Math.min((time - item.start) / item.duration, 1);
                  const isCurrentLeg = item.leg === currentLeg;
                  return (
                    <polyline
                      key={`done-${i}`}
                      points={toPoints(partial(item.points, item.length * progress))}
                      className={`plan-route-done${isCurrentLeg ? "" : " is-past"}`}
                    />
                  );
                })}

              {/* Le visiteur */}
              {markerVisible && marker && (
                <g className={`plan-visitor${playing ? " is-moving" : ""}`} transform={`translate(${marker.x} ${marker.y}) scale(${U})`}>
                  <circle r="22" className="plan-visitor__pulse" />
                  <circle r="13" className="plan-visitor__dot" />
                  <circle r="4.5" cy="-3" className="plan-visitor__head" />
                  <path d="M-6 7 Q0 0 6 7" className="plan-visitor__body" />
                </g>
              )}
            </g>
          </svg>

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
          <span className="parcours__legend-done" /> Déjà parcouru
          <span className="parcours__legend-stairs" /> Escaliers
          <em>Redessiné d’après les plans d’évacuation de l’IUT.</em>
        </p>
      </div>
    </div>
  );
}
