import Link from "next/link";
import { FormationSummary } from "@/components/formation/formation-summary";
import { FixTheSite } from "@/components/games/fix-the-site";
import { SkillCards, type Skill } from "@/components/formation/skill-cards";
import { CountUp } from "@/components/ui/count-up";
import { Mascot } from "@/components/ui/mascot";
import { YearCarousel } from "@/components/formation/year-carousel";
import { HiddenClue } from "@/components/ui/hidden-clue";
import { Icon } from "@/components/ui/icon";
import { PageIntro } from "@/components/ui/page-intro";

// Les 2 domaines du parcours : un clic sur une carte ouvre les projets réellement menés par les étudiants
const skills: Skill[] = [
  {
    number: "01",
    title: "Développement web",
    description: "Créer des sites et des applications web, de l’interface (front-end) jusqu’au serveur et aux données (back-end).",
    image: "/images/developper-code.jpg",
    projects: [
      {
        title: "Le circuit des 24 Heures du Mans",
        tag: "SAÉ 401",
        text: "Un globe satellite interactif : on clique sur Le Mans pour plonger au cœur du circuit en 3D.",
        image: "/images/projet-24h-du-mans.jpg",
        links: [{ label: "Visiter le site", href: "https://sae401-circuit-24h-du-mans.vercel.app/", external: true }],
      },
      {
        title: "DataSense",
        text: "Application de visualisation de données : une carte de France interactive et des graphiques (population, chômage, logement) pour comparer les territoires, par département ou par région.",
        image: "/images/projet-datasense.jpg",
        links: [{ label: "Visiter le site", href: "https://dataviz-datasense.alwaysdata.net/", external: true }],
      },
    ],
  },
  {
    number: "02",
    title: "Dispositifs interactifs",
    description: "Concevoir des expériences 3D, immersives et interactives : maquettes 3D, réalité virtuelle, sites animés.",
    image: "/images/salle-317-3d.jpg",
    projects: [
      {
        title: "Le circuit des 24 Heures du Mans",
        tag: "SAÉ 401",
        text: "Un globe satellite interactif : on clique sur Le Mans pour plonger au cœur du circuit en 3D.",
        image: "/images/projet-24h-du-mans.jpg",
        links: [{ label: "Visiter le site", href: "https://sae401-circuit-24h-du-mans.vercel.app/", external: true }],
      },
      {
        title: "L’IUT en 3D",
        tag: "SAÉ 501",
        text: "Maquette de l’IUT modélisée dans Blender et publiée sur Sketchfab, au cœur de notre visite virtuelle.",
        image: "/images/salle-311-3d.jpg",
        links: [
          { label: "Lancer la visite", href: "/visite-360" },
          {
            label: "Voir sur Sketchfab",
            href: "https://sketchfab.com/3d-models/iut--meaux-sae501-805703bf7f944f7f8851a20f54d29eb6",
            external: true,
          },
        ],
      },
    ],
  },
];


/*
 * Contenu tiré de sources officielles : brochure BUT MMI de l'IUT (heures, stages, Québec, salle VR),
 * fiche RNCP 35502 (5 compétences), fiche ONISEP du parcours (métiers) et programmes du parcours
 * DWeb-DI d'autres IUT. Les intitulés exacts des cours de l'IUT de Meaux sont à faire valider.
 */
// Chiffres clés affichés dans le bandeau bleu (les nombres défilent à l'arrivée sur la page)
// « hint » = explication affichée au survol du petit « ? »
const keyFigures: { value?: number; suffix?: string; text?: string; label: string; hint?: string }[] = [
  {
    value: 3,
    suffix: " ans",
    label: "Bac+3 · niveau 6 (RNCP)",
    hint: "Le RNCP est le répertoire officiel qui classe les diplômes français par niveau, de 3 (CAP) à 8 (doctorat). Le niveau 6 correspond à un bac+3, comme une licence.",
  },
  {
    value: 180,
    label: "crédits ECTS · 60 par année",
    hint: "Ce ne sont pas des notes : ce sont des points obtenus quand on valide une partie de la formation. 30 par semestre, 60 par an, 180 pour le diplôme. Ils sont reconnus dans toute l’Europe, pour continuer ses études ou partir à l’étranger.",
  },
  { value: 2000, suffix: " h", label: "de cours (CM, TD, TP)" },
  { value: 600, suffix: " h", label: "de projets en équipe (SAÉ)" },
  { text: "22 à 26", label: "semaines de stage en 3 ans" },
];

