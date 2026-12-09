"use client";

import { useRef, useState, type FormEvent } from "react";
import { EVENT_TYPES, isEventDTO, type EventDTO, type EventType } from "@/lib/admin-types";
import { clearAuthSession, readAuthSession } from "@/lib/auth-session";

const eventTypeLabels: Record<EventType, string> = {
  ACCUEIL: "Accueil",
  PRESENTATION: "Présentation",
  ATELIER: "Atelier",
  VISITE: "Visite",
  DEMO: "Démonstration",
  RENCONTRE: "Rencontre",
};

type EventEditor = {
  key: number;
  event: EventDTO | null;
};

type EventManagerProps = {
  events: EventDTO[];
  onEventsChange: (events: EventDTO[]) => void;
};

type DeletionResult = {
  inscritsPrevenus: number;
  inscritsNonPrevenus: number;
};

function getApiErrorMessage(payload: unknown) {
  if (typeof payload !== "object" || payload === null || !("message" in payload)) {
    return null;
  }

  const message = typeof payload.message === "string" ? payload.message : null;
  if (!("erreurs" in payload) || typeof payload.erreurs !== "object" || payload.erreurs === null) {
    return message;
  }

  const details = Object.values(payload.erreurs).filter(
    (value): value is string => typeof value === "string",
  );
  return details.length > 0 ? `${message ?? "Données invalides"} : ${details.join(", ")}` : message;
}

function getDeletionResult(payload: unknown): DeletionResult | null {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("inscritsPrevenus" in payload) ||
    typeof payload.inscritsPrevenus !== "number" ||
    !("inscritsNonPrevenus" in payload) ||
    typeof payload.inscritsNonPrevenus !== "number"
  ) {
    return null;
  }

  return {
    inscritsPrevenus: payload.inscritsPrevenus,
    inscritsNonPrevenus: payload.inscritsNonPrevenus,
  };
}

function formatEventDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

function toDateTimeInput(value?: string) {
  return value ? value.slice(0, 16) : "";
}

function sortEvents(events: EventDTO[]) {
  return [...events].sort((first, second) => first.dateDebut.localeCompare(second.dateDebut));
}

