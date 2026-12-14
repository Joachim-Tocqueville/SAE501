export const EVENT_TYPES = [
  "ACCUEIL",
  "PRESENTATION",
  "ATELIER",
  "VISITE",
  "DEMO",
  "RENCONTRE",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export type EventDTO = {
  id: number;
  titre: string;
  description: string | null;
  type: EventType;
  dateDebut: string;
  dateFin: string;
  lieu: string | null;
  capaciteMax: number | null;
  nombreInscrits: number;
  placesRestantes: number | null;
  inscrit?: boolean;
};

export type ParticipantAdminDTO = {
  id: number;
  email: string;
  nom: string;
  prenom: string;
  raison: string | null;
  verifier: boolean | null;
  nombreInscriptions: number;
  ateliers?: EventDTO[];
};

function isEventType(value: unknown): value is EventType {
  return EVENT_TYPES.some((type) => type === value);
}

export function isEventDTO(value: unknown): value is EventDTO {
  if (typeof value !== "object" || value === null) return false;

  return (
    "id" in value &&
    typeof value.id === "number" &&
    "titre" in value &&
    typeof value.titre === "string" &&
    "description" in value &&
    (typeof value.description === "string" || value.description === null) &&
    "type" in value &&
    isEventType(value.type) &&
    "dateDebut" in value &&
    typeof value.dateDebut === "string" &&
    "dateFin" in value &&
    typeof value.dateFin === "string" &&
    "lieu" in value &&
    (typeof value.lieu === "string" || value.lieu === null) &&
    "capaciteMax" in value &&
    "nombreInscrits" in value &&
    typeof value.nombreInscrits === "number" &&
    "placesRestantes" in value &&
    ((value.capaciteMax === null && value.placesRestantes === null) ||
      (typeof value.capaciteMax === "number" && typeof value.placesRestantes === "number")) &&
    (!("inscrit" in value) || typeof value.inscrit === "boolean")
  );
}

export function isParticipantAdminDTO(value: unknown): value is ParticipantAdminDTO {
  if (typeof value !== "object" || value === null) return false;

  return (
    "id" in value &&
    typeof value.id === "number" &&
    "email" in value &&
    typeof value.email === "string" &&
    "nom" in value &&
    typeof value.nom === "string" &&
    "prenom" in value &&
    typeof value.prenom === "string" &&
    "raison" in value &&
    (typeof value.raison === "string" || value.raison === null) &&
    "verifier" in value &&
    (typeof value.verifier === "boolean" || value.verifier === null) &&
    "nombreInscriptions" in value &&
    typeof value.nombreInscriptions === "number" &&
    (!("ateliers" in value) ||
      (Array.isArray(value.ateliers) && value.ateliers.every(isEventDTO)))
  );
}

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  ACCUEIL: "Accueil",
  PRESENTATION: "Présentation",
  ATELIER: "Atelier",
  VISITE: "Visite",
  DEMO: "Démonstration",
  RENCONTRE: "Rencontre",
};

/** Taux de remplissage d'un atelier (0 à 1), ou null si la capacité est illimitée */
export function fillRate(event: EventDTO) {
  if (event.capaciteMax === null || event.capaciteMax <= 0) return null;
  return Math.min(event.nombreInscrits / event.capaciteMax, 1);
}

/** Statistiques du mini-jeu « Vrai ou faux » (GET /api/admin/quiz/statistiques) */
export type QuizStatDTO = {
  questionId: string;
  total: number;
  correctes: number;
  /** Renvoyés par le back depuis que les questions sont en base */
  affirmation?: string;
  reponse?: boolean;
  active?: boolean;
};

export function isQuizStatDTO(value: unknown): value is QuizStatDTO {
  return (
    typeof value === "object" &&
    value !== null &&
    "questionId" in value &&
    typeof value.questionId === "string" &&
    "total" in value &&
    typeof value.total === "number" &&
    "correctes" in value &&
    typeof value.correctes === "number"
  );
}