const years = [
  {
    year: "1re année",
    tag: "Parcours Développement web et dispositifs interactifs",
    title: "Découvrir les métiers et acquérir les bases",
    text: "À Meaux, on entre directement dans le parcours Développement web et dispositifs interactifs : on acquiert les bases du web, du graphisme et de l’audiovisuel, avec une large place pour le code.",
    subjects: [
      "Intégration web (HTML, CSS)",
      "Développement web (JavaScript)",
      "Production graphique",
      "Audio et vidéo",
      "Écriture multimédia et narration",
      "Ergonomie et accessibilité",
      "Culture numérique",
      "Stratégies de communication",
      "Gestion de projet",
      "Anglais",
    ],
    extras: ["Stage de 4 semaines"],
  },
  {
    year: "2e année",
    tag: "Parcours Développement web et dispositifs interactifs",
    title: "Se spécialiser dans le développement web",
    text: "On approfondit le code côté front et back, et on découvre les dispositifs interactifs : 3D, réalité virtuelle et objets connectés.",
    subjects: [
      "Développement front-end",
      "Développement back-end",
      "Bases de données",
      "Frameworks web",
      "Dispositifs interactifs (3D, réalité virtuelle)",
      "Objets connectés",
      "UX et accessibilité",
      "Gestion de projet",
      "Anglais",
    ],
    extras: [
      "Stage de 8 à 12 semaines, avec au moins 50 % de missions de développement (obligatoire)",
      "Semestre 4 possible au Québec (sur dossier)",
    ],
  },
  {
    year: "3e année",
    tag: "Alternance recommandée",
    title: "Réaliser des projets professionnels",
    text: "La dernière année se fait en alternance, entre l’IUT et l’entreprise, ou en formation initiale avec un long stage.",
    subjects: [
      "Développement web avancé",
      "Dispositifs interactifs",
      "Hébergement et cybersécurité",
      "Projet : concevoir un dispositif interactif",
      "Portfolio",
      "Entrepreneuriat et veille",
    ],
    extras: [
      "Stage de 12 à 16 semaines en formation initiale",
      "Alternance possible, et même recommandée : 1 semaine à l’IUT, 1 semaine en entreprise",
    ],
  },
];

// Les 5 compétences officielles du BUT MMI (fiche RNCP 35502)
const competences = [
  { name: "Comprendre", text: "les écosystèmes, les besoins des utilisateurs et les dispositifs de communication numérique." },
  { name: "Concevoir", text: "une réponse stratégique pertinente à une problématique complexe." },
  { name: "Exprimer", text: "un message avec les médias numériques pour informer et communiquer." },
  { name: "Développer", text: "pour le web et les médias numériques.", highlight: true },
  { name: "Entreprendre", text: "dans le secteur du numérique." },
];

/*
 * Ce qui change avec le nouveau programme national (PN LP-BUT MMI 2027), parcours DWeb-DI uniquement.
 * Le reste de la page décrit le programme actuel.
 * Le PN rend le stage de 1re année facultatif, mais il reste obligatoire à Meaux : il n'est donc pas un changement.
 */
const programmeChanges: { before?: string; after: string; title: string; text: string; tags?: string[] }[] = [
  {
    before: "5",
    after: "4",
    title: "4 compétences au lieu de 5",
    text: "En 3e année, on approfondit Concevoir et Développer.",
    tags: ["Concevoir", "Communiquer", "Créer", "Développer"],
  },
  {
    after: "+2",
    title: "Deux nouvelles matières",
    text: "Elles commencent dès la 1re année.",
    tags: ["Intelligence artificielle", "Numérique responsable"],
  },
  {
    before: "BUT",
    after: "LP-BUT",
    title: "Un nouveau nom de diplôme",
    text: "Il s’appellera « Licence professionnelle – BUT ». C’est toujours un bac+3, en 3 ans.",
  },
];

const programmeUnchanged = [
  "Le parcours Développement web et dispositifs interactifs",
  "Le stage de 4 semaines en 1re année, obligatoire à Meaux",
  "2 000 h de cours et 600 h de projets",
  "22 à 26 semaines de stage en 3 ans",
];

// Candidater : procédure nationale Parcoursup, admission sur dossier (brochure de l'IUT)
const admissionSteps = [
  { title: "Je formule mon vœu", text: "Le BUT MMI se demande uniquement sur Parcoursup, la plateforme nationale, pendant l’année de terminale." },
  { title: "Je complète mon dossier", text: "Notes, appréciations et projet de formation motivé : l’admission se fait sur dossier." },
  { title: "Je reçois une réponse", text: "La proposition d’admission arrive directement sur Parcoursup." },
  { title: "Je fais ma rentrée", text: "En septembre, à l’IUT de Meaux, dans le parcours Développement web et dispositifs interactifs." },
];

