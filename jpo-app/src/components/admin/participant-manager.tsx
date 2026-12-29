"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/icon";
import {
  isParticipantAdminDTO,
  type ParticipantAdminDTO,
} from "@/lib/admin-types";
import { clearAuthSession, readAuthSession } from "@/lib/auth-session";

type ParticipantManagerProps = {
  participants: ParticipantAdminDTO[];
  onParticipantsChange: (participants: ParticipantAdminDTO[]) => void;
};

type ParticipantDraft = {
  prenom: string;
  nom: string;
  email: string;
  raison: string;
};

function getApiErrorMessage(payload: unknown) {
  if (typeof payload !== "object" || payload === null || !("message" in payload)) {
    return null;
  }

  return typeof payload.message === "string" ? payload.message : null;
}

function getDraft(participant: ParticipantAdminDTO): ParticipantDraft {
  return {
    prenom: participant.prenom,
    nom: participant.nom,
    email: participant.email,
    raison: participant.raison ?? "",
  };
}

export function ParticipantManager({
  participants,
  onParticipantsChange,
}: ParticipantManagerProps) {
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<ParticipantDraft | null>(null);
  const [busyAction, setBusyAction] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [statusFilter, setStatusFilter] = useState<"ALL" | "CONFIRMED" | "PENDING">("ALL");

  const normalizedSearch = search.trim().toLocaleLowerCase("fr");
  const visibleParticipants = participants.filter(
    (participant) =>
      (statusFilter === "ALL" || (participant.verifier === true) === (statusFilter === "CONFIRMED")) &&
      `${participant.prenom} ${participant.nom} ${participant.email}`
        .toLocaleLowerCase("fr")
        .includes(normalizedSearch),
  );
  const allVisibleSelected =
    visibleParticipants.length > 0 &&
    visibleParticipants.every((participant) => selectedIds.includes(participant.id));

  function getAdminToken() {
    const session = readAuthSession();
    if (!session || session.role !== "ADMIN") {
      setErrorMessage("Votre session admin n’est plus disponible. Reconnectez-vous.");
      return null;
    }
    return session.token;
  }

  function toggleParticipant(id: number) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id],
    );
  }

  function toggleVisibleParticipants() {
    setSelectedIds((current) =>
      allVisibleSelected
        ? current.filter((id) => !visibleParticipants.some((participant) => participant.id === id))
        : [...new Set([...current, ...visibleParticipants.map((participant) => participant.id)])],
    );
  }

  function beginEdit(participant: ParticipantAdminDTO) {
    setEditingId(participant.id);
    setDraft(getDraft(participant));
    setErrorMessage("");
    setSuccessMessage("");
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(null);
  }

  async function saveParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingId === null || !draft) return;

    const token = getAdminToken();
    if (!token) return;

    setBusyAction(`save-${editingId}`);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch(`http://localhost:8080/api/admin/participants/${editingId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...draft,
          prenom: draft.prenom.trim(),
          nom: draft.nom.trim(),
          email: draft.email.trim(),
          raison: draft.raison.trim() || null,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) clearAuthSession(token);
      if (!response.ok) {
        setErrorMessage(
          getApiErrorMessage(payload) ?? `Impossible de modifier ce compte (erreur ${response.status}).`,
        );
        return;
      }
      if (!isParticipantAdminDTO(payload)) {
        setErrorMessage("Le serveur a renvoyé un format de participant inattendu.");
        return;
      }

      onParticipantsChange(
        participants.map((participant) =>
          participant.id === payload.id ? { ...participant, ...payload } : participant,
        ),
      );
      setEditingId(null);
      setDraft(null);
      setSuccessMessage("Compte utilisateur modifié.");
    } catch {
      setErrorMessage("Impossible de joindre le serveur pour modifier ce compte.");
    } finally {
      setBusyAction("");
    }
  }

  async function deleteParticipants(ids: number[]) {
    if (ids.length === 0) return;
    const confirmation =
      ids.length === 1
        ? "Supprimer ce compte et toutes ses inscriptions ? Cette action est définitive."
        : `Supprimer ces ${ids.length} comptes et toutes leurs inscriptions ? Cette action est définitive.`;
    if (!window.confirm(confirmation)) return;

    const token = getAdminToken();
    if (!token) return;

    setBusyAction("delete");
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response =
        ids.length === 1
          ? await fetch(`http://localhost:8080/api/admin/participants/${ids[0]}`, {
              method: "DELETE",
              headers: { Authorization: `Bearer ${token}` },
            })
          : await fetch("http://localhost:8080/api/admin/participants/suppression", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ ids }),
            });
      if (response.status === 401 || response.status === 403) clearAuthSession(token);
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        setErrorMessage(
          getApiErrorMessage(payload) ?? `Impossible de supprimer ces comptes (erreur ${response.status}).`,
        );
        return;
      }

      let deletedCount = ids.length;
      if (ids.length > 1) {
        const payload: unknown = await response.json().catch(() => null);
        if (
          typeof payload !== "object" ||
          payload === null ||
          !("supprimes" in payload) ||
          typeof payload.supprimes !== "number"
        ) {
          setErrorMessage("Les comptes ont été traités, mais le serveur a renvoyé un résultat inattendu.");
          return;
        }
        deletedCount = payload.supprimes;
      }

      onParticipantsChange(participants.filter((participant) => !ids.includes(participant.id)));
      setSelectedIds((current) => current.filter((id) => !ids.includes(id)));
      if (ids.includes(editingId ?? -1)) {
        setEditingId(null);
        setDraft(null);
      }
      setSuccessMessage(`${deletedCount} compte${deletedCount === 1 ? "" : "s"} supprimé${deletedCount === 1 ? "" : "s"}.`);
    } catch {
      setErrorMessage("Impossible de joindre le serveur pour supprimer ces comptes.");
    } finally {
      setBusyAction("");
    }
  }

  const confirmedCount = participants.filter((participant) => participant.verifier === true).length;
  const statusFilters = [
    { id: "ALL", label: "Tous", count: participants.length },
    { id: "CONFIRMED", label: "Confirmés", count: confirmedCount },
    { id: "PENDING", label: "En attente", count: participants.length - confirmedCount },
  ] as const;

  const editorFields = [
    { name: "prenom", label: "Prénom", type: "text", maxLength: 100, required: true },
    { name: "nom", label: "Nom", type: "text", maxLength: 100, required: true },
    { name: "email", label: "E-mail", type: "email", maxLength: 255, required: true },
    { name: "raison", label: "Profil / raison", type: "text", maxLength: 255, required: false },
  ] as const;

  return (
    <section className="dash-card participant-manager" aria-labelledby="participant-manager-heading">
      <div className="dash-toolbar">
        <div>
          <h2 id="participant-manager-heading">Comptes participants</h2>
          <p>
            {participants.length} compte{participants.length === 1 ? "" : "s"} · recherchez, modifiez ou
            supprimez un compte.
          </p>
        </div>
        <label className="dash-search">
          <Icon name="search" size={17} />
          <span className="sr-only">Rechercher un utilisateur</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nom, prénom ou e-mail"
          />
        </label>
      </div>

      <div className="dash-filters">
        <div className="dash-chips" role="group" aria-label="Filtrer par statut">
          {statusFilters.map((filter) => (
            <button
              type="button"
              key={filter.id}
              className={statusFilter === filter.id ? "dash-chip is-active" : "dash-chip"}
              aria-pressed={statusFilter === filter.id}
              onClick={() => setStatusFilter(filter.id)}
            >
              {filter.label} <em>{filter.count}</em>
            </button>
          ))}
        </div>
        {selectedIds.length > 0 && (
          <div className="dash-selection">
            <span>
              {selectedIds.length} sélectionné{selectedIds.length === 1 ? "" : "s"}
            </span>
            <button className="dash-link" type="button" onClick={() => setSelectedIds([])}>
              Désélectionner
            </button>
            <button
              className="button button--danger button--small"
              type="button"
              disabled={busyAction !== ""}
              onClick={() => void deleteParticipants(selectedIds)}
            >
              <Icon name="trash" size={15} />
              Supprimer
            </button>
          </div>
        )}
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

      {visibleParticipants.length > 0 ? (
        <div className="user-table" role="table" aria-label="Comptes participants">
          <div className="user-table__head" role="row">
            <span role="columnheader">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleVisibleParticipants}
                aria-label={`Sélectionner les ${visibleParticipants.length} comptes affichés`}
              />
            </span>
            <span role="columnheader">Participant</span>
            <span role="columnheader">Profil</span>
            <span role="columnheader">Statut</span>
            <span role="columnheader">Ateliers</span>
            <span role="columnheader">
              <span className="sr-only">Actions</span>
            </span>
          </div>
          {visibleParticipants.map((participant) => {
            const selected = selectedIds.includes(participant.id);
            const editing = editingId === participant.id && draft;
            return (
              <div
                className={`user-row${selected ? " is-selected" : ""}${editing ? " is-editing" : ""}`}
                role="row"
                key={participant.id}
              >
                <span role="cell">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleParticipant(participant.id)}
                    aria-label={`Sélectionner ${participant.prenom} ${participant.nom}`}
                  />
                </span>
                <span className="user-row__identity" role="cell">
                  <span className="user-row__avatar" aria-hidden="true">
                    {initials(participant)}
                  </span>
                  <span>
                    <strong>
                      {participant.prenom} {participant.nom}
                    </strong>
                    <span>{participant.email}</span>
                  </span>
                </span>
                <span className="user-row__profile" role="cell">
                  {participant.raison || "—"}
                </span>
                <span role="cell">
                  <span
                    className={
                      participant.verifier === true ? "dash-status dash-status--ok" : "dash-status dash-status--wait"
                    }
                  >
                    {participant.verifier === true ? "Confirmé" : "En attente"}
                  </span>
                </span>
                <span className="user-row__count" role="cell">
                  <strong>{participant.nombreInscriptions}</strong>
                  <span className="user-row__count-label">
                    inscription{participant.nombreInscriptions === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="user-row__actions" role="cell">
                  <button
                    className="dash-icon-button"
                    type="button"
                    disabled={busyAction !== ""}
                    onClick={() => (editing ? cancelEdit() : beginEdit(participant))}
                    aria-label={`Modifier ${participant.prenom} ${participant.nom}`}
                    title="Modifier"
                  >
                    <Icon name="pen" size={16} />
                  </button>
                  <button
                    className="dash-icon-button dash-icon-button--danger"
                    type="button"
                    disabled={busyAction !== ""}
                    onClick={() => void deleteParticipants([participant.id])}
                    aria-label={`Supprimer ${participant.prenom} ${participant.nom}`}
                    title="Supprimer"
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </span>

                {editing && (
                  <form className="user-row__editor" onSubmit={saveParticipant}>
                    {editorFields.map((field) => (
                      <label className="form-field" key={field.name}>
                        <span>{field.label}</span>
                        <input
                          type={field.type}
                          required={field.required}
                          maxLength={field.maxLength}
                          value={draft[field.name]}
                          onChange={(event) =>
                            setDraft((current) => current && { ...current, [field.name]: event.target.value })
                          }
                        />
                      </label>
                    ))}
                    <div className="user-row__editor-actions">
                      <button
                        className="button button--outline button--small"
                        type="button"
                        disabled={busyAction !== ""}
                        onClick={cancelEdit}
                      >
                        Annuler
                      </button>
                      <button
                        className="button button--primary button--small"
                        type="submit"
                        disabled={busyAction !== ""}
                      >
                        {busyAction === `save-${participant.id}` ? "Enregistrement…" : "Enregistrer"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="dash-empty dash-empty--box">
          <Icon name="users" size={26} />
          <p>
            {participants.length === 0
              ? "Aucun compte utilisateur pour le moment."
              : "Aucun utilisateur ne correspond à cette recherche."}
          </p>
        </div>
      )}
    </section>
  );
}

function initials(participant: ParticipantAdminDTO) {
  return `${participant.prenom.trim().charAt(0)}${participant.nom.trim().charAt(0)}`.toUpperCase() || "?";
}
