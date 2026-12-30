import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import {
  CONTACT_EMAIL,
  Checklist,
  External,
  Facts,
  InfoSection,
  Tldr,
  Todo,
} from "./info-blocks";

/*
 * Contenu des pages d'informations, écrit d'après ce que fait réellement le site
 * (tables de la base, formulaires, stockage du navigateur, services intégrés).
 * Si le site collecte une nouvelle donnée ou ajoute un service externe, mettez ces textes à jour.
 * Les éléments « À compléter » sont à valider avec l'IUT avant la mise en ligne.
 */

const mail = <a className="info-link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

/* ------------------------------------------------------------------ */
/* Mentions légales                                                    */
/* ------------------------------------------------------------------ */
function MentionsLegales() {
  return (
    <>
      <Tldr
        items={[
          { icon: "info", title: "Édité par l’IUT", text: "Le département MMI de l’IUT de Meaux est responsable du site." },
          { icon: "users", title: "Fait par des étudiants", text: "Conçu et codé par des étudiants de 3e année du BUT MMI." },
          { icon: "shield", title: "Contenus protégés", text: "Textes, logos et images : on demande avant de réutiliser." },
        ]}
      />

      <InfoSection
        number={1}
        icon="info"
        title="Qui édite ce site ?"
        plain="L’université est l’éditeur officiel, et c’est le département MMI de Meaux qui s’occupe du site."
      >
        <Facts
          items={[
            ["Éditeur", "Université Gustave Eiffel, 5 boulevard Descartes, Champs-sur-Marne, 77454 Marne-la-Vallée cedex 2"],
            ["Service responsable", "IUT de Meaux, département MMI, 17 rue Jablinot, 77100 Meaux"],
            ["Téléphone", <a key="tel" className="info-link" href="tel:+33164364406">01 64 36 44 06</a>],
            ["E-mail", mail],
            ["Directrice de la publication", "Corinne Blanquart, présidente de l’Université Gustave Eiffel"],
          ]}
        />
      </InfoSection>

      <InfoSection
        number={2}
        icon="users"
        title="Qui l’a fabriqué ?"
        plain="Ce site est un vrai projet d’étudiants : il montre ce qu’on apprend en BUT MMI."
      >
        <p>
          Le site a été conçu, designé et développé par des étudiants de 3e année du BUT MMI, dans le cadre de
          la SAÉ 501 (situation d’apprentissage et d’évaluation), encadrés par l’équipe pédagogique du
          département.
        </p>
        <Facts
          items={[
            ["L’équipe", "Maxime Monenrat, Rayane Adjaoud, Maïlys Borel et Joachim Toqueville"],
            ["Sous le capot", "Next.js et React pour les pages, Java Spring Boot et une base MariaDB pour les inscriptions et le programme"],
            ["Design", "Maquettes réalisées sur Figma, selon la charte graphique du département"],
          ]}
        />
      </InfoSection>

      <InfoSection
        number={3}
        icon="globe"
        title="Où est-il hébergé ?"
        plain="L’hébergeur, c’est l’entreprise (ou le service) dont les serveurs font tourner le site."
      >
        <Facts
          items={[
            ["Hébergeur du site", "Vercel Inc."],
            ["Adresse", "440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis"],
            ["Contact", <>privacy@vercel.com · <External key="host-contact" href="https://vercel.com">vercel.com</External></>],
            ["Serveur des inscriptions", "Render Services, Inc., 525 Brannan Street, Suite 300, San Francisco, CA 94107, États-Unis"],
            ["Contact du serveur", <>privacy@render.com · <External key="host-back-contact" href="https://render.com">render.com</External></>],
            ["Base de données", "TiDB Cloud, PingCAP (US), Inc., 440 N Wolfe Rd, Sunnyvale, CA 94085, États-Unis"],
            ["Contact de la base", <>legal@pingcap.com · <External key="host-db-contact" href="https://www.pingcap.com">pingcap.com</External></>],
          ]}
        />
      </InfoSection>

      <InfoSection
        number={4}
        icon="shield"
        title="Propriété intellectuelle"
        plain="Envie de réutiliser une image ou un texte du site ? Demandez-nous d’abord, on vous dira si c’est possible."
      >
        <p>
          Les textes, visuels, logos et la charte graphique de ce site appartiennent à l’Université Gustave
          Eiffel, au département MMI ou à leurs auteurs. Toute reproduction, même partielle, sans autorisation
          écrite est interdite.
        </p>
        <Facts
          items={[
            ["Logos", "Université Gustave Eiffel, IUT de Meaux et département MMI"],
            ["Vidéo de l’accueil", "IUT Marne-la-Vallée – JPO 2025, campus de Meaux (YouTube)"],
            ["Photo de l’IUT", "Université Gustave Eiffel / Lionel Lorquin"],
            ["Images 3D et captures de projets", "Étudiants du BUT MMI de Meaux"],
            ["Autres photos", <Todo key="photos">auteurs des photos du réfectoire, des espaces de travail et du studio</Todo>],
          ]}
        />
      </InfoSection>

      <InfoSection
        number={5}
        icon="map"
        title="Liens et services externes"
        plain="Quand vous cliquez vers un autre site, ce sont ses propres règles qui s’appliquent."
      >
        <p>
          Le site intègre des services d’autres sociétés : la vidéo YouTube de l’accueil, la carte Google
          Maps des infos pratiques et la maquette 3D Sketchfab de la visite 360°. Le département MMI n’est pas
          responsable du contenu de ces services ni des sites vers lesquels pointent les liens externes.
        </p>
      </InfoSection>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Confidentialité (RGPD)                                              */
/* ------------------------------------------------------------------ */
const collected: Array<{ data: string; why: string; required: boolean }> = [
  { data: "Prénom et nom", why: "Savoir qui vient et préparer la liste des inscrits.", required: true },
  { data: "Adresse e-mail", why: "Créer votre compte, vous connecter et confirmer votre inscription.", required: true },
  { data: "Mot de passe", why: "Protéger votre compte. Il est chiffré de façon irréversible : même nous, nous ne pouvons pas le lire.", required: true },
  {
    data: "Votre profil et vos centres d’intérêt",
    why: "Savoir si vous êtes lycéen(ne), parent… et ce qui vous attire, pour adapter l’accueil.",
    required: true,
  },
  {
    data: "Les ateliers que vous choisissez",
    why: "Gérer les places et vous prévenir par e-mail si un atelier est annulé.",
    required: false,
  },
  {
    data: "Votre présence à un atelier",
    why: "Compter les participants. Elle est enregistrée seulement si vous scannez le QR code de la salle.",
    required: false,
  },
  {
    data: "Votre avis sur un atelier",
    why: "Améliorer les ateliers. L’équipe enseignante le lit avec votre nom.",
    required: false,
  },
  {
    data: "Réponses au questionnaire de satisfaction",
    why: "Améliorer les prochaines JPO. Il est anonyme : ni nom, ni e-mail. Évitez d’en écrire dans le commentaire.",
    required: false,
  },
  {
    data: "Réponses au mini-jeu « Vrai ou faux »",
    why: "Savoir quelles idées reçues expliquer pendant la JPO. Seuls le numéro de la question et « juste » ou « faux » sont envoyés : rien ne permet de savoir qui a répondu.",
    required: false,
  },
  {
    data: "Pseudo et score des jeux « La chasse aux bugs » et « Les couloirs de l’IUT »",
    why: "Afficher le classement de la journée. Le pseudo est visible par tous : n’utilisez pas votre vrai nom.",
    required: false,
  },
];

const journey: Array<{ icon: "pen" | "lock" | "shield" | "users"; title: string; text: string }> = [
  { icon: "pen", title: "Vous remplissez", text: "le formulaire d’inscription" },
  { icon: "lock", title: "C’est envoyé", text: "au serveur de la JPO" },
  { icon: "shield", title: "C’est rangé", text: "dans la base de données du site" },
  { icon: "users", title: "C’est consulté", text: "par l’équipe organisatrice de la JPO" },
];

const rights: Array<{ icon: "eye" | "pen" | "trash" | "shield"; title: string; text: string }> = [
  { icon: "eye", title: "Voir", text: "Demandez quelles données on a sur vous : on vous envoie tout." },
  { icon: "pen", title: "Corriger", text: "Une faute dans votre nom ? Un nouvel e-mail ? On met à jour." },
  { icon: "trash", title: "Effacer", text: "Vous changez d’avis ? On supprime votre compte et vos données." },
  { icon: "shield", title: "Vous opposer", text: "Vous ne voulez plus qu’on utilise vos données ? Dites-le-nous." },
];

function Confidentialite() {
  return (
    <>
      <Tldr
        items={[
          { icon: "check", title: "Le strict nécessaire", text: "On ne demande que ce qui sert à organiser la JPO." },
          { icon: "lock", title: "Jamais vendu", text: "Vos données ne sont ni vendues, ni louées, ni utilisées pour de la pub." },
          { icon: "shield", title: "Vous gardez la main", text: "Voir, corriger ou supprimer vos données : un e-mail suffit." },
        ]}
      />

      <InfoSection
        number={1}
        icon="info"
        title="Qui s’occupe de vos données ?"
        plain="Si vous avez une question sur vos données, c’est au département MMI qu’il faut écrire."
      >
        <Facts
          items={[
            ["Responsable du traitement", "Université Gustave Eiffel – IUT de Meaux, département MMI"],
            ["Contact", mail],
            ["Déléguée à la protection des données", <a key="dpo" className="info-link" href="mailto:protectiondesdonnees-dpo@univ-eiffel.fr">protectiondesdonnees-dpo@univ-eiffel.fr</a>],
          ]}
        />
      </InfoSection>

      <InfoSection
        number={2}
        icon="eye"
        title="Ce qu’on collecte, et pourquoi"
        plain="Pas de données « au cas où » : chaque information a une raison d’être."
      >
        <div className="info-table" role="table" aria-label="Données collectées">
          <div className="info-table__row info-table__row--head" role="row">
            <span role="columnheader">La donnée</span>
            <span role="columnheader">À quoi elle sert</span>
            <span role="columnheader">Obligatoire ?</span>
          </div>
          {collected.map((row) => (
            <div className="info-table__row" role="row" key={row.data}>
              <strong role="cell">{row.data}</strong>
              <span role="cell">{row.why}</span>
              <span role="cell">
                <span className={`info-pill${row.required ? "" : " info-pill--soft"}`}>
                  {row.required ? "Oui" : "Non, facultatif"}
                </span>
              </span>
            </div>
          ))}
        </div>
        <p>
          <strong>Base légale :</strong> la mission de service public de l’université, qui informe les futurs étudiants
          (article 6.1.e du RGPD). <Todo>à valider avec la déléguée à la protection des données</Todo>
        </p>
      </InfoSection>

      <InfoSection
        number={3}
        icon="map"
        title="Le voyage de vos données"
        plain="Vos informations servent à la JPO et à rien d’autre : pas de revente, pas de partenaire commercial."
      >
        <ol className="info-flow">
          {journey.map((step, i) => (
            <li key={step.title}>
              <span className="info-flow__icon" aria-hidden="true">
                <Icon name={step.icon} size={20} />
              </span>
              <span className="info-flow__step">Étape {i + 1}</span>
              <strong>{step.title}</strong>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
        <p>
          Les pages du site sont hébergées par Vercel, une entreprise américaine. Comme tout hébergeur, elle reçoit
          l’adresse IP de votre appareil, et ces informations peuvent être traitées aux États-Unis. Vercel déclare
          respecter le cadre de protection des données entre l’Union européenne et les États-Unis (Data Privacy
          Framework).
        </p>
        <p>
          Deux autres prestataires interviennent : celui qui stocke les inscriptions et celui qui envoie les e-mails de
          confirmation et d’annulation. <Todo>nom des deux prestataires et pays où sont les données</Todo>
        </p>
      </InfoSection>

      <InfoSection
        number={4}
        icon="clock"
        title="Combien de temps on les garde ?"
        plain="On garde vos données 1 an au maximum après la JPO, puis l’équipe les supprime."
      >
        <p>
          Votre compte, vos ateliers, vos avis et les scores des jeux sont conservés <strong>1 an au maximum</strong>{" "}
          après la JPO : le temps d’en faire le bilan et de préparer la suivante. Vous pouvez demander leur suppression
          avant.
        </p>
        <p>
          Quand vous vous connectez, le site garde votre connexion dans votre navigateur jusqu’à ce que vous
          fermiez l’onglet, et la déconnecte automatiquement quand elle expire.
        </p>
      </InfoSection>

      <InfoSection
        number={5}
        icon="shield"
        title="Vos droits"
        plain="Ce sont vos données : vous pouvez toujours savoir ce qu’on en fait, et changer d’avis."
      >
        <ul className="info-rights">
          {rights.map((right) => (
            <li key={right.title}>
              <span className="info-rights__icon" aria-hidden="true">
                <Icon name={right.icon} size={20} />
              </span>
              <strong>{right.title}</strong>
              <span>{right.text}</span>
            </li>
          ))}
        </ul>
        <p>
          Pour exercer ces droits, écrivez à {mail} en précisant l’adresse e-mail de votre compte. Vous
          recevrez une réponse sous un mois. Vous pouvez aussi écrire à la déléguée à la protection des données de
          l’université. Si la réponse ne vous convient pas, vous pouvez saisir la{" "}
          <External href="https://www.cnil.fr/fr/plaintes">CNIL</External>.
        </p>
      </InfoSection>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Cookies                                                             */
/* ------------------------------------------------------------------ */
const thirdParties: Array<{ name: string; where: string; why: string; policy: string }> = [
  {
    name: "YouTube",
    where: "Accueil",
    why: "La vidéo de fond se charge dès l’ouverture de la page, en mode « confidentialité renforcée ». La vidéo de présentation, plus bas, ne se charge que si vous la lancez.",
    policy: "https://policies.google.com/privacy?hl=fr",
  },
  {
    name: "Google Maps",
    where: "Infos pratiques",
    why: "La carte des bonnes adresses du quartier. Elle se charge quand elle arrive à l’écran.",
    policy: "https://policies.google.com/privacy?hl=fr",
  },
  {
    name: "Sketchfab",
    where: "Visite 360°",
    why: "La maquette 3D des locaux de l’IUT. Elle se charge dès l’ouverture de la page.",
    policy: "https://sketchfab.com/privacy",
  },
];

function Cookies() {
  return (
    <>
      <Tldr
        items={[
          { icon: "check", title: "0 cookie de notre part", text: "Notre site n’en dépose aucun, ni pour la pub, ni pour autre chose." },
          { icon: "chart", title: "0 mesure d’audience", text: "On ne suit pas votre navigation d’une page à l’autre." },
          { icon: "globe", title: "3 services externes", text: "YouTube, Google Maps et Sketchfab peuvent déposer les leurs." },
        ]}
      />

      <InfoSection
        number={1}
        icon="info"
        title="Un cookie, c’est quoi ?"
        plain="Un cookie, c’est un post-it qu’un site colle dans votre navigateur pour se souvenir de vous."
      >
        <p>
          C’est un petit fichier texte enregistré sur votre ordinateur ou votre téléphone quand vous visitez un
          site. Certains sont indispensables (rester connecté), d’autres servent à mesurer l’audience ou à
          afficher de la publicité ciblée. La loi impose de vous demander votre accord pour ces derniers.
        </p>
      </InfoSection>

      <InfoSection
        number={2}
        icon="lock"
        title="Ce que notre site enregistre"
        plain="Pas de cookie, mais trois petites notes gardées dans votre navigateur : votre connexion et vos jeux."
      >
        <div className="info-table info-table--cookies" role="table" aria-label="Éléments enregistrés par le site">
          <div className="info-table__row info-table__row--head" role="row">
            <span role="columnheader">Nom</span>
            <span role="columnheader">À quoi il sert</span>
            <span role="columnheader">Durée</span>
          </div>
          <div className="info-table__row" role="row">
            <strong role="cell">
              <code>jpo-auth</code>
            </strong>
            <span role="cell">
              Garder votre connexion après l’inscription ou la connexion. Elle expire au plus tard au bout
              de 24 heures.
            </span>
            <span role="cell">
              <span className="info-pill">Jusqu’à la fermeture de l’onglet</span>
            </span>
          </div>
          <div className="info-table__row" role="row">
            <strong role="cell">
              <code>jpo-indices</code>
            </strong>
            <span role="cell">Retenir les bugs trouvés dans la chasse aux indices.</span>
            <span role="cell">
              <span className="info-pill">Jusqu’à la remise à zéro</span>
            </span>
          </div>
          <div className="info-table__row" role="row">
            <strong role="cell">
              <code>jpo-chasse317-scores</code>
            </strong>
            <span role="cell">
              Garder votre pseudo et votre score à « La chasse aux bugs », seulement si le serveur des scores ne répond pas.
            </span>
            <span role="cell">
              <span className="info-pill">Jusqu’à effacement</span>
            </span>
          </div>
        </div>
        <p>
          Le premier est indispensable au fonctionnement du compte. Les deux autres servent uniquement aux jeux auxquels
          vous choisissez de jouer. Aucun ne sert à vous suivre.
        </p>
      </InfoSection>

      <InfoSection
        number={3}
        icon="globe"
        title="Les services intégrés"
        plain="Ces services appartiennent à d’autres entreprises : elles reçoivent votre adresse IP et décident de leurs cookies."
      >
        <ul className="info-services">
          {thirdParties.map((service) => (
            <li key={service.name}>
              <div>
                <strong>{service.name}</strong>
                <span className="info-pill info-pill--soft">{service.where}</span>
              </div>
              <p>{service.why}</p>
              <External href={service.policy}>Sa politique de confidentialité</External>
            </li>
          ))}
        </ul>
      </InfoSection>

      <InfoSection
        number={4}
        icon="eye"
        title="Comment bloquer les cookies ?"
        plain="La navigation privée, c’est le plus simple : tout est effacé quand vous fermez la fenêtre."
      >
        <p>Vous pouvez à tout moment refuser ou supprimer les cookies depuis votre navigateur :</p>
        <ul className="info-browsers">
          <li>
            <strong>Chrome</strong>
            <span>Paramètres › Confidentialité et sécurité › Cookies tiers</span>
          </li>
          <li>
            <strong>Firefox</strong>
            <span>Paramètres › Vie privée et sécurité › Cookies et données de sites</span>
          </li>
          <li>
            <strong>Safari</strong>
            <span>Réglages › Confidentialité › Bloquer tous les cookies</span>
          </li>
          <li>
            <strong>Edge</strong>
            <span>Paramètres › Cookies et autorisations de site</span>
          </li>
        </ul>
        <p>Si vous bloquez les cookies tiers, la vidéo, la carte ou la maquette 3D peuvent ne plus s’afficher.</p>
      </InfoSection>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Accessibilité                                                       */
/* ------------------------------------------------------------------ */
const keys: Array<{ keys: string[]; text: string }> = [
  { keys: ["Tab"], text: "Passer au lien ou au bouton suivant" },
  { keys: ["Maj", "Tab"], text: "Revenir au précédent" },
  { keys: ["Entrée"], text: "Ouvrir un lien, valider un bouton" },
  { keys: ["Espace"], text: "Cocher une case, faire défiler la page" },
  { keys: ["Échap"], text: "Fermer le menu sur mobile" },
];

function Accessibilite() {
  return (
    <>
      <Tldr
        items={[
          { icon: "check", title: "Au clavier", text: "Les menus, les formulaires et les boutons s’utilisent sans souris." },
          { icon: "eye", title: "Animations en option", text: "Le site respecte le réglage « réduire les animations »." },
          { icon: "users", title: "Accueil adapté", text: "Prévenez-nous de vos besoins, on s’organise." },
        ]}
      />

      <InfoSection
        number={1}
        icon="info"
        title="Où en est-on ?"
        plain="On fait attention à l’accessibilité depuis le début, mais un vrai audit reste à faire."
      >
        <p>
          Le site n’a pas encore fait l’objet d’un audit selon le RGAA (le référentiel officiel
          d’accessibilité). Il est donc, à ce jour, <strong>non conforme</strong> au sens de la loi, même si de
          nombreux critères sont déjà pris en compte.
        </p>
      </InfoSection>

      <InfoSection
        number={2}
        icon="check"
        title="Ce qu’on a déjà mis en place"
        plain="L’idée : que chacun puisse découvrir la formation, quel que soit son écran, sa vue ou sa façon de naviguer."
      >
        <Checklist
          items={[
            "Une navigation au clavier, avec un repère visible sur l’élément sélectionné",
            "Des contrastes de texte mesurés sur l’accueil et la page Formation (niveau AA)",
            "Des graphiques dont les chiffres sont toujours écrits en texte",
            "Des animations et une vidéo de fond coupées si votre appareil demande de réduire les animations",
            "Une page déclarée en français, pour une bonne prononciation par les lecteurs d’écran",
            "Des formulaires avec des champs clairement nommés et des messages d’erreur explicites",
          ]}
        />
      </InfoSection>

      <InfoSection
        number={3}
        icon="pen"
        title="Ce qui peut encore coincer"
        plain="Si quelque chose vous bloque, dites-le-nous : c’est comme ça qu’on améliore le site."
      >
        <ul className="info-issues">
          <li>
            <strong>La carte Google Maps</strong>
            <span>Difficile à utiliser au clavier. Les adresses sont aussi écrites en texte à côté.</span>
          </li>
          <li>
            <strong>La maquette 3D (visite 360°)</strong>
            <span>Pas lisible par un lecteur d’écran. Chaque salle est décrite en texte.</span>
          </li>
          <li>
            <strong>Les jeux et le plan 3D</strong>
            <span>Pas lisibles par un lecteur d’écran. Les jeux ne donnent aucune information utile à votre visite.</span>
          </li>
          <li>
            <strong>La vidéo de l’accueil</strong>
            <span>Décorative et sans son : elle n’apporte pas d’information qui manque ailleurs.</span>
          </li>
        </ul>
      </InfoSection>

      <InfoSection number={4} icon="menu" title="Les raccourcis clavier utiles">
        <ul className="info-keys">
          {keys.map((item) => (
            <li key={item.text}>
              <span className="info-keys__combo">
                {item.keys.map((key, i) => (
                  <span key={key}>
                    {i > 0 && <span className="info-keys__plus">+</span>}
                    <kbd>{key}</kbd>
                  </span>
                ))}
              </span>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      </InfoSection>

      <InfoSection
        number={5}
        icon="pin"
        title="Le jour J, sur place"
        plain="Un fauteuil, une poussette, un besoin particulier ? Prévenez-nous avant de venir, on vous accueille au mieux."
      >
        <Facts
          items={[
            ["Accès au bâtiment", <Todo key="pmr">entrée accessible, ascenseurs, places de parking PMR</Todo>],
            ["Vous avez un besoin particulier ?", <>Écrivez-nous avant la JPO à {mail}</>],
          ]}
        />
      </InfoSection>

      <InfoSection
        number={6}
        icon="mail"
        title="Signaler un problème"
        plain="Écrivez-nous d’abord ; si rien ne bouge, le Défenseur des droits peut vous aider."
      >
        <p>
          Si un contenu vous est inaccessible, écrivez à {mail} en indiquant la page concernée : nous vous
          proposerons une alternative. Si vous n’obtenez pas de réponse satisfaisante, vous pouvez contacter le{" "}
          <External href="https://formulaire.defenseurdesdroits.fr/">Défenseur des droits</External>.
        </p>
      </InfoSection>
    </>
  );
}

/* ------------------------------------------------------------------ */

export const infoPages: Record<
  string,
  { title: string; intro: string; Content: () => ReactNode }
> = {
  "mentions-legales": {
    title: "Mentions légales",
    intro: "Qui publie ce site, qui l’a fabriqué et où il est hébergé. Les infos officielles, en version lisible.",
    Content: MentionsLegales,
  },
  confidentialite: {
    title: "Vos données personnelles",
    intro: "Ce qu’on fait de ce que vous nous confiez en vous inscrivant à la JPO, et comment garder la main dessus.",
    Content: Confidentialite,
  },
  cookies: {
    title: "Les cookies",
    intro: "Ce que le site enregistre sur votre appareil (spoiler : presque rien).",
    Content: Cookies,
  },
  accessibilite: {
    title: "Accessibilité",
    intro: "Nous voulons que la JPO soit accessible à toutes et à tous, en ligne comme sur place.",
    Content: Accessibilite,
  },
};
