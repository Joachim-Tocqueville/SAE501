"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Vidéo provisoire (JPO 2025, campus de Meaux), en attendant le contenu définitif.
 *
 * YouTube affiche ses commandes (pause, titre, suggestions) au démarrage, en pause et à la fin,
 * même avec « controls=0 ». On écoute donc le lecteur : la vidéo n'est visible que pendant
 * qu'elle joue. Le reste du temps, on voit la photo de l'IUT placée derrière.
 */
const VIDEO_ID = "OU2niH-FJI4";
const PLAYER_ORIGIN = "https://www.youtube-nocookie.com";
const VIDEO_SRC =
  `${PLAYER_ORIGIN}/embed/${VIDEO_ID}` +
  `?autoplay=1&mute=1&controls=0&playsinline=1&disablekb=1&fs=0&rel=0&iv_load_policy=3&enablejsapi=1`;

const PLAYING = 1;
/** Temps laissé à YouTube pour masquer son titre et ses boutons après le démarrage */
const REVEAL_DELAY = 4000;
/** On revient au début avant la fin, pour ne jamais voir l'écran de suggestions */
const END_MARGIN = 2;

export function HeroVideo() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let playing = false;
    let duration = 0;
    let revealTimer: number | undefined;

    const send = (message: object) =>
      frame.current?.contentWindow?.postMessage(JSON.stringify(message), PLAYER_ORIGIN);
    const command = (func: string, args: unknown[] = []) => send({ event: "command", func, args });

    // Le lecteur ne répond qu'une fois chargé : on se présente jusqu'à sa première réponse
    const handshake = window.setInterval(() => send({ event: "listening", id: "hero" }), 500);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== PLAYER_ORIGIN || event.source !== frame.current?.contentWindow) return;
      window.clearInterval(handshake);

      let info: { playerState?: number; currentTime?: number; duration?: number } | null = null;
      try {
        info = JSON.parse(event.data).info;
      } catch {
        return;
      }
      if (!info || typeof info !== "object") return;

      if (info.duration) duration = info.duration;
      if (info.currentTime && duration && info.currentTime > duration - END_MARGIN) command("seekTo", [0, true]);

      if (info.playerState === undefined) return;
      const nowPlaying = info.playerState === PLAYING;
      if (nowPlaying === playing) return;
      playing = nowPlaying;
      window.clearTimeout(revealTimer);
      if (playing) {
        revealTimer = window.setTimeout(() => setVisible(true), REVEAL_DELAY);
      } else {
        setVisible(false);
      }
    };

    // Certains navigateurs mettent la vidéo en pause quand on change d'onglet
    const onVisibilityChange = () => {
      if (!document.hidden) command("playVideo");
    };

    window.addEventListener("message", onMessage);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(handshake);
      window.clearTimeout(revealTimer);
      window.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <iframe
      ref={frame}
      className={`hero-bg__video${visible ? " hero-bg__video--visible" : ""}`}
      src={VIDEO_SRC}
      title="Vidéo de fond : l’IUT de Meaux"
      allow="autoplay; encrypted-media"
      referrerPolicy="strict-origin-when-cross-origin"
      tabIndex={-1}
    />
  );
}
