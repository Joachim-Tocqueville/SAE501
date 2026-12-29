"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { DashboardStats } from "@/components/admin/dashboard-stats";
import { EventManager } from "@/components/admin/event-manager";
import { ParticipantManager } from "@/components/admin/participant-manager";
import { QuizAdmin } from "@/components/admin/quiz-admin";
import { SurveyResults } from "@/components/admin/survey-results";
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
import { API_URL } from "@/lib/api";

type DashboardData = {
  participants: ParticipantAdminDTO[];
  ateliers: EventDTO[];
};

const dashboardSections = [
  { id: "statistics", label: "Statistiques", icon: "chart" },
  { id: "events", label: "Événements", icon: "calendar" },
  { id: "users", label: "Utilisateurs", icon: "users" },
  { id: "quiz", label: "Vrai ou faux", icon: "check" },
  { id: "survey", label: "Questionnaire", icon: "mail" },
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
  quiz: {
    title: "Vrai ou faux MMI",
    description:
      "Les réponses anonymes des visiteurs au mini-jeu, et les questions posées : ajoute, corrige ou masque une question.",
  },
  survey: {
    title: "Questionnaire de satisfaction",
    description: "Les réponses anonymes des visiteurs sur l’ensemble de la journée portes ouvertes.",
  },
};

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
  const [sidebarOpen, setSidebarOpen] = useState(true);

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
          fetch(`${API_URL}/admin/participants`, {
            headers,
            signal: controller.signal,
          }),
          fetch(`${API_URL}/admin/evenements`, {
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

  const counts: Record<DashboardSection, number | null> = {
    statistics: null,
    events: data ? data.ateliers.length : null,
    users: data ? data.participants.length : null,
    quiz: null,
    survey: null,
  };

  if (role === "loading") {
    return (
      <section className="container page-section admin-gate">
        <p role="status">Vérification de la session…</p>
      </section>
    );
  }

  if (role !== "ADMIN") {
    return (
      <section className="container page-section admin-gate">
        <div className="admin-gate__card">
          <span className="admin-gate__icon">
            <Icon name="lock" size={24} />
          </span>
          <h1>Espace administrateur</h1>
          <p role="alert">Cette page est réservée aux administrateurs.</p>
          <Link className="button button--primary" href="/inscription?mode=connexion#connexion">
            Se reconnecter
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className={sidebarOpen ? "dash" : "dash is-collapsed"}>
      <aside className="dash-side" id="dash-sidebar">
        <div className="dash-side__brand">
          <button
            className="dash-side__toggle"
            type="button"
            aria-expanded={sidebarOpen}
            aria-controls="dash-sidebar"
            aria-label={sidebarOpen ? "Replier le menu" : "Déplier le menu"}
            title={sidebarOpen ? "Replier le menu" : "Déplier le menu"}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            <Icon name="sidebar" size={20} />
          </button>
          <div className="dash-side__label">
            <strong>Tableau de bord</strong>
            <span>BUT MMI · IUT de Meaux</span>
          </div>
        </div>
        <nav className="dash-side__nav" aria-label="Menu du dashboard">
          {dashboardSections.map((section) => (
            <button
              className={activeSection === section.id ? "dash-side__link is-active" : "dash-side__link"}
              type="button"
              aria-current={activeSection === section.id ? "page" : undefined}
              aria-label={sidebarOpen ? undefined : section.label}
              title={sidebarOpen ? undefined : section.label}
              key={section.id}
              onClick={() => setActiveSection(section.id)}
            >
              <Icon name={section.icon} size={19} />
              <span className="dash-side__label">{section.label}</span>
              {counts[section.id] !== null && <em>{counts[section.id]}</em>}
            </button>
          ))}
        </nav>
        <Link
          className="dash-side__back"
          href="/"
          aria-label={sidebarOpen ? undefined : "Retour au site"}
          title={sidebarOpen ? undefined : "Retour au site"}
        >
          <Icon name="arrowLeft" size={18} />
          <span className="dash-side__label">Retour au site</span>
        </Link>
      </aside>

      <div className="dash-main">
        <header className="dash-head">
          <div>
            <span className="dash-head__eyebrow">Espace administrateur</span>
            <h1>{sectionContent[activeSection].title}</h1>
            <p>{sectionContent[activeSection].description}</p>
          </div>
          {loadedAt !== null && (
            <span className="dash-head__sync">
              <Icon name="clock" size={14} />
              Mis à jour à{" "}
              {new Date(loadedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
        </header>

        {errorMessage ? (
          <p className="form-message form-message--error" role="alert">
            {errorMessage}
          </p>
        ) : data && loadedAt !== null ? (
          <>
            {activeSection === "statistics" && (
              <DashboardStats
                participants={data.participants}
                ateliers={data.ateliers}
                loadedAt={loadedAt}
                onOpenSection={setActiveSection}
              />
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
            {activeSection === "quiz" && <QuizAdmin />}
            {activeSection === "survey" && <SurveyResults />}
          </>
        ) : (
          <div className="dash-loading" role="status">
            <span className="dash-loading__spinner" aria-hidden="true" />
            Chargement des données du dashboard…
          </div>
        )}
      </div>
    </div>
  );
}
