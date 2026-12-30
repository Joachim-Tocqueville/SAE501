import { Suspense } from "react";
import { RegistrationForm } from "@/components/registration/registration-form";
import { PageIntro } from "@/components/ui/page-intro";

const visitInfo = [
  ["Date", "Samedi 30 janvier 2027"],
  ["Horaires", "De 9 h 30 à 17 h"],
  ["Lieu", "IUT de Meaux · 17 rue Jablinot"],
];

export default function RegistrationPage() {
  return (
    <>
      <PageIntro
        eyebrow="Journée portes ouvertes"
        title="Inscrivez-vous à la JPO"
        description="Créez votre compte participant pour la JPO. Un lien de confirmation vous sera envoyé par e-mail."
      />
      <section className="container page-section registration-layout">
        <aside className="registration-aside">
          <span className="eyebrow">Informations pratiques</span>
          <h2>On vous attend !</h2>
          <p>Confirmez votre adresse e-mail depuis le lien reçu après la création de votre compte.</p>
          <div className="visit-info-list">
            {visitInfo.map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <a className="registration-aside__link" href="https://www.google.com/maps/search/?api=1&query=IUT+de+Meaux+17+rue+Jablinot+77100+Meaux" target="_blank" rel="noopener noreferrer">
            Voir comment venir sur Google Maps →
          </a>
        </aside>
        {/* Suspense : le formulaire lit l'onglet à ouvrir dans l'URL (?mode=connexion) */}
        <Suspense fallback={<div className="form-card" aria-busy="true" />}>
          <RegistrationForm />
        </Suspense>
      </section>
    </>
  );
}
