"use client";

import { useEffect, useState } from "react";
import { BugIcon } from "@/components/ui/bug-icon";
import { showToast, TOAST_EVENT } from "@/lib/clues";
import { launchConfetti } from "@/lib/confetti";

/*
 * Surprises cachées sur tout le site :
 *  - le code Konami (↑ ↑ ↓ ↓ ← → ← → B A) lance des confettis aux couleurs MMI ;
 *  - 5 clics rapides sur le logo passent le site en « mode rétro » pendant quelques secondes ;
 *  - taper « mmi » au clavier fait courir un bug en bas de l'écran ;
 *  - le titre de l'onglet change quand on quitte le site ;
 *  - 5 bugs cachés donnent un mot secret (voir lib/clues.ts) ;
 *  - un petit message attend les curieux dans la console du navigateur.
 */

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const RETRO_DURATION = 8000;
const TOAST_DURATION = 6000;
const AWAY_TITLE = "Revenez, il reste des bugs !";

export function EasterEggs() {
  const [toast, setToast] = useState<string | null>(null);
  const [bugRun, setBugRun] = useState(0);

  useEffect(() => {
    console.log(
      "%cmmi%c  Tu lis la console ? Tu as clairement ta place en BUT MMI.\nIndice : 5 bugs se cachent dans les pages. L’un d’eux vit sur une page qui n’existe pas.",
      "background:#2f2a85;color:#fff;font-weight:700;font-size:16px;padding:4px 10px;border-radius:6px",
      "color:#00a19a;font-weight:600",
    );

    let toastTimer: number | undefined;
    const onToast = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      setToast(String(event.detail));
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setToast(null), TOAST_DURATION);
    };

    // Titre de l'onglet quand on part sur un autre site
    let title = "";
    const onVisibility = () => {
      if (document.hidden) {
        title = document.title;
        document.title = AWAY_TITLE;
      } else if (document.title === AWAY_TITLE) {
        document.title = title;
      }
    };

    // Code Konami et mot « mmi »
    let progress = 0;
    let typed = "";
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("input, textarea, select, [contenteditable='true']")) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      typed = (typed + key).slice(-3);
      if (typed === "mmi") {
        typed = "";
        setBugRun((run) => run + 1);
        showToast("Un bug s’est échappé !");
      }
      progress = key === KONAMI[progress] ? progress + 1 : key === KONAMI[0] ? 1 : 0;
      if (progress === KONAMI.length) {
        progress = 0;
        launchConfetti();
        showToast("Code Konami activé ! Vous avez l’âme d’un·e vrai·e MMI.");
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
      showToast("Mode rétro activé : bienvenue sur le web des années 90 !");
      window.clearTimeout(retroTimer);
      retroTimer = window.setTimeout(() => document.documentElement.classList.remove("is-retro"), RETRO_DURATION);
    };

    window.addEventListener(TOAST_EVENT, onToast);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("click", onClick);
      window.clearTimeout(toastTimer);
      window.clearTimeout(retroTimer);
      document.documentElement.classList.remove("is-retro");
    };
  }, []);

  return (
    <>
      <div className="egg-toast-region" role="status" aria-live="polite">
        {toast && <div className="egg-toast">{toast}</div>}
      </div>
      {bugRun > 0 && (
        <span className="egg-bug" key={bugRun} aria-hidden="true" onAnimationEnd={() => setBugRun(0)}>
          <BugIcon size={44} />
        </span>
      )}
    </>
  );
}
