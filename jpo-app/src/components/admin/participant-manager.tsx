"use client";

import { useState, type FormEvent } from "react";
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

  const normalizedSearch = search.trim().toLocaleLowerCase("fr");
  const visibleParticipants = participants.filter((participant) =>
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

  return (
    <section className="participant-manager" aria-labelledby="participant-manager-heading">
      <div className="participant-manager__heading">
        <div>
          <h3 id="participant-manager-heading">Comptes utilisateurs</h3>
          <p>Rechercher, modifier ou supprimer les comptes participants.</p>
        </div>
        <strong>{participants.length} compte{participants.length === 1 ? "" : "s"}</strong>
      </div>

      <div className="participant-manager__toolbar">
        <label className="participant-manager__search">
          <span>Rechercher un utilisateur</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nom, prénom ou e-mail"
          />
        </label>
        <button
          className="button button--danger button--small"
          type="button"
          disabled={selectedIds.length === 0 || busyAction !== ""}
          onClick={() => void deleteParticipants(selectedIds)}
        >
          Supprimer la sélection ({selectedIds.length})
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

      {visibleParticipants.length > 0 ? (
        <>
          <label className="participant-manager__select-all">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleVisibleParticipants}
              aria-label="Sélectionner tous les comptes affichés"
            />
            Sélectionner les {visibleParticipants.length} comptes affichés
          </label>
          <ul className="participant-manager__list">
            {visibleParticipants.map((participant) => (
              <li className="participant-manager__item" key={participant.id}>
                <div className="participant-manager__identity">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(participant.id)}
                    onChange={() => toggleParticipant(participant.id)}
                    aria-label={`Sélectionner ${participant.prenom} ${participant.nom}`}
                  />
                  <div>
                    <strong>
                      {participant.prenom} {participant.nom}
                    </strong>
                    <span>{participant.email}</span>
                    <span>
                      {participant.verifier === true ? "Compte confirmé" : "En attente de confirmation"}
                      {" · "}
                      {participant.nombreInscriptions} inscription
                      {participant.nombreInscriptions === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>
                {editingId === participant.id && draft ? (
                  <form className="participant-manager__editor" onSubmit={saveParticipant}>
                    <label>
                      <span>Prénom</span>
                      <input
                        required
                        maxLength={100}
                        value={draft.prenom}
                        onChange={(event) =>
                          setDraft((current) => current && { ...current, prenom: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      <span>Nom</span>
                      <input
                        required
                        maxLength={100}
                        value={draft.nom}
                        onChange={(event) =>
                          setDraft((current) => current && { ...current, nom: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      <span>E-mail</span>
                      <input
                        type="email"
                        required
                        value={draft.email}
                        onChange={(event) =>
                          setDraft((current) => current && { ...current, email: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      <span>Profil / raison</span>
                      <input
                        maxLength={255}
                        value={draft.raison}
                        onChange={(event) =>
                          setDraft((current) => current && { ...current, raison: event.target.value })
                        }
                      />
                    </label>
                    <div className="participant-manager__actions">
                      <button
                        className="button button--primary button--small"
                        type="submit"
                        disabled={busyAction !== ""}
                      >
                        Enregistrer
                      </button>
                      <button
                        className="button button--outline button--small"
                        type="button"
                        disabled={busyAction !== ""}
                        onClick={() => {
                          setEditingId(null);
                          setDraft(null);
                        }}
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="participant-manager__actions">
                    <button
                      className="button button--outline button--small"
                      type="button"
                      disabled={busyAction !== ""}
                      onClick={() => beginEdit(participant)}
                    >
                      Modifier
                    </button>
                    <button
                      className="button button--danger button--small"
                      type="button"
                      disabled={busyAction !== ""}
                      onClick={() => void deleteParticipants([participant.id])}
                    >
                      Supprimer
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="participant-manager__empty">
          {participants.length === 0
            ? "Aucun compte utilisateur pour le moment."
            : "Aucun utilisateur ne correspond à cette recherche."}
        </p>
      )}
    </section>
  );
}
