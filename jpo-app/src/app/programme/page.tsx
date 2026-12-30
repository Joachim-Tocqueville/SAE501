import Link from "next/link";
import { PageIntro } from "@/components/ui/page-intro";
import { AllDay } from "@/components/programme/all-day";
import { ProgrammeEvents } from "@/components/programme/programme-events";
import { ParcoursMap } from "@/components/parcours/parcours-map";

export default function ProgrammePage() {
  return (
    <>
      <PageIntro
        eyebrow="Samedi 30 janvier 2027 · 9h30 – 17h · IUT de Meaux"
        title="Le programme de la journée"
        description="Présentations, ateliers et rencontres proposés tout au long de la journée."
        action={{ label: "Autour de l’IUT", href: "/itineraire" }}
      />
      <section className="container page-section">
        <header className="section-heading">
          <div>
            <span className="eyebrow">Les temps forts</span>
            <h2>Activités et horaires</h2>
          </div>
          <span className="schedule-note">Mis à jour depuis les événements publiés</span>
        </header>
        <ProgrammeEvents />
        <AllDay />
      </section>
      <section className="container page-section" id="parcours">
        <header className="section-heading">
          <div>
            <span className="eyebrow">Votre parcours</span>
            <h2>Suivez le chemin, d’un atelier à l’autre</h2>
            <p className="section-heading__text">
              Choisissez vos ateliers : le plan vous montre où aller, étage par étage, dans l’ordre de la journée.
            </p>
          </div>
        </header>
        <ParcoursMap />
      </section>
      <section className="container page-section page-section--last">
        <div className="closing-card">
          <div>
            <span className="eyebrow">Préparez votre venue</span>
            <h2>Les bonnes adresses du quartier</h2>
            <p>Où manger, faire une pause ou se promener près de l’IUT.</p>
          </div>
          <Link className="button button--primary" href="/itineraire">
            Voir les infos pratiques
          </Link>
        </div>
      </section>
    </>
  );
}
