import type { EventType } from "@/lib/admin-types";

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  ACCUEIL: "Accueil",
  PRESENTATION: "Présentation",
  ATELIER: "Atelier",
  VISITE: "Visite",
  DEMO: "Démonstration",
  RENCONTRE: "Rencontre",
};

export function formatEventTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

export function getEventDurationMinutes(start: string, end: string) {
  const minutes = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60_000);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : null;
}

export function formatEventDuration(start: string, end: string) {
  const minutes = getEventDurationMinutes(start, end);
  if (minutes === null) return "Durée à préciser";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes === 0 ? `${hours} h` : `${hours} h ${remainingMinutes} min`;
}