// Profil recherché : attendus nationaux de Parcoursup pour le BUT MMI (fiche ONISEP), reformulés
const expectations = [
  "De la curiosité pour le web, la vidéo, le graphisme ou la communication",
  "Un usage courant d’Internet et des outils numériques",
  "Le goût du travail en équipe et des projets",
  "De la rigueur et le sens pratique",
  "Un bon niveau en français et en anglais",
];

const careers = [
  "Intégrateur ou intégratrice web",
  "Développeur front-end, back-end ou full stack",
  "Intégrateur de dispositifs de réalité virtuelle",
];

const studies = [
  "Écoles du multimédia",
  "Écoles d’ingénieurs en admission parallèle (ESIEE, IMAC…)",
  "Masters à l’université (bac+5)",
];

export default function FormationPage() {
  return (
    <>
      <PageIntro
        eyebrow="Le BUT MMI à Meaux"
        title="Une formation qui relie créativité et numérique"
        description="Le BUT Métiers du Multimédia et de l’Internet forme en trois ans des profils capables de concevoir et réaliser des projets multimédias. À Meaux, la spécialisation porte sur le développement web et les dispositifs interactifs."
        action={{ label: "Découvrir le programme", href: "/programme" }}
        illustration={<Mascot variant="laptop" />}
      >
        <dl className="intro-figures" aria-label="Le BUT MMI en chiffres">
          {keyFigures.map((figure) => (
            <div className="intro-figure" key={figure.label}>
              <dt>
                {figure.hint ? figure.label.slice(0, figure.label.lastIndexOf(" ") + 1) : figure.label}
                {figure.hint && (
                  /* Le dernier mot reste collé au « ? » pour qu'il ne passe jamais seul à la ligne */
                  <span className="figure-hint__keep">
                    {figure.label.slice(figure.label.lastIndexOf(" ") + 1)}
                    <span className="figure-hint">
                      <button type="button" className="figure-hint__button" aria-label="Qu’est-ce que c’est ?">
                        ?
                      </button>
                      <span className="figure-hint__text" role="tooltip">
                        {figure.hint}
                      </span>
                    </span>
                  </span>
                )}
              </dt>
              <dd>
                {figure.value !== undefined ? <CountUp value={figure.value} suffix={figure.suffix} /> : figure.text}
              </dd>
            </div>
          ))}
        </dl>
      </PageIntro>
      <section className="container page-section">
        <header className="section-heading">
          <div>
            <span className="eyebrow">Le parcours</span>
            <h2>Deux domaines, un même parcours</h2>
          </div>
        </header>
        <SkillCards skills={skills} />
      </section>
      <section className="page-band">
        <div className="container">
          <span className="eyebrow">Année par année</span>
          <h2>Trois années pour passer de l’idée au projet</h2>
          <YearCarousel years={years} />
        </div>
      </section>
      <section className="container page-section">
        <header className="section-heading">
          <div>
            <span className="eyebrow">En bref</span>
            <h2>La formation en un coup d’œil</h2>
          </div>
        </header>
        <FormationSummary />
      </section>
      <section className="container page-section">
        <header className="section-heading section-heading--mascot">
          <div>
            <span className="eyebrow">Le référentiel national</span>
            <h2>Les 5 compétences du BUT MMI</h2>
          </div>
          <Mascot variant="vr" className="section-mascot" />
        </header>
        <ol className="competence-grid">
          {competences.map((item, index) => (
            <li className={`competence${item.highlight ? " competence--highlight" : ""}`} key={item.name}>
              <span className="competence__number">{index + 1}</span>
              <strong>{item.name}</strong>
              <p>{item.text}</p>
              {item.highlight && <span className="competence__badge">Au cœur du parcours</span>}
            </li>
          ))}
        </ol>
      </section>
      <section className="container page-section" id="programme-2027">
        <header className="section-heading">
          <div>
            <span className="eyebrow">Rentrée 2027</span>
            <h2>Ce qui change avec le nouveau programme</h2>
          </div>
        </header>
        <ul className="change-grid">
          {programmeChanges.map((change) => (
            <li className="change-card" key={change.title}>
              <p className="change-card__switch" aria-hidden="true">
                {change.before && (
                  <>
                    <span>{change.before}</span>
                    <Icon name="arrow" size={26} />
                  </>
                )}
                <strong>{change.after}</strong>
              </p>
              <h3>{change.title}</h3>
              <p className="change-card__text">{change.text}</p>
              {change.tags && (
                <ul className="change-card__tags">
                  {change.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
        <div className="change-same">
          <h3>Ce qui ne change pas</h3>
          <ul>
            {programmeUnchanged.map((item) => (
              <li key={item}>
                <Icon name="check" size={18} />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="container page-section">
        <header className="section-heading">
          <div>
            <span className="eyebrow">Candidater</span>
            <h2>Comment rejoindre le BUT MMI ?</h2>
          </div>
        </header>
        <div className="parcoursup-callout">
          <span className="parcoursup-callout__icon" aria-hidden="true">
            <Icon name="info" size={22} />
          </span>
          <div>
            <strong>La candidature se fait uniquement sur Parcoursup</strong>
            <p>
              Aucun dossier n’est à envoyer directement à l’IUT : tout passe par la plateforme nationale, du vœu
              jusqu’à la réponse d’admission.
            </p>
          </div>
          <a className="button button--primary" href="https://www.parcoursup.gouv.fr/" target="_blank" rel="noreferrer">
            Aller sur Parcoursup
            <Icon name="arrow" size={16} />
          </a>
        </div>
        <div className="admission">
          <ol className="admission-steps">
            {admissionSteps.map((step, index) => (
              <li className="admission-step" key={step.title}>
                <span className="admission-step__number">{index + 1}</span>
                <div>
                  <strong>{step.title}</strong>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <aside className="admission-profile">
            <span className="admission-profile__badge">Ouvert à tous les bacs</span>
            <h3>Le profil recherché</h3>
            <ul>
              {expectations.map((item) => (
                <li key={item}>
                  <Icon name="plus" size={14} />
                  {item}
                </li>
              ))}
            </ul>
            <p>Formation continue : une partie des enseignements peut être validée grâce à l’expérience.</p>
          </aside>
        </div>
      </section>
      <section className="container page-section" id="repare-le-site">
        <header className="section-heading">
          <div>
            <span className="eyebrow">À vous de coder</span>
            <h2>Répare le site</h2>
            <p className="section-heading__lead">
              Développer, c’est le cœur du parcours à Meaux. L’affiche de la JPO a 3 bugs : modifiez le CSS, l’aperçu
              se met à jour en direct et chaque bug corrigé est coché. <HiddenClue id="formation" />
            </p>
          </div>
        </header>
        <FixTheSite />
      </section>
      <section className="container page-section">
        <header className="section-heading section-heading--mascot">
          <div>
            <span className="eyebrow">Et après ?</span>
            <h2>Métiers et poursuites d’études</h2>
          </div>
          <Mascot variant="graduate" className="section-mascot" />
        </header>
        <div className="outlook-grid">
          <article className="card outlook-card">
            <span className="icon-badge icon-badge--purple">
              <Icon name="arrow" size={17} />
            </span>
            <h3>Les métiers visés</h3>
            <ul>
              {careers.map((career) => (
                <li key={career}>{career}</li>
              ))}
            </ul>
            <p>En agence web ou de communication, en start-up, en entreprise de services numériques ou au service communication d’une organisation.</p>
          </article>
          <article className="card outlook-card">
            <span className="icon-badge icon-badge--mint">
              <Icon name="globe" size={17} />
            </span>
            <h3>Les poursuites d’études</h3>
            <ul>
              {studies.map((study) => (
                <li key={study}>{study}</li>
              ))}
            </ul>
            <p>Le BUT confère le grade de licence : il ouvre l’accès aux formations de niveau bac+5.</p>
          </article>
        </div>
      </section>
      <section className="container page-section">
        <Link className="campus-teaser" href="/campus">
          <span className="campus-teaser__text">
            <span className="eyebrow">Le site de Meaux</span>
            <strong>Découvrez les locaux en photos et en vidéos</strong>
            <span>Hall d’accueil, studio de tournage, salle de réalité virtuelle, souvenirs de la JPO 2026…</span>
          </span>
          <span className="campus-teaser__cta">
            Visiter l’IUT de Meaux
            <Icon name="arrow" size={16} />
          </span>
        </Link>
      </section>
      <section className="container page-section page-section--last">
        <div className="closing-card">
          <div>
            <span className="eyebrow">Envie d’en savoir plus ?</span>
            <h2>Venez rencontrer l’équipe et les étudiants</h2>
            <p>Consultez les horaires de la journée ou réservez votre venue.</p>
          </div>
          <div className="button-row">
            <a className="button button--primary" href="/programme">Voir le programme</a>
            <a className="button button--outline" href="/inscription">S’inscrire à la JPO</a>
          </div>
        </div>
      </section>
    </>
  );
}
