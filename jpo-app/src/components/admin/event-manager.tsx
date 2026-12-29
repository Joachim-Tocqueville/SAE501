"use client";

import { useRef, useState, type FormEvent } from "react";
import { EventPresence } from "@/components/admin/event-presence";
import { Icon } from "@/components/ui/icon";
import {
  EVENT_TYPE_LABELS,
  EVENT_TYPES,
  fillRate,
  isEventDTO,
  type EventDTO,
  type EventType,
} from "@/lib/admin-types";
import { clearAuthSession, readAuthSession } from "@/lib/auth-session";
import { API_URL } from "@/lib/api";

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
  const [presenceEvent, setPresenceEvent] = useState<EventDTO | null>(null);
  const [busyAction, setBusyAction] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [typeFilter, setTypeFilter] = useState<EventType | "ALL">("ALL");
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
      const response = await fetch(`${API_URL}/admin/evenements/${id}`, {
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
        ? `${API_URL}/admin/evenements/${editingEvent.id}`
        : `${API_URL}/admin/evenements`;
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
      const response = await fetch(`${API_URL}/admin/evenements/${event.id}`, {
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

  const typesInUse = EVENT_TYPES.filter((type) => events.some((event) => event.type === type));
  const visibleEvents = typeFilter === "ALL" ? events : events.filter((event) => event.type === typeFilter);

  return (
    <section className="dash-card event-manager" aria-labelledby="event-manager-heading">
      <div className="dash-toolbar">
        <div>
          <h2 id="event-manager-heading">Ateliers et événements</h2>
          <p>
            {events.length} événement{events.length > 1 ? "s" : ""} · cliquez sur le crayon pour voir le détail
            ou modifier.
          </p>
        </div>
        <button
          className="button button--primary button--small"
          type="button"
          disabled={busyAction !== ""}
          onClick={() => openEditor(null)}
        >
          <Icon name="plus" size={16} />
          Créer un événement
        </button>
      </div>

      {typesInUse.length > 1 && (
        <div className="dash-chips" role="group" aria-label="Filtrer par type">
          <button
            type="button"
            className={typeFilter === "ALL" ? "dash-chip is-active" : "dash-chip"}
            aria-pressed={typeFilter === "ALL"}
            onClick={() => setTypeFilter("ALL")}
          >
            Tous <em>{events.length}</em>
          </button>
          {typesInUse.map((type) => (
            <button
              type="button"
              key={type}
              className={typeFilter === type ? "dash-chip is-active" : "dash-chip"}
              aria-pressed={typeFilter === type}
              onClick={() => setTypeFilter(type)}
            >
              {EVENT_TYPE_LABELS[type]} <em>{events.filter((event) => event.type === type).length}</em>
            </button>
          ))}
        </div>
      )}

      {errorMessage && !editor && (
        <p className="form-message form-message--error" role="alert">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p className="form-message" role="status">
          {successMessage}
        </p>
      )}

      {visibleEvents.length > 0 ? (
        <ul className="event-list">
          {visibleEvents.map((event) => {
            const rate = fillRate(event);
            const level = rate === null ? "none" : rate >= 1 ? "full" : rate >= 0.75 ? "high" : "ok";
            return (
              <li className="event-row" key={event.id}>
                <time className="event-row__when" dateTime={event.dateDebut}>
                  <strong>{formatTime(event.dateDebut)}</strong>
                  <span>{formatTime(event.dateFin)}</span>
                </time>
                <div className="event-row__main">
                  <div className="event-row__title">
                    <span className={`dash-type dash-type--${event.type.toLowerCase()}`}>
                      {EVENT_TYPE_LABELS[event.type]}
                    </span>
                    <strong>{event.titre}</strong>
                  </div>
                  <span className="event-row__meta">
                    <Icon name="calendar" size={13} />
                    {formatEventDate(event.dateDebut)}
                    {event.lieu && (
                      <>
                        <Icon name="pin" size={13} />
                        {event.lieu}
                      </>
                    )}
                  </span>
                </div>
                <div className="event-row__capacity">
                  <span>{getEventCapacityLabel(event)}</span>
                  {rate !== null ? (
                    <div className={`dash-bar dash-bar--${level}`} aria-hidden="true">
                      <span style={{ width: `${Math.max(rate * 100, 2)}%` }} />
                    </div>
                  ) : (
                    <span className="event-row__unlimited">Capacité illimitée</span>
                  )}
                </div>
                <div className="event-row__actions">
                  <button
                    className="dash-icon-button"
                    type="button"
                    disabled={busyAction !== ""}
                    onClick={() => setPresenceEvent(event)}
                    aria-label={`QR code, présences et avis de ${event.titre}`}
                    title="QR code, présences et avis"
                  >
                    <Icon name="qrcode" size={17} />
                  </button>
                  <button
                    className="dash-icon-button"
                    type="button"
                    disabled={busyAction !== ""}
                    onClick={() => void loadEvent(event.id)}
                    aria-label={`Voir et modifier ${event.titre}`}
                    title="Détails / modifier"
                  >
                    {busyAction === `detail-${event.id}` ? (
                      <span className="dash-loading__spinner" />
                    ) : (
                      <Icon name="pen" size={17} />
                    )}
                  </button>
                  <button
                    className="dash-icon-button dash-icon-button--danger"
                    type="button"
                    disabled={busyAction !== ""}
                    onClick={() => void deleteEvent(event)}
                    aria-label={`Supprimer ${event.titre}`}
                    title="Supprimer"
                  >
                    {busyAction === `delete-${event.id}` ? (
                      <span className="dash-loading__spinner" />
                    ) : (
                      <Icon name="trash" size={17} />
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="dash-empty dash-empty--box">
          <Icon name="calendar" size={26} />
          <p>{events.length === 0 ? "Aucun événement n’est encore créé." : "Aucun événement de ce type."}</p>
        </div>
      )}

      {presenceEvent && <EventPresence event={presenceEvent} onClose={() => setPresenceEvent(null)} />}

      {editor && (
        <div
          className="dash-drawer"
          onKeyDown={(keyEvent) => {
            if (keyEvent.key === "Escape" && busyAction === "") setEditor(null);
          }}
        >
          <button
            className="dash-drawer__backdrop"
            type="button"
            aria-label="Fermer le formulaire"
            tabIndex={-1}
            onClick={() => busyAction === "" && setEditor(null)}
          />
          <section
            className="dash-drawer__panel event-editor"
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-editor-heading"
          >
            <header className="dash-drawer__head">
              <div>
                <span className="dash-head__eyebrow">{editor.event ? "Modifier" : "Nouveau"}</span>
                <h3 id="event-editor-heading">{editor.event ? editor.event.titre : "Nouvel événement"}</h3>
                {editor.event && (
                  <p>
                    {getEventCapacityLabel(editor.event)}
                  </p>
                )}
              </div>
              <button
                className="dash-icon-button"
                type="button"
                aria-label="Fermer"
                disabled={busyAction !== ""}
                onClick={() => setEditor(null)}
              >
                <Icon name="close" size={18} />
              </button>
            </header>
            <form className="event-editor__form" key={editor.key} onSubmit={saveEvent}>
              <div className="event-editor__grid">
                <label className="form-field event-editor__full">
                  <span>Titre</span>
                  <input
                    name="titre"
                    defaultValue={editor.event?.titre ?? ""}
                    maxLength={150}
                    required
                    autoFocus
                  />
                </label>
                <label className="form-field">
                  <span>Type</span>
                  <select name="type" defaultValue={editor.event?.type ?? ""} required>
                    <option value="" disabled>
                      Choisissez un type
                    </option>
                    {EVENT_TYPES.map((type) => (
                      <option value={type} key={type}>
                        {EVENT_TYPE_LABELS[type]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Lieu</span>
                  <input name="lieu" defaultValue={editor.event?.lieu ?? ""} maxLength={150} />
                </label>
                <label className="form-field">
                  <span>Début</span>
                  <input
                    name="dateDebut"
                    type="datetime-local"
                    defaultValue={toDateTimeInput(editor.event?.dateDebut)}
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Fin</span>
                  <input
                    name="dateFin"
                    type="datetime-local"
                    defaultValue={toDateTimeInput(editor.event?.dateFin)}
                    required
                  />
                </label>
                <label className="form-field event-editor__full">
                  <span>Capacité maximale</span>
                  <input
                    name="capaciteMax"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="Laisser vide pour une capacité illimitée"
                    defaultValue={editor.event?.capaciteMax ?? ""}
                  />
                </label>
                <label className="form-field event-editor__full">
                  <span>Description</span>
                  <textarea
                    name="description"
                    defaultValue={editor.event?.description ?? ""}
                    maxLength={2000}
                    rows={6}
                  />
                </label>
              </div>
              {errorMessage && (
                <p className="form-message form-message--error" role="alert">
                  {errorMessage}
                </p>
              )}
              <div className="event-editor__actions">
                <button
                  className="button button--outline"
                  type="button"
                  disabled={busyAction !== ""}
                  onClick={() => setEditor(null)}
                >
                  Annuler
                </button>
                <button className="button button--primary" type="submit" disabled={busyAction !== ""}>
                  {busyAction === "save"
                    ? "Enregistrement…"
                    : editor.event
                      ? "Enregistrer"
                      : "Créer l’événement"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "--:--"
    : date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function getEventCapacityLabel(event: EventDTO) {
  const attendance = `${event.nombreInscrits} inscrit${event.nombreInscrits === 1 ? "" : "s"}`;
  if (event.capaciteMax === null) {
    return attendance;
  }
  const remaining = event.placesRestantes ?? 0;
  return `${attendance} / ${event.capaciteMax} · ${remaining} place${remaining === 1 ? "" : "s"} restante${remaining === 1 ? "" : "s"}`;
}
