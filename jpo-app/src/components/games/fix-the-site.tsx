"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";

/*
 * Mini-jeu « Répare le site » : une petite affiche web contient 3 bugs CSS.
 * Le joueur corrige le CSS, l'aperçu se met à jour en direct, et chaque bug
 * est vérifié en lisant les styles calculés dans l'aperçu.
 */

const PAGE_HTML = `
<article class="affiche">
  <img class="photo" src="/images/campus.jpg" alt="L’IUT de Meaux">
  <h1 class="titre">Journée portes ouvertes</h1>
  <p class="texte">Venez découvrir le BUT MMI à l’IUT de Meaux : ateliers, démos et rencontres avec les étudiants.</p>
  <a class="bouton" href="#">Je m’inscris</a>
</article>`;

/* Styles de base, non modifiables : la mise en page de l'affiche */
const BASE_CSS = `
* { box-sizing: border-box; }
body { margin: 0; padding: 24px; font-family: "DM Sans", system-ui, sans-serif; background: #f7f6f2; overflow: hidden; }
.affiche { width: 100%; max-width: 360px; margin: 0 auto; padding: 18px; border-radius: 18px; background: #fff; box-shadow: 0 12px 30px #1e1a5c1f; }
.photo { display: block; height: 150px; object-fit: cover; border-radius: 12px; }
.titre { margin: 16px 0 6px; color: #1e1a5c; line-height: 1.1; }
.texte { margin: 0 0 16px; color: #6b6b76; font-size: 14px; line-height: 1.5; }
.bouton { display: inline-block; padding: 10px 18px; border-radius: 999px; font-weight: 700; text-decoration: none; }
`;

/* Le CSS que le joueur doit réparer */
const BROKEN_CSS = `/* Bug 1 : la photo dépasse de l'affiche */
.photo {
  width: 900px;
}

/* Bug 2 : le titre est illisible */
.titre {
  font-size: 5px;
}

/* Bug 3 : le texte du bouton a disparu */
.bouton {
  background: #2f2a85;
  color: #2f2a85;
}
`;

const SOLUTION_CSS = `/* Bug 1 : la photo ne dépasse plus */
.photo {
  width: 100%;
}

/* Bug 2 : le titre est lisible */
.titre {
  font-size: 26px;
}

/* Bug 3 : le texte du bouton est visible */
.bouton {
  background: #2f2a85;
  color: #ffffff;
}
`;

type Check = (doc: Document) => boolean;

const BUGS: { id: string; title: string; hint: string; check: Check }[] = [
  {
    id: "photo",
    title: "La photo dépasse de l’affiche",
    hint: "Une largeur en pixels est trop grande. Essayez une largeur en pourcentage : 100% = toute la largeur de l’affiche.",
    check: (doc) => {
      const photo = doc.querySelector(".photo");
      const card = doc.querySelector(".affiche");
      if (!photo || !card) return false;
      return photo.getBoundingClientRect().width <= card.clientWidth;
    },
  },
  {
    id: "titre",
    title: "Le titre est illisible",
    hint: "La propriété font-size règle la taille du texte. Un titre se lit bien à partir d’environ 20px.",
    check: (doc) => {
      const title = doc.querySelector(".titre");
      return !!title && parseFloat(getComputedStyle(title).fontSize) >= 18;
    },
  },
  {
    id: "bouton",
    title: "Le texte du bouton a disparu",
    hint: "Le texte (color) a la même couleur que le fond (background). Mettez par exemple du blanc : #ffffff.",
    check: (doc) => {
      const button = doc.querySelector(".bouton");
      if (!button) return false;
      const style = getComputedStyle(button);
      return contrast(style.color, style.backgroundColor) >= 3;
    },
  },
];

