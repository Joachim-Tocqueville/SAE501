"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";

/** Distance de défilement (px) à partir de laquelle le bouton apparaît */
const SHOW_AFTER = 400;

/** Bouton flottant en bas à droite pour remonter en haut de la page */
export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY > SHOW_AFTER);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  function scrollToTop() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <button
      className={visible ? "back-to-top is-visible" : "back-to-top"}
      type="button"
      onClick={scrollToTop}
      aria-label="Remonter en haut de la page"
      title="Remonter en haut"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
    >
      <Icon name="arrowUp" size={22} />
    </button>
  );
}
