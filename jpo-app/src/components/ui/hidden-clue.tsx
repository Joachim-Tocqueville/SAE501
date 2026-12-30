"use client";

import { BugIcon } from "@/components/ui/bug-icon";
import { CLUES, saveClue, showToast, useFoundClues, type ClueId } from "@/lib/clues";

/** Un bug caché dans une page : au clic, il donne une lettre du mot secret */
export function HiddenClue({ id }: { id: ClueId }) {
  const found = useFoundClues();
  const index = CLUES.findIndex((clue) => clue.id === id);
  const { letter } = CLUES[index];
  const isFound = found.includes(id);

  function reveal() {
    const total = isFound ? found.length : found.length + 1;
    saveClue(id);
    showToast(
      total === CLUES.length
        ? `Lettre ${index + 1} : ${letter}. Vous les avez toutes ! Le carnet vous attend en bas de page.`
        : `Lettre ${index + 1} : ${letter}. ${total} bug${total > 1 ? "s" : ""} sur ${CLUES.length}, la suite dans le carnet en bas de page.`,
    );
  }

  return (
    <button
      className={`hidden-clue${isFound ? " is-found" : ""}`}
      type="button"
      onClick={reveal}
      aria-label={isFound ? `Bug trouvé, lettre ${letter}` : "Un bug caché"}
    >
      {isFound ? letter : <BugIcon />}
    </button>
  );
}
