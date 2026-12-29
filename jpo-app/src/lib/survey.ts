/** Questionnaire de satisfaction : choix proposés (mêmes codes que les enums du back) */

export const DISCOVERY_OPTIONS = [
  { value: "LYCEE", label: "Lycée" },
  { value: "RESEAUX_SOCIAUX", label: "Réseaux sociaux" },
  { value: "PROCHE", label: "Proche" },
  { value: "AUTRE", label: "Autre" },
] as const;

export const SPACE_OPTIONS = [
  { value: "SALLES_DE_COURS", label: "Salles de cours" },
  { value: "STUDIO_AUDIOVISUEL", label: "Studio audiovisuel" },
  { value: "LABO_VR", label: "Labo VR" },
  { value: "ESPACE_PROJETS", label: "Espace projets" },
] as const;

export const RATING_OPTIONS = [
  { value: "TRES_SATISFAISANT", label: "Très satisfaisant" },
  { value: "SATISFAISANT", label: "Satisfaisant" },
  { value: "A_AMELIORER", label: "À améliorer" },
] as const;

/** Une réponse renvoyée par GET /api/admin/questionnaire */
export type SurveyResponse = {
  id: number;
  decouverte: string;
  espaces: string[];
  accueil: string;
  commentaire: string | null;
  date: string;
};

export function isSurveyResponse(value: unknown): value is SurveyResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "decouverte" in value &&
    typeof value.decouverte === "string" &&
    "espaces" in value &&
    Array.isArray(value.espaces) &&
    value.espaces.every((item) => typeof item === "string") &&
    "accueil" in value &&
    typeof value.accueil === "string" &&
    "commentaire" in value &&
    (typeof value.commentaire === "string" || value.commentaire === null) &&
    "date" in value &&
    typeof value.date === "string"
  );
}
