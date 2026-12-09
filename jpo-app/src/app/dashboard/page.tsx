"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { EventManager } from "@/components/admin/event-manager";
import { ParticipantManager } from "@/components/admin/participant-manager";
import { Icon } from "@/components/ui/icon";
import {
  isEventDTO,
  isParticipantAdminDTO,
  type EventDTO,
  type ParticipantAdminDTO,
} from "@/lib/admin-types";
import {
  clearAuthSession,
  getAuthRoleSnapshot,
  readAuthSession,
  subscribeAuthSession,
} from "@/lib/auth-session";

type DashboardData = {
  participants: ParticipantAdminDTO[];
  ateliers: EventDTO[];
};

const dashboardSections = [
  { id: "statistics", label: "Statistiques", icon: "chart" },
  { id: "events", label: "Événements", icon: "calendar" },
  { id: "users", label: "Gestion des utilisateurs", icon: "users" },
] as const;

type DashboardSection = (typeof dashboardSections)[number]["id"];

const sectionContent: Record<DashboardSection, { title: string; description: string }> = {
  statistics: {
    title: "Statistiques",
    description: "Vue d’ensemble des inscriptions et des ateliers de la journée portes ouvertes.",
  },
  events: {
    title: "Événements",
    description: "Crée et gère les ateliers de la journée portes ouvertes.",
  },
  users: {
    title: "Gestion des utilisateurs",
    description: "Consulte, recherche et gère les comptes des participants.",
  },
};

function getAtelierCapacityLabel(atelier: EventDTO) {
  const inscrits = `${atelier.nombreInscrits} inscrit${atelier.nombreInscrits === 1 ? "" : "s"}`;
  if (atelier.capaciteMax === null) {
    return `${inscrits} · capacité illimitée`;
  }

  const placesRestantes = atelier.placesRestantes ?? 0;
  return `${inscrits} · ${placesRestantes} place${placesRestantes === 1 ? "" : "s"} restante${placesRestantes === 1 ? "" : "s"}`;
}

