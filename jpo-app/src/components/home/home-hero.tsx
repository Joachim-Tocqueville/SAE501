import { CountUp } from "@/components/ui/count-up";
import { Icon } from "@/components/ui/icon";

/*
 * Vidéo provisoire (JPO 2025, campus de Meaux), en attendant le contenu définitif.
 * Lecture auto = obligatoirement muette ; « loop » demande de répéter l'id dans « playlist ».
 */
const VIDEO_ID = "OU2niH-FJI4";
const VIDEO_SRC =
  `https://www.youtube-nocookie.com/embed/${VIDEO_ID}` +
  `?autoplay=1&mute=1&loop=1&playlist=${VIDEO_ID}&controls=0&playsinline=1&disablekb=1&rel=0&iv_load_policy=3`;

export function HomeHero() {
  return (
    <section className="hero" id="accueil">
      {/* Vidéo en fond (muette, en boucle, non cliquable) + dégradé pour lire le texte */}
      <div className="hero-bg" aria-hidden="true">
        <iframe
          className="hero-bg__video"
          src={VIDEO_SRC}
          title="Vidéo de fond : le campus de Meaux"
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          tabIndex={-1}
        />
        <div className="hero-bg__shade" />
      </div>

      <div className="hero-content">
        <span className="event-pill">
          <span className="event-dot" />
          {/* Texte complet sur grand écran, abrégé (« JPO · 30 janvier 2027 ») sur petit écran */}
          <span>
            JPO<span className="event-pill__long"> BUT MMI</span> · <span className="event-pill__long">Samedi </span>30
            janvier 2027
          </span>
        </span>
        <h1>Découvrez le BUT MMI à l’IUT de Meaux</h1>
        <p className="hero-description">
          Programme en direct, visite virtuelle 360° des locaux, infos
          pratiques : préparez votre venue ou visitez le département depuis
          chez vous.
        </p>
        <div className="hero-actions">
          <a className="button button--mint" href="/inscription">
            S’inscrire à la JPO
            <Icon name="arrow" size={14} />
          </a>
          <a className="button button--light" href="/visite-360">
            <Icon name="globe" size={14} />
            Visite virtuelle 360°
          </a>
        </div>
        <div className="hero-stats" aria-label="Chiffres clés de la formation">
          <div>
            <strong><CountUp value={3} suffix=" ans" duration={900} /></strong>
            <span>Bac+3 · BUT</span>
          </div>
          <div>
            <strong><CountUp value={12} /></strong>
            <span>salles à visiter</span>
          </div>
          <div>
            <strong><CountUp value={14} /></strong>
            <span>activités aujourd’hui</span>
          </div>
        </div>
      </div>
    </section>
  );
}