/* Contraste entre deux couleurs CSS calculées (« rgb(…) »), selon la formule du WCAG */
function contrast(first: string, second: string) {
  const luminance = (value: string) => {
    const channels = value.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? [0, 0, 0];
    const [r, g, b] = channels.map((channel) => {
      const c = channel / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

export function FixTheSite() {
  const [css, setCss] = useState(BROKEN_CSS);
  const [fixed, setFixed] = useState<Record<string, boolean>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});
  const frame = useRef<HTMLIFrameElement>(null);

  const doc = `<!DOCTYPE html><html lang="fr"><head><style>${BASE_CSS}</style><style>${css}</style></head><body>${PAGE_HTML}</body></html>`;
  const fixedCount = BUGS.filter((bug) => fixed[bug.id]).length;
  const allFixed = fixedCount === BUGS.length;

  function runChecks() {
    const inner = frame.current?.contentDocument;
    if (!inner) return;
    const image = inner.querySelector("img");
    const check = () => setFixed(Object.fromEntries(BUGS.map((bug) => [bug.id, bug.check(inner)])));
    // On attend que la photo soit chargée pour mesurer sa taille
    if (image && !image.complete) image.addEventListener("load", check, { once: true });
    check();
  }

  return (
    <div className="fix-site">
      <div className="fix-site__editor">
        <div className="fix-site__bar">
          <span className="fix-site__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>style.css</span>
          <button className="fix-site__reset" type="button" onClick={() => setCss(BROKEN_CSS)}>
            Recommencer
          </button>
        </div>
        <label className="sr-only" htmlFor="fix-site-css">
          Code CSS de l’affiche
        </label>
        <textarea
          id="fix-site-css"
          className="fix-site__code"
          value={css}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onChange={(event) => setCss(event.target.value)}
          onKeyDown={(event) => {
            // Tabulation = 2 espaces, comme dans un vrai éditeur (Échap puis Tab pour sortir)
            if (event.key !== "Tab" || event.shiftKey) return;
            event.preventDefault();
            const el = event.currentTarget;
            const { selectionStart: start, selectionEnd: end } = el;
            setCss(`${css.slice(0, start)}  ${css.slice(end)}`);
            requestAnimationFrame(() => el.setSelectionRange(start + 2, start + 2));
          }}
        />
      </div>

      <div className="fix-site__preview">
        <div className="fix-site__bar">
          <span className="fix-site__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>Aperçu</span>
        </div>
        <iframe
          ref={frame}
          title="Aperçu de l’affiche"
          srcDoc={doc}
          sandbox="allow-same-origin"
          onLoad={runChecks}
        />
      </div>

      <aside className="fix-site__bugs" aria-labelledby="fix-site-bugs-heading">
        <div className="fix-site__bugs-head">
          <h2 id="fix-site-bugs-heading">Bugs à corriger</h2>
          <span className={allFixed ? "fix-site__count is-done" : "fix-site__count"}>
            {fixedCount} / {BUGS.length}
          </span>
        </div>
        <ul>
          {BUGS.map((bug, i) => (
            <li key={bug.id} className={fixed[bug.id] ? "is-fixed" : undefined}>
              <span className="fix-site__status" aria-hidden="true">
                {fixed[bug.id] ? <Icon name="check" size={15} /> : i + 1}
              </span>
              <div>
                <strong>{bug.title}</strong>
                <span className="sr-only">{fixed[bug.id] ? " : corrigé" : " : à corriger"}</span>
                {!fixed[bug.id] &&
                  (hints[bug.id] ? (
                    <p>{bug.hint}</p>
                  ) : (
                    <button
                      className="dash-link"
                      type="button"
                      onClick={() => setHints((current) => ({ ...current, [bug.id]: true }))}
                    >
                      Un indice ?
                    </button>
                  ))}
              </div>
            </li>
          ))}
        </ul>
        {allFixed ? (
          <div className="fix-site__win" role="status">
            <strong>Bravo, le site est réparé !</strong>
            <p>
              Vous venez de faire du CSS, comme les étudiants de MMI dès la 1re année en intégration web. Venez
              voir leurs projets pendant la JPO.
            </p>
          </div>
        ) : (
          <button className="dash-link fix-site__solution" type="button" onClick={() => setCss(SOLUTION_CSS)}>
            Voir la solution
          </button>
        )}
      </aside>
    </div>
  );
}
