import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Mascot } from "@/components/ui/mascot";

/*
 * « Pourquoi MMI à Meaux ? » (accueil).
 * Sources : brochure BUT MMI de l'IUT (salle VR/AR à Meaux, Québec en S4, 3e année en alternance)
 * et l'équipe (parcours Développement web et dispositifs interactifs dès la 1re année).
 */
const reasons = [
  {
    icon: "globe" as const,
    title: "Une salle de réalité virtuelle",
    text: "Un équipement propre au site de Meaux pour créer et tester des expériences immersives.",
  },
  {
    icon: "calendar" as const,
    title: "La 3e année en alternance",
    text: "Au choix : alternance en entreprise ou formation initiale avec un long stage.",
  },
  {
    icon: "map" as const,
    title: "Un semestre au Québec",
    text: "En 2e année, le semestre 4 peut se faire au Québec (sur dossier).",
  },
  {
    icon: "pin" as const,
    title: "À deux pas de la gare",
    text: "Gare de Meaux (ligne P, depuis Paris Gare de l’Est) à quelques minutes à pied.",
  },
];

export function WhyMeaux() {
  return (
    <section className="container section why-meaux">
      <header className="section-heading">
        <div>
          <span className="eyebrow">Pourquoi Meaux ?</span>
          <h2>Ce qui rend le département unique</h2>
        </div>
      </header>
      <div className="why-grid">
        <article className="why-card why-card--hero">
          <div>
            <span className="why-card__tag">Dès la 1re année</span>
            <h3>Le développement web au cœur de la formation</h3>
            <p>
              À Meaux, on entre directement dans le parcours Développement web et dispositifs interactifs : sites,
              applications, 3D et réalité virtuelle.
            </p>
            <Link className="why-card__link" href="/formation">
              Découvrir la formation
              <Icon name="arrow" size={15} />
            </Link>
          </div>
          <Mascot variant="laptop" className="why-card__mascot" />
        </article>
        {reasons.map((reason) => (
          <article className="card why-card" key={reason.title}>
            <span className="icon-badge icon-badge--mint">
              <Icon name={reason.icon} size={17} />
            </span>
            <h3>{reason.title}</h3>
            <p>{reason.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
