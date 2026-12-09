"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { formatEventTime, getEventDurationMinutes } from "@/lib/event-format";
import { useAuthenticatedEvents } from "@/lib/use-authenticated-events";

export function ItineraryPlanner() {
  const [selectedStops, setSelectedStops] = useState<number[]>([]);
  const result = useAuthenticatedEvents();

  function toggleStop(id: number) {
    setSelectedStops((current) =>
      current.includes(id) ? current.filter((stopId) => stopId !== id) : [...current, id],
    );
  }

  if (result.status === "loading") {
    return <p role="status">Chargement des événements…</p>;
  }
  if (result.status === "unauthenticated") {
    return (
      <div className="event-list-message">
        <p>Connectez-vous pour composer votre itinéraire à partir des événements de la journée.</p>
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

  const events = [...result.events].sort((first, second) =>
    first.dateDebut.localeCompare(second.dateDebut),
  );
  const selected = events.filter((event) => selectedStops.includes(event.id));
  const totalMinutes = selected.reduce((total, event) => {
    const duration = (new Date(event.dateFin).getTime() - new Date(event.dateDebut).getTime()) / 60_000;
    return total + (Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 0);
  }, 0);

  return (
    <div className="planner-layout">
      <section className="planner-list" id="activites" aria-labelledby="planner-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">À vous de choisir</span>
            <h2 id="planner-title">Les activités</h2>
          </div>
          <span className="selection-count">{selected.length} sélectionnée(s)</span>
        </div>
        {events.length > 0 ? (
          <>
            <div className="planner-stops">
              {events.map((event) => (
                <label className="planner-stop card" key={event.id}>
                  <input
                    type="checkbox"
                    checked={selectedStops.includes(event.id)}
                    onChange={() => toggleStop(event.id)}
                  />
                  <span className="planner-stop__time">{formatEventTime(event.dateDebut)}</span>
                  <span className="planner-stop__details">
                    <strong>{event.titre}</strong>
                    <small>
                      <Icon name="pin" size={12} />
                      {event.lieu ?? "Lieu à préciser"}
                      {" · "}
                      {getEventDurationMinutes(event.dateDebut, event.dateFin) ?? "Durée à préciser"}
                    </small>
                  </span>
                </label>
              ))}
            </div>
            <div className="planner-summary">
              <strong>Mon parcours</strong>
              <span>
                {selected.length} activité(s) · {totalMinutes} minutes d’activité
              </span>
              {selected.length === 0 && <small>Ajoutez une activité pour composer votre visite.</small>}
            </div>
          </>
        ) : (
          <p className="event-list-message">Aucun événement n’est programmé pour le moment.</p>
        )}
      </section>
    </div>
  );
}
