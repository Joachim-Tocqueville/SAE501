"use client";

import { CountUp } from "@/components/ui/count-up";
import { useEvents } from "@/lib/use-events";

/** Nombre d'activités publiées dans le dashboard. Rien ne s'affiche si le serveur ne répond pas. */
export function ActivityCount() {
  const { status, events } = useEvents();
  if (status !== "ready" || events.length === 0) return null;
  return (
    <div>
      <strong>
        <CountUp value={events.length} />
      </strong>
      <span>{events.length > 1 ? "activités" : "activité"} au programme</span>
    </div>
  );
}
