"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { EventRegistration } from "@/components/programme/event-registration";
import {
  EVENT_TYPE_LABELS,
  formatEventDuration,
  formatEventTime,
} from "@/lib/event-format";
import { useEvents } from "@/lib/use-events";

const INITIAL_EVENT_COUNT = 4;

export function ProgrammeEvents() {
  const result = useEvents();
  const [showAllEvents, setShowAllEvents] = useState(false);

  if (result.status === "loading") {
    return <p role="status">Chargement des événements…</p>;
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
  const visibleEvents = showAllEvents ? events : events.slice(0, INITIAL_EVENT_COUNT);
  const hiddenEventCount = events.length - visibleEvents.length;

  return (
    <>
      <div className="schedule-list">
        {visibleEvents.map((event) => (
          <article className="card schedule-item" key={event.id}>
            <time className="schedule-time" dateTime={event.dateDebut}>
              <span className="schedule-time__label">Début</span>
              <strong>{formatEventTime(event.dateDebut)}</strong>
              <span>{formatEventDuration(event.dateDebut, event.dateFin)}</span>
            </time>
            <div className="schedule-copy">
              <span className="schedule-type">{EVENT_TYPE_LABELS[event.type]}</span>
              <h3>{event.titre}</h3>
              {event.description && <p className="schedule-description">{event.description}</p>}
              {event.lieu && (
                <p className="schedule-location">
                  <Icon name="pin" size={13} />
                  {event.lieu}
                </p>
              )}
            </div>
            <EventRegistration event={event} variant="schedule" />
          </article>
        ))}
      </div>
      {events.length > INITIAL_EVENT_COUNT && (
        <button
          className="button button--outline button--small schedule-toggle"
          type="button"
          aria-expanded={showAllEvents}
          onClick={() => setShowAllEvents((showAll) => !showAll)}
        >
          {showAllEvents
            ? "Réduire le programme"
            : `Afficher les ${hiddenEventCount} autres événements`}
        </button>
      )}
    </>
  );
}
