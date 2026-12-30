import type { Metadata } from "next";
import Link from "next/link";
import { HiddenClue } from "@/components/ui/hidden-clue";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = {
  title: "Page introuvable | JPO BUT MMI",
};

/* Pages proposées pour retrouver son chemin */
const shortcuts = [
  { href: "/programme", icon: "calendar", label: "Le programme de la JPO", text: "Ateliers, horaires et lieux" },
  { href: "/formation", icon: "cube", label: "La formation", text: "Le BUT MMI en 3 ans" },
  { href: "/visite-360", icon: "globe", label: "Visite 360°", text: "L’IUT de Meaux depuis votre canapé" },
  { href: "/itineraire", icon: "pin", label: "Infos pratiques", text: "Les adresses autour de l’IUT" },
] as const;

export default function NotFound() {
  return (
    <section className="not-found">
      <div className="not-found__inner container">
        <div className="not-found__visual" aria-hidden="true">
          <span className="not-found__digit">4</span>
          <span className="not-found__zero">
            <Icon name="map" size={56} />
          </span>
          <span className="not-found__digit">4</span>
        </div>

        <span className="eyebrow">Erreur 404</span>
        <h1>Oups, cette page s’est perdue dans les couloirs</h1>
        <p className="not-found__lead">
          Le lien est peut-être cassé, ou la page a changé d’adresse. Pas de panique : voici de quoi
          retrouver votre chemin. <HiddenClue id="perdu" />
        </p>

        <div className="not-found__actions">
          <Link className="button button--primary" href="/">
            <Icon name="arrowLeft" size={18} />
            Retour à l’accueil
          </Link>
          <Link className="button button--outline" href="/inscription">
            S’inscrire à la JPO
          </Link>
        </div>

        <ul className="not-found__links">
          {shortcuts.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>
                <span className="not-found__icon">
                  <Icon name={item.icon} size={20} />
                </span>
                <span>
                  <strong>{item.label}</strong>
                  <span>{item.text}</span>
                </span>
                <Icon name="arrow" size={16} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
