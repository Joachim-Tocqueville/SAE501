import type { Metadata } from "next";
import { NearbyMap } from "@/components/itinerary/nearby-map";
import { Icon } from "@/components/ui/icon";
import { Mascot } from "@/components/ui/mascot";
import { PageIntro } from "@/components/ui/page-intro";

export const metadata: Metadata = {
  title: "Infos pratiques | JPO BUT MMI",
  description: "Venir à l’IUT de Meaux, horaires de la journée portes ouvertes, adresses utiles du quartier et contacts du département MMI.",
};

/*
 * Informations officielles : adresse et contacts du département MMI de Meaux
 * (site de l'IUT : iut.univ-gustave-eiffel.fr/but/mmi), date et horaires (affiche JPO 2027).
 */
const ADDRESS = "17 rue Jablinot, 77100 Meaux";
const MAP_EMBED = "https://www.google.com/maps?q=IUT+de+Meaux,+17+rue+Jablinot,+77100+Meaux&output=embed";
const MAP_LINK = "https://www.google.com/maps/search/?api=1&query=IUT+de+Meaux+17+rue+Jablinot+77100+Meaux";

const accessCards = [
  {
    icon: "pin" as const,
    title: "L’adresse",
    lines: ["IUT de Meaux – Université Gustave Eiffel", ADDRESS, "Le bâtiment se trouve à côté de la médiathèque de Meaux."],
  },
  {
    icon: "map" as const,
    title: "En train",
    lines: [
      "Gare de Meaux, à quelques minutes à pied.",
      "Ligne P du Transilien, au départ de Paris Gare de l’Est.",
    ],
  },
  {
    icon: "clock" as const,
    title: "Le jour J",
    lines: ["Samedi 30 janvier 2027", "De 9 h 30 à 17 h", "Préinscription conseillée sur ce site."],
  },
];

export default function ItineraryPage() {
  return (
    <>
      <PageIntro
        eyebrow="Infos pratiques"
        title="Préparez votre venue à Meaux"
        description="Comment venir, quand venir, où manger dans le quartier et qui contacter."
        illustration={<Mascot variant="laptop" />}
      />

      {/* Venir à l'IUT */}
      <section className="container page-section">
        <header className="section-heading">
          <div>
            <span className="eyebrow">Venir à l’IUT</span>
            <h2>Accès et horaires</h2>
          </div>
        </header>
        <div className="access-layout">
          <div className="access-cards">
            {accessCards.map((card) => (
              <article className="card access-card" key={card.title}>
                <span className="icon-badge icon-badge--mint">
                  <Icon name={card.icon} size={17} />
                </span>
                <div>
                  <h3>{card.title}</h3>
                  {card.lines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <div className="access-map">
            <iframe
              src={MAP_EMBED}
              title="Plan d’accès à l’IUT de Meaux"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <a className="button button--primary access-map__button" href={MAP_LINK} target="_blank" rel="noopener noreferrer">
              <Icon name="map" size={15} />
              Ouvrir l’itinéraire
            </a>
          </div>
        </div>
      </section>

      {/* Adresses utiles autour de l'IUT */}
      <section className="container page-section">
        <header className="section-heading">
          <div>
            <span className="eyebrow">Autour de l’IUT</span>
            <h2>Les bonnes adresses du quartier</h2>
          </div>
        </header>
        <NearbyMap />
      </section>

      {/* Contacts */}
      <section className="container page-section page-section--last">
        <div className="contact-card">
          <div>
            <span className="eyebrow">Une question ?</span>
            <h2>Contactez le département MMI de Meaux</h2>
            <p>Chef de département : Abdelatif Réda Laroussi · Secrétariat pédagogique : Pauline Pois</p>
          </div>
          <div className="contact-card__actions">
            <a className="button button--mint" href="mailto:mmi.meaux.iut@listes.univ-eiffel.fr">
              mmi.meaux.iut@listes.univ-eiffel.fr
            </a>
            <a className="button button--light" href="tel:+33164364406">
              01 64 36 44 06
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
