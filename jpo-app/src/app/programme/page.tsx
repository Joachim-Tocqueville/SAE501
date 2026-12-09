import Link from "next/link";
import { PageIntro } from "@/components/ui/page-intro";
import { ProgrammeEvents } from "@/components/programme/programme-events";

export default function ProgrammePage() {
  return (
    <>
      <PageIntro
        eyebrow="Samedi 30 janvier 2027 · 9h30 – 17h · Campus de Meaux"
        title="Le programme de la journée"
        description="Composez votre visite parmi les présentations, ateliers et rencontres proposés tout au long de la journée."
        action={{ label: "Créer mon itinéraire", href: "/itineraire" }}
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
      </section>
      <section className="container page-section page-section--last">
        <div className="closing-card">
          <div>
            <span className="eyebrow">Préparez votre visite</span>
            <h2>Choisissez les activités qui vous intéressent</h2>
            <p>Créez un parcours personnalisé en quelques clics.</p>
          </div>
          <Link className="button button--primary" href="/itineraire#activites">
            Créer mon itinéraire
          </Link>
        </div>
      </section>
    </>
  );
}
