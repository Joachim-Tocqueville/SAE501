"use client";

import { useRef, useState, type FormEvent } from "react";
import { BugIcon } from "@/components/ui/bug-icon";
import { Icon } from "@/components/ui/icon";
import { CLUES, resetClues, SECRET_WORD, useFoundClues } from "@/lib/clues";
import { launchConfetti } from "@/lib/confetti";

/*
 * Carnet de la chasse aux indices, ouvert depuis le pied de page.
 * <dialog> gère tout seul le focus, la touche Échap et le fond assombri.
 */
export function ClueNotebook() {
  const dialog = useRef<HTMLDialogElement>(null);
  const found = useFoundClues();
  const [word, setWord] = useState("");
  const [result, setResult] = useState<"none" | "wrong" | "won">("none");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (word.trim().toUpperCase() !== SECRET_WORD) {
      setResult("wrong");
      return;
    }
    setResult("won");
    dialog.current?.close();
    launchConfetti();
    // On rouvre après les confettis, sinon la fenêtre les cache
    window.setTimeout(() => {
      if (!dialog.current?.open) dialog.current?.showModal();
    }, 1400);
  }

  function restart() {
    resetClues();
    setWord("");
    setResult("none");
  }

  return (
    <>
      <button className="clue-open" type="button" onClick={() => dialog.current?.showModal()}>
        <BugIcon size={16} />
        Des bugs se cachent sur ce site… ({found.length}/{CLUES.length})
      </button>

      <dialog className="clue-book" ref={dialog} aria-labelledby="clue-book-title">
        <button className="clue-book__close" type="button" onClick={() => dialog.current?.close()} aria-label="Fermer le carnet">
          <Icon name="close" size={20} />
        </button>

        {result === "won" ? (
          <div role="status">
            <h2 id="clue-book-title">Bravo, le mot était {SECRET_WORD} !</h2>
            <p>Pour vous récompenser, voici les autres secrets du site :</p>
            <ul className="clue-book__secrets">
              <li>Cliquez 5 fois très vite sur le logo.</li>
              <li>
                Tapez <kbd>M</kbd> <kbd>M</kbd> <kbd>I</kbd> au clavier, n’importe où.
              </li>
              <li>
                Faites le code Konami : <kbd>↑</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> <kbd>←</kbd>{" "}
                <kbd>→</kbd> <kbd>B</kbd> <kbd>A</kbd>
              </li>
            </ul>
          </div>
        ) : (
          <>
            <h2 id="clue-book-title">La chasse aux indices</h2>
            <p>Cinq petits bugs se cachent dans les pages. Chacun donne une lettre du mot secret.</p>
            <ol className="clue-book__list">
              {CLUES.map((clue) => {
                const isFound = found.includes(clue.id);
                return (
                  <li key={clue.id} className={isFound ? "is-found" : undefined}>
                    <span className="clue-book__letter">
                      {isFound ? clue.letter : "?"}
                      <span className="sr-only">{isFound ? ", trouvée" : ", à trouver"}</span>
                    </span>
                    {clue.riddle}
                  </li>
                );
              })}
            </ol>
            <form className="clue-book__form" onSubmit={submit}>
              <label htmlFor="clue-word">Le mot secret</label>
              <div>
                <input
                  id="clue-word"
                  value={word}
                  maxLength={12}
                  autoComplete="off"
                  aria-describedby="clue-word-error"
                  aria-invalid={result === "wrong"}
                  onChange={(event) => {
                    setWord(event.target.value);
                    setResult("none");
                  }}
                />
                <button className="button button--primary" type="submit" disabled={!word.trim()}>
                  Valider
                </button>
              </div>
              <p id="clue-word-error" role="status">
                {result === "wrong" && "Ce n’est pas le bon mot. Il vous manque peut-être une lettre."}
              </p>
            </form>
          </>
        )}

        {(found.length > 0 || result === "won") && (
          <button className="clue-book__reset" type="button" onClick={restart}>
            Recommencer à zéro
          </button>
        )}
      </dialog>
    </>
  );
}
