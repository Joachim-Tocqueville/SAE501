"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  clearAuthSession,
  getAuthRoleSnapshot,
  readAuthSession,
  subscribeAuthSession,
  type AuthRole,
} from "@/lib/auth-session";
import { isEventDTO, type EventDTO } from "@/lib/admin-types";

type LoadedEvents = {
  role: AuthRole;
  events: EventDTO[];
  errorMessage: string | null;
};

type AuthenticatedEventsResult =
  | { status: "loading"; events: []; errorMessage: "" }
  | { status: "unauthenticated"; events: []; errorMessage: "" }
  | { status: "error"; events: []; errorMessage: string }
  | { status: "ready"; events: EventDTO[]; errorMessage: "" };

export function useAuthenticatedEvents(): AuthenticatedEventsResult {
  const role = useSyncExternalStore<AuthRole | "anonymous" | "loading">(
    subscribeAuthSession,
    getAuthRoleSnapshot,
    () => "loading",
  );
  const [loaded, setLoaded] = useState<LoadedEvents | null>(null);

  useEffect(() => {
    if (role !== "ADMIN" && role !== "PARTICIPANT") return;

    const session = readAuthSession();
    if (!session || session.role !== role) return;

    const requestedRole: AuthRole = role;
    const token = session.token;
    const controller = new AbortController();
    const endpoint =
      requestedRole === "ADMIN"
        ? "http://localhost:8080/api/admin/evenements"
        : "http://localhost:8080/api/participant/evenements";

    async function loadEvents() {
      try {
        const response = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) {
          clearAuthSession(token);
        }
        if (!response.ok) {
          setLoaded({
            role: requestedRole,
            events: [],
            errorMessage: `Impossible de charger les événements (erreur ${response.status}).`,
          });
          return;
        }

        const payload: unknown = await response.json();
        if (!Array.isArray(payload) || !payload.every(isEventDTO)) {
          setLoaded({
            role: requestedRole,
            events: [],
            errorMessage: "Le serveur a renvoyé un format d’événements inattendu.",
          });
          return;
        }

        setLoaded({ role: requestedRole, events: payload, errorMessage: null });
      } catch {
        if (!controller.signal.aborted) {
          setLoaded({
            role: requestedRole,
            events: [],
            errorMessage: "Impossible de joindre le serveur pour charger les événements.",
          });
        }
      }
    }

    void loadEvents();
    return () => controller.abort();
  }, [role]);

  if (role === "loading") return { status: "loading", events: [], errorMessage: "" };
  if (role === "anonymous") return { status: "unauthenticated", events: [], errorMessage: "" };
  if (!loaded || loaded.role !== role) {
    return { status: "loading", events: [], errorMessage: "" };
  }
  if (loaded.errorMessage) {
    return { status: "error", events: [], errorMessage: loaded.errorMessage };
  }
  return { status: "ready", events: loaded.events, errorMessage: "" };
}
