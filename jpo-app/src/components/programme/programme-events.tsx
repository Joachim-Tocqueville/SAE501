"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import {
  EVENT_TYPE_LABELS,
  formatEventDuration,
  formatEventTime,
} from "@/lib/event-format";
import { useAuthenticatedEvents } from "@/lib/use-authenticated-events";

export function ProgrammeEvents() {
  const result = useAuthenticatedEvents();

  if (result.status === "loading") {
    return <p role="status">Chargement des événements…</p>;
  }
  if (result.status === "unauthenticated") {
    return (
      <div className="event-list-message">
        <p>Connectez-vous pour consulter le programme de la journée.</p>
        <Link className="button button--primary button--small" href="/inscription#connexion">
          Se connecter
        </Link>
      </div>
    );
  }
  if (result.status === "error") {
    return (
      <p className="form-message form-message--error" role="alert">
        {result.errorMessage}
      </p>
    );
  }
  if (result.events.length === 0) {
    return <p className="event-list-message">Aucun événement n’est programmé pour le moment.</p>;
  }

  const events = [...result.events].sort((first, second) =>
    first.dateDebut.localeCompare(second.dateDebut),
  );

  return (
    <div className="schedule-list">
      {events.map((event) => (
        <article className="card schedule-item" key={event.id}>
          <div className="schedule-time">
            <strong>{formatEventTime(event.dateDebut)}</strong>
            <span>{formatEventDuration(event.dateDebut, event.dateFin)}</span>
          </div>
          <div className="schedule-copy">
            <span className="schedule-type">{EVENT_TYPE_LABELS[event.type]}</span>
            <h3>{event.titre}</h3>
            {event.lieu && (
              <p>
                <Icon name="pin" size={13} />
                {event.lieu}
              </p>
            )}
          </div>
          <Link className="button button--outline button--small" href="/itineraire#activites">
            Composer
          </Link>
        </article>
      ))}
    </div>
  );
}
