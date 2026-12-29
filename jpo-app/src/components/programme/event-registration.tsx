"use client";

import { useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";
import { fillRate, isEventDTO, type EventDTO } from "@/lib/admin-types";
import {
  clearAuthSession,
  getAuthRoleSnapshot,
  readAuthSession,
  subscribeAuthSession,
} from "@/lib/auth-session";
import { API_URL } from "@/lib/api";

type EventRegistrationProps = {
  event: EventDTO;
  variant: "activity" | "schedule";
};

async function getApiErrorMessage(response: Response) {
  const payload: unknown = await response.json().catch(() => null);
  if (typeof payload !== "object" || payload === null || !("message" in payload)) {
    return null;
  }
  return typeof payload.message === "string" ? payload.message : null;
}

export function EventRegistration({ event: initialEvent, variant }: EventRegistrationProps) {
  const role = useSyncExternalStore(
    subscribeAuthSession,
    getAuthRoleSnapshot,
    () => "anonymous",
  );
  const [updatedEvent, setUpdatedEvent] = useState<EventDTO | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const event = updatedEvent?.id === initialEvent.id ? updatedEvent : initialEvent;
  const capacityRate = fillRate(event);
  const capacityLevel =
    capacityRate === null ? "none" : capacityRate >= 1 ? "full" : capacityRate >= 0.75 ? "high" : "ok";

  async function register() {
    const session = readAuthSession();
    if (!session || session.role !== "PARTICIPANT") {
      setErrorMessage("Connectez-vous avec un compte participant pour vous inscrire.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    let response: Response;
    try {
      response = await fetch(
        `${API_URL}/participant/evenements/${event.id}/inscription`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${session.token}` },
        },
      );
    } catch {
      setErrorMessage("Impossible de joindre le serveur pour vous inscrire.");
      setIsSubmitting(false);
      return;
    }

    if (response.status === 401 || response.status === 403) {
      clearAuthSession(session.token);
    }
    if (!response.ok) {
      const apiError = await getApiErrorMessage(response);
      setErrorMessage(
        apiError ?? `L’inscription a échoué (erreur ${response.status}).`,
      );
      setIsSubmitting(false);
      return;
    }

    const payload: unknown = await response.json().catch(() => null);
    if (!isEventDTO(payload)) {
      setErrorMessage("Le serveur a renvoyé un format d’événement inattendu.");
      setIsSubmitting(false);
      return;
    }

    setUpdatedEvent(payload);
    setSuccessMessage(`Inscription confirmée pour « ${event.titre} ».`);
    setIsSubmitting(false);
  }

  return (
    <div className={`event-registration event-registration--${variant}`}>
      <p className="event-registration__seats">
        <Icon name="users" size={12} />
        {variant === "schedule" && event.capaciteMax !== null
          ? `${event.nombreInscrits} inscrit${event.nombreInscrits === 1 ? "" : "s"} / ${event.capaciteMax} · ${event.placesRestantes ?? 0} place${event.placesRestantes === 1 ? "" : "s"} restante${event.placesRestantes === 1 ? "" : "s"}`
          : variant === "schedule"
            ? `${event.nombreInscrits} inscrit${event.nombreInscrits === 1 ? "" : "s"}`
            : event.placesRestantes === null
              ? "Places illimitées"
              : `${event.placesRestantes} place${event.placesRestantes === 1 ? "" : "s"} restante${event.placesRestantes === 1 ? "" : "s"}`}
      </p>
      {variant === "schedule" &&
        (capacityRate === null ? (
          <span className="event-registration__unlimited">Capacité illimitée</span>
        ) : (
          <div
            className={`dash-bar dash-bar--${capacityLevel} event-registration__capacity-bar`}
            role="progressbar"
            aria-label={`Places réservées pour ${event.titre}`}
            aria-valuemin={0}
            aria-valuemax={event.capaciteMax ?? 0}
            aria-valuenow={event.nombreInscrits}
          >
            <span style={{ width: `${Math.max(capacityRate * 100, 2)}%` }} />
          </div>
        ))}
      {role === "PARTICIPANT" &&
        (event.inscrit ? (
          <span className="event-registration__status">Déjà inscrit</span>
        ) : (
          <button
            className="button button--primary button--small event-registration__button"
            type="button"
            disabled={isSubmitting || event.placesRestantes === 0}
            onClick={() => void register()}
          >
            {isSubmitting
              ? "Inscription…"
              : event.placesRestantes === 0
                ? "Complet"
                : "S’inscrire"}
          </button>
        ))}
      {errorMessage && (
        <p className="form-message form-message--error" role="alert">
          {errorMessage}
        </p>
      )}
      {successMessage && <p className="event-registration__success" role="status">{successMessage}</p>}
    </div>
  );
}
