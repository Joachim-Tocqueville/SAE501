import type { Metadata } from "next";
import { CampusGallery, type GalleryItem } from "@/components/campus/campus-gallery";
import { CampusTimeline } from "@/components/campus/campus-timeline";
import { IutRunnerGame } from "@/components/games/iut-runner";
import { HiddenClue } from "@/components/ui/hidden-clue";
import { LazyVideo } from "@/components/ui/lazy-video";
import { Mascot } from "@/components/ui/mascot";
import { PageIntro } from "@/components/ui/page-intro";

export const metadata: Metadata = {
  title: "Le site de Meaux | JPO BUT MMI",
  description: "Les locaux du département MMI de l’IUT de Meaux en photos et en vidéos.",
};

/*
 * ─── Ajouter du contenu ────────────────────────────────────────────────────
 * Photos : déposez le fichier dans public/images/ puis ajoutez une ligne dans « photos ».
 * Vidéos : ajoutez l'identifiant YouTube (la partie après « v= » ou « embed/ ») dans « videos ».
 * Une section vide ne s'affiche pas.
 * ───────────────────────────────────────────────────────────────────────────
 */

// Photos du campus (pensez à garder le crédit des photos qui ne sont pas à vous)
// Grille de 3 colonnes : une photo « wide » prend 2 cases, gardez des lignes complètes.
const photos: GalleryItem[] = [
  {
    kind: "photo",
    src: "/images/iut-refectoire.jpg",
    caption: "Le réfectoire",
    detail: "Grandes baies vitrées sur les arbres, pour déjeuner entre deux cours.",
    wide: true,
  },
  {
    kind: "photo",
    src: "/images/campus.jpg",
    caption: "L’IUT de Meaux",
    detail: "Les bâtiments de l’université.",
    credit: "© Université Gustave Eiffel / Lionel Lorquin",
  },
  {
    kind: "photo",
    src: "/images/iut-espace-vitre.jpg",
    caption: "Les espaces de travail",
    detail: "Des salles ouvertes sur le patio planté de bouleaux.",
    focus: "70% center",
  },
  // Photo de la JPO 2026, fournie par le professeur référent
  {
    kind: "photo",
    src: "/images/jpo-2026/jpo-studio.jpg",
    caption: "Le studio de tournage",
    detail: "Éclairages en place pour la journée portes ouvertes 2026.",
    wide: true,
  },
  {
    kind: "photo",
    src: "/images/salle-311-3d.jpg",
    caption: "La salle 311",
    detail: "Une salle informatique type, vue dans notre maquette 3D.",
    wide: true,
  },
  {
    kind: "info",
    icon: "cube",
    tone: "purple",
    title: "Visitez l’IUT depuis chez vous",
    text: "Promenez-vous dans les couloirs et les salles grâce à la visite 360° et à la maquette 3D.",
    href: "/visite-360",
    cta: "Lancer la visite",
  },
];

// Formations proposées sur le site de Meaux (affiche de la JPO 2027)
const siteCourses = [
  { short: "MMI", name: "Métiers du Multimédia et de l’Internet", text: "Développement web et dispositifs interactifs.", current: true },
  { short: "GEA", name: "Gestion des Entreprises et des Administrations", text: "Comptabilité, gestion et ressources humaines." },
  { short: "TC", name: "Techniques de Commercialisation", text: "Marketing, vente et relation client." },
];

// Vidéos YouTube : { id: "identifiant YouTube", title: "...", poster: "/images/..." }
const videos: { id: string; title: string; poster: string }[] = [];

export default function CampusPage() {
  return (
    <>
      <PageIntro
        eyebrow="Le site de Meaux"
        title="Découvrez les lieux où vous étudierez"
        description="Le hall, le studio de tournage, la salle de réalité virtuelle… Faites le tour des locaux du département MMI en photos et en vidéos, ou dans notre maquette 3D."
        action={{ label: "Lancer la visite 3D", href: "/visite-360" }}
        illustration={<Mascot variant="vr" />}
      />

      <section className="container page-section">
        <div className="building-story">
          <div className="building-story__text">
            <span className="eyebrow">Le bâtiment</span>
            <h2>L’IUT de Meaux, en plein centre-ville</h2>
            <p>
              Ouvert en 1992, le site de Meaux se trouve à côté de la médiathèque et à quelques minutes à pied de
              la gare : on y vient facilement en train depuis Paris ou depuis toute la Seine-et-Marne.
            </p>
            <ul className="building-story__facts">
              <li>
                <strong>1992</strong>
                <span>
                  année d’ouverture <HiddenClue id="campus" />
                </span>
              </li>
              <li>
                <strong>3</strong>
                <span>BUT sur le site</span>
              </li>
              <li>
                <strong>Ligne P</strong>
                <span>gare de Meaux à deux pas</span>
              </li>
            </ul>
          </div>
          <Mascot variant="graduate" className="building-story__mascot" />
        </div>
      </section>

      <section className="container page-section" id="jeu-couloirs">
        <header className="section-heading">
          <div>
            <span className="eyebrow">Mini-jeu</span>
            <h2>Les couloirs de l’IUT</h2>
            <p className="section-heading__lead">
              Un jeu de plateforme dans les étages de l’IUT de Meaux, de l’accueil jusqu’à la salle 212 : ramassez les
              matières MMI et corrigez les bugs en sautant dessus.
            </p>
          </div>
        </header>
        <IutRunnerGame />
      </section>

      <section className="container page-section">
        <header className="section-heading">
          <div>
            <span className="eyebrow">Un peu d’histoire</span>
            <h2>De 1992 à aujourd’hui</h2>
          </div>
        </header>
        <CampusTimeline />
      </section>


      {photos.length > 0 && (
        <section className="container page-section">
          <header className="section-heading">
            <div>
              <span className="eyebrow">En photos</span>
              <h2>L’IUT de Meaux en images</h2>
            </div>
          </header>
          <div className="campus-photos">
            <CampusGallery items={photos} />
          </div>
        </section>
      )}

      {videos.length > 0 && (
        <section className="container page-section">
          <header className="section-heading">
            <div>
              <span className="eyebrow">En vidéo</span>
              <h2>Le département en mouvement</h2>
            </div>
          </header>
          <div className="campus-videos">
            {videos.map((video) => (
              <LazyVideo
                key={video.id}
                className="campus-video"
                youtubeId={video.id}
                poster={video.poster}
                title={video.title}
                caption={video.title}
              />
            ))}
          </div>
        </section>
      )}

      <section className="container page-section">
        <header className="section-heading">
          <div>
            <span className="eyebrow">Sur le site de Meaux</span>
            <h2>Trois BUT sous le même toit</h2>
          </div>
        </header>
        <div className="site-courses">
          {siteCourses.map((course) => (
            <article className={`site-course${course.current ? " site-course--current" : ""}`} key={course.short}>
              <span className="site-course__short">BUT {course.short}</span>
              <strong>{course.name}</strong>
              <p>{course.text}</p>
              {course.current && <span className="site-course__badge">Vous êtes ici</span>}
            </article>
          ))}
        </div>
      </section>

      <section className="container page-section page-section--last">
        <div className="closing-card">
          <div>
            <span className="eyebrow">À bientôt à Meaux</span>
            <h2>Envie de voir ces lieux en vrai ?</h2>
            <p>Venez à la journée portes ouvertes, le samedi 30 janvier 2027.</p>
          </div>
          <div className="button-row">
            <a className="button button--primary" href="/inscription">S’inscrire à la JPO</a>
            <a className="button button--outline" href="/programme">Voir le programme</a>
          </div>
        </div>
      </section>
    </>
  );
}