export default function DashboardPage() {
  const role = useSyncExternalStore(
    subscribeAuthSession,
    getAuthRoleSnapshot,
    () => "loading",
  );
  const [data, setData] = useState<DashboardData | null>(null);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeSection, setActiveSection] = useState<DashboardSection>("statistics");

  function updateAteliers(ateliers: EventDTO[]) {
    setData((current) => (current ? { ...current, ateliers } : current));
    setLoadedAt(Date.now());
  }

  useEffect(() => {
    if (role !== "ADMIN") return;

    const session = readAuthSession();
    if (!session || session.role !== "ADMIN") return;

    const token = session.token;
    const controller = new AbortController();
    async function loadDashboard() {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [participantsResponse, ateliersResponse] = await Promise.all([
          fetch("http://localhost:8080/api/admin/participants", {
            headers,
            signal: controller.signal,
          }),
          fetch("http://localhost:8080/api/admin/evenements", {
            headers,
            signal: controller.signal,
          }),
        ]);

        if (!participantsResponse.ok || !ateliersResponse.ok) {
          const status = !participantsResponse.ok
            ? participantsResponse.status
            : ateliersResponse.status;
          if (status === 401 || status === 403) clearAuthSession(token);
          setErrorMessage(
            status === 401 || status === 403
              ? "Votre session admin a expiré ou n’a pas les droits requis. Reconnectez-vous."
              : `Impossible de charger le dashboard (erreur ${status}).`,
          );
          return;
        }

        const [participants, ateliers]: [unknown, unknown] = await Promise.all([
          participantsResponse.json(),
          ateliersResponse.json(),
        ]);
        if (
          !Array.isArray(participants) ||
          !participants.every(isParticipantAdminDTO) ||
          !Array.isArray(ateliers) ||
          !ateliers.every(isEventDTO)
        ) {
          setErrorMessage("Le serveur a renvoyé un format de données inattendu.");
          return;
        }

        setLoadedAt(Date.now());
        setData({ participants, ateliers });
      } catch {
        if (!controller.signal.aborted) {
          setErrorMessage("Impossible de joindre le serveur pour charger le dashboard.");
        }
      }
    }

    void loadDashboard();
    return () => controller.abort();
  }, [role]);

  const upcomingAteliers =
    data && loadedAt !== null
      ? data.ateliers
          .filter((atelier) => new Date(atelier.dateDebut).getTime() >= loadedAt)
          .slice(0, 3)
      : [];

  return (
    <section className="container page-section admin-dashboard">
      <span className="eyebrow">Espace administrateur</span>
      <h1>Tableau de bord</h1>
      {role === "loading" ? (
        <p role="status">Vérification de la session…</p>
      ) : role !== "ADMIN" ? (
        <div className="admin-dashboard__message">
          <p role="alert">Cette page est réservée aux administrateurs.</p>
          <Link className="button button--primary" href="/inscription#connexion">
            Se reconnecter
          </Link>
        </div>
      ) : (
        <div className="admin-dashboard__layout">
          <aside className="admin-dashboard__sidebar">
            <nav aria-label="Menu du dashboard">
              {dashboardSections.map((section) => (
                <button
                  className={
                    activeSection === section.id
                      ? "admin-dashboard__nav-link is-active"
                      : "admin-dashboard__nav-link"
                  }
                  type="button"
                  aria-current={activeSection === section.id ? "page" : undefined}
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                >
                  <Icon name={section.icon} size={19} />
                  <span>{section.label}</span>
                </button>
              ))}
            </nav>
            <Link className="admin-dashboard__back" href="/">
              <Icon name="arrowLeft" size={18} />
              Retour au site
            </Link>
          </aside>

          <div className="admin-dashboard__content">
            <header className="admin-dashboard__content-heading">
              <h2>{sectionContent[activeSection].title}</h2>
              <p>{sectionContent[activeSection].description}</p>
            </header>
            {errorMessage ? (
              <p className="form-message form-message--error" role="alert">
                {errorMessage}
              </p>
            ) : data ? (
              <>
                {activeSection === "statistics" && (
                  <>
                    <div className="admin-dashboard__stats">
                      <article className="admin-dashboard__stat">
                        <span>Participants</span>
                        <strong>{data.participants.length}</strong>
                      </article>
                      <article className="admin-dashboard__stat">
                        <span>Comptes à confirmer</span>
                        <strong>
                          {data.participants.filter((participant) => participant.verifier !== true).length}
                        </strong>
                      </article>
                      <article className="admin-dashboard__stat">
                        <span>Ateliers</span>
                        <strong>{data.ateliers.length}</strong>
                      </article>
                      <article className="admin-dashboard__stat">
                        <span>Inscriptions aux ateliers</span>
                        <strong>
                          {data.ateliers.reduce((total, atelier) => total + atelier.nombreInscrits, 0)}
                        </strong>
                      </article>
                      <article className="admin-dashboard__stat">
                        <span>Ateliers complets</span>
                        <strong>
                          {data.ateliers.filter(
                            (atelier) => atelier.capaciteMax !== null && atelier.placesRestantes === 0,
                          ).length}
                        </strong>
                      </article>
                      <article className="admin-dashboard__stat">
                        <span>Places restantes (ateliers à capacité limitée)</span>
                        <strong>
                          {data.ateliers.reduce(
                            (total, atelier) => total + (atelier.placesRestantes ?? 0),
                            0,
                          )}
                        </strong>
                      </article>
                    </div>
                    <section
                      className="admin-dashboard__events"
                      aria-labelledby="upcoming-events-heading"
                    >
                      <h3 id="upcoming-events-heading">Prochains ateliers</h3>
                      {upcomingAteliers.length > 0 ? (
                        <ul>
                          {upcomingAteliers.map((atelier) => (
                            <li key={atelier.id}>
                              <div>
                                <strong>{atelier.titre}</strong>
                                <time dateTime={atelier.dateDebut}>
                                  {new Date(atelier.dateDebut).toLocaleString("fr-FR", {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                  })}
                                </time>
                              </div>
                              <span>{getAtelierCapacityLabel(atelier)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>Aucun atelier à venir.</p>
                      )}
                    </section>
                  </>
                )}
                {activeSection === "events" && (
                  <EventManager events={data.ateliers} onEventsChange={updateAteliers} />
                )}
                {activeSection === "users" && (
                  <ParticipantManager
                    participants={data.participants}
                    onParticipantsChange={(participants) =>
                      setData((current) => (current ? { ...current, participants } : current))
                    }
                  />
                )}
              </>
            ) : (
              <p role="status">Chargement des données du dashboard…</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
