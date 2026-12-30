import Link from "next/link";
import { HiddenClue } from "@/components/ui/hidden-clue";
import { Icon } from "@/components/ui/icon";

/*
 * Encart de l'accueil : à Meaux, un seul des trois parcours du BUT MMI est proposé.
 * Noms des parcours : programme national LP-BUT MMI 2027.
 */
const otherParcours = ["Création numérique", "Communication numérique et production de contenus"];

export function ParcoursNotice() {
  return (
    <section className="container parcours-notice-section">
      <div className="parcours-notice">
        <div className="parcours-notice__text">
          <span className="parcours-notice__tag">À savoir avant de candidater</span>
          <h2>À Meaux, un seul parcours</h2>
          <p>
            Le BUT MMI compte trois parcours en France. Ici, vous suivez Développement web et dispositifs interactifs dès
            la 1re année.
          </p>
          <Link className="button button--primary" href="/formation">
            Découvrir le parcours
            <Icon name="arrow" size={16} />
          </Link>{" "}
          <HiddenClue id="accueil" />
        </div>
        <ul className="parcours-notice__list">
          <li className="parcours-notice__item parcours-notice__item--yes">
            <span className="parcours-notice__icon" aria-hidden="true">
              <Icon name="check" size={22} />
            </span>
            <strong>Développement web et dispositifs interactifs</strong>
            <span className="parcours-notice__status">Proposé à Meaux</span>
          </li>
          {otherParcours.map((name) => (
            <li className="parcours-notice__item" key={name}>
              <span className="parcours-notice__icon" aria-hidden="true">
                <Icon name="close" size={18} />
              </span>
              <span>{name}</span>
              <span className="parcours-notice__status">Pas à Meaux</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
