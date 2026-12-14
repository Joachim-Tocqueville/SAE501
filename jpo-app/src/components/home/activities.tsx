"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import {
  EVENT_TYPE_LABELS,
  formatEventDuration,
  formatEventTime,
} from "@/lib/event-format";
import { EventRegistration } from "@/components/programme/event-registration";
import { useAuthenticatedEvents } from "@/lib/use-authenticated-events";

export function Activities() {
  const result = useAuthenticatedEvents();
  const events =
    result.status === "ready"
      ? result.events
          .sort((first, second) => first.dateDebut.localeCompare(second.dateDebut))
          .slice(0, 3)
      : [];

  return (
    <section className="container section activities-section">
      <header className="section-heading section-heading--action">
        <div>
          <span className="eyebrow">En ce moment</span>
          <h2>Prochaines activités</h2>
        </div>
        <Link className="button button--outline button--small" href="/programme">
          <Icon name="calendar" size={13} />
          Tout le programme
        </Link>
      </header>

      {result.status === "loading" && <p role="status">Chargement des activités…</p>}
      {result.status === "unauthenticated" && (
        <div className="event-list-message">
          <p>Connectez-vous pour consulter les prochaines activités.</p>
          <Link className="button button--primary button--small" href="/inscription#connexion">
            Se connecter
          </Link>
        </div>
      )}
      {result.status === "error" && (
        <p className="form-message form-message--error" role="alert">
          {result.errorMessage}
        </p>
      )}
      {result.status === "ready" &&
        (events.length === 0 ? (
          <p className="event-list-message">Aucune activité n’est programmée pour le moment.</p>
        ) : (
          <div className="activity-grid">
            {events.map((event) => (
              <article className="card activity-card" key={event.id}>
                <div className="activity-time">
                  <strong>{formatEventTime(event.dateDebut)}</strong>
                  <span>{formatEventDuration(event.dateDebut, event.dateFin)}</span>
                </div>
                <div className="activity-info">
                  <span className="activity-tag activity-tag--upcoming">
                    <span />
                    {EVENT_TYPE_LABELS[event.type]}
                  </span>
                  <h3>{event.titre}</h3>
                  {event.lieu && (
                    <p>
                      <Icon name="pin" size={12} />
                      {event.lieu}
                    </p>
                  )}
                  <EventRegistration event={event} variant="activity" />
                </div>
              </article>
            ))}
          </div>
        ))}
    </section>
  );
}
