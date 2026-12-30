import { useSyncExternalStore } from "react";

/*
 * Chasse aux indices : 5 bugs cachés sur le site donnent chacun une lettre du mot secret.
 * Pour déplacer un bug, il suffit de mettre <HiddenClue id="…" /> ailleurs et d'adapter sa devinette.
 */
export const CLUES = [
  { id: "accueil", letter: "P", riddle: "Sur l’accueil, là où trois parcours deviennent un seul." },
  { id: "formation", letter: "I", riddle: "Là où un site cassé attend qu’on le répare." },
  { id: "campus", letter: "X", riddle: "À côté de l’année de naissance de l’IUT de Meaux." },
  { id: "visite", letter: "E", riddle: "Là où l’on visite l’IUT sans quitter son canapé." },
  { id: "perdu", letter: "L", riddle: "Sur une page qui n’existe pas. Inventez une adresse !" },
] as const;

export type ClueId = (typeof CLUES)[number]["id"];

export const SECRET_WORD = CLUES.map((clue) => clue.letter).join("");

const STORAGE_KEY = "jpo-indices";
const CHANGE_EVENT = "jpo-indices-change";
export const TOAST_EVENT = "jpo-toast";

// Copie en mémoire, si le stockage du navigateur est bloqué (navigation privée)
let memory = "";

/** Indices trouvés, sous la forme « accueil,campus » */
function read() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? memory;
  } catch {
    return memory;
  }
}

function write(value: string) {
  memory = value;
  try {
    if (value) localStorage.setItem(STORAGE_KEY, value);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* stockage indisponible : la copie en mémoire suffit */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

/** Liste des indices trouvés, à jour dans tous les composants */
export function useFoundClues() {
  const saved = useSyncExternalStore(subscribe, read, () => "");
  return CLUES.filter((clue) => saved.split(",").includes(clue.id)).map((clue) => clue.id);
}

export function saveClue(id: ClueId) {
  const found = read().split(",").filter(Boolean);
  if (!found.includes(id)) write([...found, id].join(","));
}

export function resetClues() {
  write("");
}

/** Affiche un petit message en bas de l'écran (voir easter-eggs.tsx) */
export function showToast(message: string) {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: message }));
}
