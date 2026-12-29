import { TRUE_FALSE_QUESTIONS, type TrueFalseQuestion } from "@/content/vrai-faux";
import { API_URL } from "@/lib/api";

/*
 * Questions du « Vrai ou faux » stockées côté serveur (modifiables depuis le dashboard).
 * Si le serveur ne répond pas, le site garde la liste écrite dans src/content/vrai-faux.ts.
 */

export const QUIZ_API = API_URL;

/** Une question telle que renvoyée par le back */
export type QuizQuestionDTO = {
  id: number;
  code: string;
  affirmation: string;
  reponse: boolean;
  explication: string;
  active: boolean;
};

/** Corps envoyé pour créer ou modifier une question */
export type QuizQuestionRequest = {
  affirmation: string;
  reponse: boolean;
  explication: string;
  active: boolean;
};

export function isQuizQuestionDTO(value: unknown): value is QuizQuestionDTO {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "code" in value &&
    typeof value.code === "string" &&
    "affirmation" in value &&
    typeof value.affirmation === "string" &&
    "reponse" in value &&
    typeof value.reponse === "boolean" &&
    "explication" in value &&
    typeof value.explication === "string" &&
    "active" in value &&
    typeof value.active === "boolean"
  );
}

export function toTrueFalseQuestion(question: QuizQuestionDTO): TrueFalseQuestion {
  return {
    id: question.code,
    statement: question.affirmation,
    answer: question.reponse,
    explanation: question.explication,
  };
}

/**
 * Questions proposées aux visiteurs. Renvoie la liste locale si le serveur est injoignable,
 * répond une erreur ou n'a aucune question active.
 */
export async function fetchQuizQuestions(signal?: AbortSignal): Promise<TrueFalseQuestion[]> {
  try {
    const response = await fetch(`${QUIZ_API}/quiz/questions`, { signal });
    if (!response.ok) return TRUE_FALSE_QUESTIONS;
    const payload: unknown = await response.json();
    if (!Array.isArray(payload) || !payload.every(isQuizQuestionDTO) || payload.length === 0) {
      return TRUE_FALSE_QUESTIONS;
    }
    return payload.map(toTrueFalseQuestion);
  } catch {
    return TRUE_FALSE_QUESTIONS;
  }
}
