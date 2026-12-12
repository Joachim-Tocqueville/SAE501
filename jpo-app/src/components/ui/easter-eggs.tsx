"use client";

import { useEffect, useState } from "react";
import { launchConfetti } from "@/lib/confetti";

/*
 * Surprises cachées sur tout le site :
 *  - le code Konami (↑ ↑ ↓ ↓ ← → ← → B A) lance des confettis aux couleurs MMI ;
 *  - 5 clics rapides sur le logo passent le site en « mode rétro » pendant quelques secondes ;
 *  - un petit message attend les curieux dans la console du navigateur.
 */

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const RETRO_DURATION = 8000;

export function EasterEggs() {
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    console.log(
      "%cmmi%c  Tu lis la console ? Tu as clairement ta place en BUT MMI 👀\nIndice : essaie le code Konami sur le site.",
      "background:#2f2a85;color:#fff;font-weight:700;font-size:16px;padding:4px 10px;border-radius:6px",
      "color:#00a19a;font-weight:600",
    );

    let toastTimer: number | undefined;
    const showToast = (message: string) => {
      setToast(message);
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setToast(null), 4500);
    };

    // Code Konami
    let progress = 0;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("input, textarea, select, [contenteditable='true']")) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      progress = key === KONAMI[progress] ? progress + 1 : key === KONAMI[0] ? 1 : 0;
      if (progress === KONAMI.length) {
        progress = 0;
        launchConfetti();
        showToast("🎉 Code Konami activé ! Vous avez l’âme d’un·e vrai·e MMI.");
      }
    };

    // 5 clics rapides sur le logo
    let clicks: number[] = [];
    let retroTimer: number | undefined;
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest(".brand")) return;
      const now = Date.now();
      clicks = [...clicks.filter((time) => now - time < 2000), now];
      if (clicks.length < 5) return;
      clicks = [];
      document.documentElement.classList.add("is-retro");
      showToast("👾 Mode rétro activé : bienvenue sur le web des années 90 !");
      window.clearTimeout(retroTimer);
      retroTimer = window.setTimeout(() => document.documentElement.classList.remove("is-retro"), RETRO_DURATION);
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      window.clearTimeout(toastTimer);
      window.clearTimeout(retroTimer);
      document.documentElement.classList.remove("is-retro");
    };
  }, []);

  return (
    <div className="egg-toast-region" role="status" aria-live="polite">
      {toast && <div className="egg-toast">{toast}</div>}
    </div>
  );
}