export function EventManager({ events, onEventsChange }: EventManagerProps) {
  const [editor, setEditor] = useState<EventEditor | null>(null);
  const [busyAction, setBusyAction] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const editorKey = useRef(0);

  function openEditor(event: EventDTO | null) {
    editorKey.current += 1;
    setEditor({ key: editorKey.current, event });
    setErrorMessage("");
    setSuccessMessage("");
  }

  function adminToken() {
    const session = readAuthSession();
    if (!session || session.role !== "ADMIN") {
      setErrorMessage("Votre session admin n’est plus disponible. Reconnectez-vous.");
      return null;
    }
    return session.token;
  }

  async function loadEvent(id: number) {
    const token = adminToken();
    if (!token) return;

    setBusyAction(`detail-${id}`);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch(`http://localhost:8080/api/admin/evenements/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload: unknown = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) clearAuthSession(token);
      if (!response.ok) {
        setErrorMessage(
          getApiErrorMessage(payload) ?? `Impossible de charger cet événement (erreur ${response.status}).`,
        );
        return;
      }
      if (!isEventDTO(payload)) {
        setErrorMessage("Le serveur a renvoyé un événement dans un format inattendu.");
        return;
      }

      openEditor(payload);
    } catch {
      setErrorMessage("Impossible de joindre le serveur pour charger cet événement.");
    } finally {
      setBusyAction("");
    }
  }

  async function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;

    const token = adminToken();
    if (!token) return;

    const formData = new FormData(event.currentTarget);
    const readValue = (name: string) => {
      const value = formData.get(name);
      return typeof value === "string" ? value : "";
    };
    const dateDebut = readValue("dateDebut");
    const dateFin = readValue("dateFin");
    if (dateFin <= dateDebut) {
      setErrorMessage("La date de fin doit être après la date de début.");
      return;
    }

    const typeValue = readValue("type");
    if (!EVENT_TYPES.some((type) => type === typeValue)) {
      setErrorMessage("Sélectionnez un type d’événement valide.");
      return;
    }

    const capacityValue = readValue("capaciteMax");
    const body = {
      titre: readValue("titre").trim(),
      description: readValue("description").trim() || null,
      type: typeValue,
      dateDebut: `${dateDebut}:00`,
      dateFin: `${dateFin}:00`,
      lieu: readValue("lieu").trim() || null,
      capaciteMax: capacityValue ? Number(capacityValue) : null,
    };

    setBusyAction("save");
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const editingEvent = editor.event;
      const url = editingEvent
        ? `http://localhost:8080/api/admin/evenements/${editingEvent.id}`
        : "http://localhost:8080/api/admin/evenements";
      const response = await fetch(url, {
        method: editingEvent ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) clearAuthSession(token);
      if (!response.ok) {
        setErrorMessage(
          getApiErrorMessage(payload) ??
            `Impossible ${editingEvent ? "de modifier" : "de créer"} cet événement (erreur ${response.status}).`,
        );
        return;
      }
      if (!isEventDTO(payload)) {
        setErrorMessage("L’événement a été enregistré, mais la réponse du serveur est invalide.");
        return;
      }

      const updatedEvents = editingEvent
        ? events.map((item) => (item.id === payload.id ? payload : item))
        : [...events, payload];
      onEventsChange(sortEvents(updatedEvents));
      setEditor(null);
      setSuccessMessage(editingEvent ? "Événement modifié." : "Événement créé.");
    } catch {
      setErrorMessage("Impossible de joindre le serveur pour enregistrer cet événement.");
    } finally {
      setBusyAction("");
    }
  }

  async function deleteEvent(event: EventDTO) {
    const confirmation = event.nombreInscrits > 0
      ? `Supprimer « ${event.titre} » ? Ses ${event.nombreInscrits} inscription(s) seront supprimées et les participants seront avertis par e-mail.`
      : `Supprimer « ${event.titre} » ? Cette action est définitive.`;
    if (!window.confirm(confirmation)) return;

    const token = adminToken();
    if (!token) return;

    setBusyAction(`delete-${event.id}`);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch(`http://localhost:8080/api/admin/evenements/${event.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload: unknown = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) clearAuthSession(token);
      if (!response.ok) {
        setErrorMessage(
          getApiErrorMessage(payload) ?? `Impossible de supprimer cet événement (erreur ${response.status}).`,
        );
        return;
      }

      onEventsChange(events.filter((item) => item.id !== event.id));
      setEditor((current) => (current?.event?.id === event.id ? null : current));
      const result = getDeletionResult(payload);
      setSuccessMessage(
        result
          ? `Événement supprimé. ${result.inscritsPrevenus} participant(s) averti(s) par e-mail; ${result.inscritsNonPrevenus} n’ont pas pu être avertis.`
          : "Événement supprimé. Le résultat de l’envoi des e-mails n’a pas pu être lu.",
      );
    } catch {
      setErrorMessage("Impossible de joindre le serveur pour supprimer cet événement.");
    } finally {
      setBusyAction("");
    }
  }

  return (
    <section className="event-manager" aria-labelledby="event-manager-heading">
      <div className="event-manager__heading">
        <div>
          <h2 id="event-manager-heading">Gestion des événements</h2>
          <p>Créer, consulter, modifier ou supprimer les ateliers de la JPO.</p>
        </div>
        <button
          className="button button--primary"
          type="button"
          disabled={busyAction !== ""}
          onClick={() => openEditor(null)}
        >
          Créer un événement
        </button>
      </div>

      {errorMessage && (
        <p className="form-message form-message--error" role="alert">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p className="form-message" role="status">
          {successMessage}
        </p>
      )}

      {events.length > 0 ? (
        <ul className="event-manager__list">
          {events.map((event) => (
            <li className="event-manager__item" key={event.id}>
              <div className="event-manager__details">
                <strong>{event.titre}</strong>
                <span>
                  {eventTypeLabels[event.type]} · {formatEventDate(event.dateDebut)}
                </span>
                <span>{getEventCapacityLabel(event)}</span>
              </div>
              <div className="event-manager__actions">
                <button
                  className="button button--outline button--small"
                  type="button"
                  disabled={busyAction !== ""}
                  onClick={() => void loadEvent(event.id)}
                >
                  {busyAction === `detail-${event.id}` ? "Chargement…" : "Détails / modifier"}
                </button>
                <button
                  className="button button--danger button--small"
                  type="button"
                  disabled={busyAction !== ""}
                  onClick={() => void deleteEvent(event)}
                >
                  {busyAction === `delete-${event.id}` ? "Suppression…" : "Supprimer"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>Aucun événement n’est encore créé.</p>
      )}

      {editor && (
        <section className="event-editor" aria-labelledby="event-editor-heading">
          <h3 id="event-editor-heading">
            {editor.event ? `Modifier : ${editor.event.titre}` : "Nouvel événement"}
          </h3>
          <form className="event-editor__form" key={editor.key} onSubmit={saveEvent}>
            <div className="event-editor__grid">
              <label className="form-field">
                <span>Titre</span>
                <input name="titre" defaultValue={editor.event?.titre ?? ""} maxLength={150} required />
              </label>
              <label className="form-field">
                <span>Type</span>
                <select name="type" defaultValue={editor.event?.type ?? ""} required>
                  <option value="" disabled>
                    Choisissez un type
                  </option>
                  {EVENT_TYPES.map((type) => (
                    <option value={type} key={type}>
                      {eventTypeLabels[type]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                <span>Date et heure de début</span>
                <input
                  name="dateDebut"
                  type="datetime-local"
                  defaultValue={toDateTimeInput(editor.event?.dateDebut)}
                  required
                />
              </label>
              <label className="form-field">
                <span>Date et heure de fin</span>
                <input
                  name="dateFin"
                  type="datetime-local"
                  defaultValue={toDateTimeInput(editor.event?.dateFin)}
                  required
                />
              </label>
              <label className="form-field">
                <span>Lieu</span>
                <input name="lieu" defaultValue={editor.event?.lieu ?? ""} maxLength={150} />
              </label>
              <label className="form-field">
                <span>Capacité maximale (vide = illimitée)</span>
                <input
                  name="capaciteMax"
                  type="number"
                  min={1}
                  step={1}
                  defaultValue={editor.event?.capaciteMax ?? ""}
                />
              </label>
              <label className="form-field event-editor__description">
                <span>Description</span>
                <textarea
                  name="description"
                  defaultValue={editor.event?.description ?? ""}
                  maxLength={2000}
                />
              </label>
            </div>
            <div className="event-editor__actions">
              <button className="button button--primary" type="submit" disabled={busyAction !== ""}>
                {busyAction === "save"
                  ? "Enregistrement…"
                  : editor.event
                    ? "Enregistrer les modifications"
                    : "Créer l’événement"}
              </button>
              <button
                className="button button--outline"
                type="button"
                disabled={busyAction !== ""}
                onClick={() => setEditor(null)}
              >
                Annuler
              </button>
            </div>
          </form>
        </section>
      )}
    </section>
  );
}

function getEventCapacityLabel(event: EventDTO) {
  const attendance = `${event.nombreInscrits} inscrit${event.nombreInscrits === 1 ? "" : "s"}`;
  if (event.capaciteMax === null) {
    return `${attendance} · capacité illimitée`;
  }
  const remaining = event.placesRestantes ?? 0;
  return `${attendance} · ${remaining} place${remaining === 1 ? "" : "s"} restante${remaining === 1 ? "" : "s"}`;
}
