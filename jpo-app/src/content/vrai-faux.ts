/*
 * Questions du mini-jeu « Vrai ou faux MMI ».
 *
 * Les réponses reprennent les informations de la page « La formation ».
 * Pour ajouter une question : un identifiant court et unique (il sert aux statistiques
 * du dashboard, ne le changez plus une fois la JPO commencée), l'affirmation, la bonne
 * réponse et une explication d'une ou deux phrases.
 */

export type TrueFalseQuestion = {
  id: string;
  statement: string;
  answer: boolean;
  explanation: string;
};

export const TRUE_FALSE_QUESTIONS: TrueFalseQuestion[] = [
  {
    id: "maths",
    statement: "Il faut être fort en maths pour entrer en MMI.",
    answer: false,
    explanation:
      "Ce qui compte surtout : de la curiosité pour le web, la vidéo ou le graphisme, le goût du travail en équipe, de la rigueur, et un bon niveau en français et en anglais.",
  },
  {
    id: "bac-plus-3",
    statement: "Le BUT MMI est un diplôme de niveau bac+3.",
    answer: true,
    explanation:
      "C’est un diplôme de niveau 6 au RNCP, comme une licence : il se prépare en 3 ans et confère le grade de licence.",
  },
  {
    id: "choix-parcours",
    statement: "À Meaux, on choisit son parcours à la fin de la 1re année.",
    answer: false,
    explanation:
      "À Meaux, on entre directement dans le parcours Développement web et dispositifs interactifs, dès la 1re année.",
  },
  {
    id: "3d-vr",
    statement: "En MMI à Meaux, on fait aussi de la 3D et de la réalité virtuelle.",
    answer: true,
    explanation:
      "En 2e année, on découvre les dispositifs interactifs : 3D, réalité virtuelle et objets connectés. La maquette 3D de l’IUT de la visite virtuelle a été faite par des étudiants !",
  },
  {
    id: "alternance",
    statement: "On peut être en alternance dès la 1re année.",
    answer: false,
    explanation:
      "L’alternance se fait en 3e année : 1 semaine à l’IUT, 1 semaine en entreprise. Elle est même recommandée.",
  },
  {
    id: "stages",
    statement: "On fait au moins 22 semaines de stage en 3 ans.",
    answer: true,
    explanation:
      "Entre 22 et 26 semaines au total : 4 semaines en 1re année, 8 à 12 en 2e année et 12 à 16 en 3e année (hors alternance).",
  },
  {
    id: "ects",
    statement: "Les crédits ECTS, ce sont des notes sur 20.",
    answer: false,
    explanation:
      "Ce sont des points obtenus en validant une partie de la formation : 30 par semestre, 180 pour le diplôme. Ils sont reconnus dans toute l’Europe.",
  },
  {
    id: "quebec",
    statement: "On peut partir étudier un semestre au Québec.",
    answer: true,
    explanation: "Le semestre 4 peut se faire au Québec, sur dossier.",
  },
  {
    id: "parcoursup",
    statement: "On s’inscrit en BUT MMI directement auprès de l’IUT, sans passer par Parcoursup.",
    answer: false,
    explanation:
      "Le BUT MMI se demande uniquement sur Parcoursup, pendant l’année de terminale : aucun dossier n’est à envoyer directement à l’IUT. L’admission se fait sur dossier.",
  },
  {
    id: "bac-plus-5",
    statement: "Après le BUT MMI, on peut continuer ses études jusqu’à bac+5.",
    answer: true,
    explanation:
      "Le grade de licence ouvre l’accès aux masters à l’université et aux écoles d’ingénieurs en admission parallèle (ESIEE, IMAC…).",
  },
  {
    id: "site-etudiants",
    statement: "Le site que vous êtes en train de visiter a été réalisé par des étudiants de MMI.",
    answer: true,
    explanation:
      "Il a été conçu et développé par des étudiants de 3e année, dans le cadre d’un projet (SAÉ 501) : Next.js pour le site, Java Spring Boot pour le serveur.",
  },
  {
    id: "projets-vs-cours",
    statement: "En MMI, on passe plus de temps en projets d’équipe qu’en cours.",
    answer: false,
    explanation:
      "Sur 2 600 h encadrées, environ 2 000 h sont des cours (CM, TD, TP) et 600 h des projets en équipe (SAÉ). Mais les cours sont très pratiques !",
  },
  {
    id: "anglais",
    statement: "L’anglais ne sert à rien en MMI.",
    answer: false,
    explanation:
      "L’anglais est au programme dès la 1re année : la documentation, les outils et beaucoup de métiers du web fonctionnent en anglais.",
  },
];

/** Nombre de questions tirées au sort pour une partie */
export const QUESTIONS_PER_GAME = 8;
