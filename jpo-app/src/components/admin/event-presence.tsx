"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { adminFetch } from "@/lib/admin-api";
import type { EventDTO } from "@/lib/admin-types";

type Attendee = { participantId: number; nom: string; prenom: string; email: string; present: boolean };
type Review = { id: number; contenu: string; date: string; nom: string; prenom: string };
type LoadedData = { qrUrl: string; attendees: Attendee[]; reviews: Review[] };
type Tab = "qrcode" | "presences" | "avis";

type EventPresenceProps = {
  event: EventDTO;
  onClose: () => void;
};

function isAttendee(value: unknown): value is Attendee {
  return (
    typeof value === "object" &&
    value !== null &&
    "participantId" in value &&
    typeof value.participantId === "number" &&
    "nom" in value &&
    typeof value.nom === "string" &&
    "prenom" in value &&
    typeof value.prenom === "string" &&
    "email" in value &&
    typeof value.email === "string" &&
    "present" in value &&
    typeof value.present === "boolean"
  );
}

function isReview(value: unknown): value is Review {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "contenu" in value &&
    typeof value.contenu === "string" &&
    "date" in value &&
    typeof value.date === "string" &&
    "nom" in value &&
    typeof value.nom === "string" &&
    "prenom" in value &&
    typeof value.prenom === "string"
  );
}

function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
}

/** Imprime une affiche A4 (titre, lieu, horaire, QR code) sans le reste du dashboard */
function printPoster(event: EventDTO, qrUrl: string) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  frame.title = "Impression du QR code";
  document.body.append(frame);
  const page = frame.contentDocument;
  const view = frame.contentWindow;
  if (!page || !view) {
    frame.remove();
    return;
  }

  // textContent (et pas innerHTML) : le titre saisi ne peut pas injecter de code
  const addText = (tag: string, text: string, style: string) => {
    const element = page.createElement(tag);
    element.textContent = text;
    element.style.cssText = style;
    page.body.append(element);
  };
  page.body.style.cssText = "margin:0;padding:12mm;font-family:Arial,sans-serif;text-align:center;color:#1e1a5c";
  addText("h1", event.titre, "margin:0 0 6mm;font-size:30pt;overflow-wrap:anywhere");
  addText(
    "p",
    [formatDateTime(event.dateDebut), event.lieu].filter(Boolean).join(" · "),
    "margin:0 0 8mm;font-size:15pt",
  );
  const image = page.createElement("img");
  image.alt = "";
  image.style.cssText = "width:120mm;height:120mm";
  page.body.append(image);
  addText("p", "Scannez pour confirmer votre présence", "margin:8mm 0 0;font-size:19pt;font-weight:bold");
  addText("p", "et donner votre avis sur l’atelier", "margin:2mm 0 0;font-size:15pt");

  view.addEventListener("afterprint", () => frame.remove());
  image.addEventListener("load", () => {
    view.focus();
    view.print();
  });
  image.src = qrUrl;
}

/** Panneau du dashboard : QR code d'un atelier, présences et avis */
export function EventPresence({ event, onClose }: EventPresenceProps) {
  const [tab, setTab] = useState<Tab>("qrcode");
  const [data, setData] = useState<LoadedData | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let qrUrl: string | null = null;

    async function load() {
      try {
        const { signal } = controller;
        const [qrResponse, presencesResponse, avisResponse] = await Promise.all([
          adminFetch(`evenements/${event.id}/qrcode`, { signal }),
          adminFetch(`evenements/${event.id}/presences`, { signal }),
          adminFetch(`evenements/${event.id}/avis`, { signal }),
        ]);
        const [image, presences, reviews]: [Blob, unknown, unknown] = await Promise.all([
          qrResponse.blob(),
          presencesResponse.json(),
          avisResponse.json(),
        ]);
        if (signal.aborted) return;
        if (
          typeof presences !== "object" ||
          presences === null ||
          !("participants" in presences) ||
          !Array.isArray(presences.participants) ||
          !presences.participants.every(isAttendee) ||
          !Array.isArray(reviews) ||
          !reviews.every(isReview)
        ) {
          throw new Error("Le serveur a renvoyé un format de données inattendu.");
        }
        qrUrl = URL.createObjectURL(image);
        setErrorMessage("");
        setData({ qrUrl, attendees: presences.participants, reviews });
      } catch (error) {
        if (controller.signal.aborted) return;
        setErrorMessage(error instanceof Error ? error.message : "Impossible de charger les données.");
      }
    }

    void load();
    return () => {
      controller.abort();
      if (qrUrl) URL.revokeObjectURL(qrUrl);
    };
  }, [event.id, reload]);

  // Écouté sur toute la page : Échap marche même si le bouton qui avait le focus a disparu
  useEffect(() => {
    const onKey = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function regenerate() {
    const confirmed = window.confirm(
      "Générer un nouveau QR code ?\n\nL’ancien ne marchera plus : il faudra réimprimer l’affiche. Les présences déjà confirmées sont conservées.",
    );
    if (!confirmed) return;

    setIsRegenerating(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await adminFetch(`evenements/${event.id}/qrcode/regenerer`, { method: "POST" });
      // On retire l'ancienne image tout de suite pour ne pas l'imprimer par erreur
      setData(null);
      setReload((current) => current + 1);
      setSuccessMessage("Nouveau QR code créé. Pensez à réimprimer l’affiche.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Impossible de générer un nouveau QR code.");
    } finally {
      setIsRegenerating(false);
    }
  }

  const presentCount = data?.attendees.filter((attendee) => attendee.present).length ?? 0;
  const tabs = [
    { id: "qrcode", label: "QR code", count: null },
    { id: "presences", label: "Présences", count: data ? `${presentCount}/${data.attendees.length}` : null },
    { id: "avis", label: "Avis", count: data ? data.reviews.length : null },
  ] as const;

  return (
    <div className="dash-drawer">
      <button
        className="dash-drawer__backdrop"
        type="button"
        aria-label="Fermer le panneau"
        tabIndex={-1}
        onClick={onClose}
      />
      <section
        className="dash-drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-presence-heading"
      >
        <header className="dash-drawer__head">
          <div>
            <span className="dash-head__eyebrow">QR code, présences et avis</span>
            <h3 id="event-presence-heading">{event.titre}</h3>
            <p>{[formatDateTime(event.dateDebut), event.lieu].filter(Boolean).join(" · ")}</p>
          </div>
          <button className="dash-icon-button" type="button" aria-label="Fermer" autoFocus onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="event-presence">
          <div className="event-presence__bar">
            <div className="dash-chips" role="group" aria-label="Choisir ce qui est affiché">
              {tabs.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={tab === item.id ? "dash-chip is-active" : "dash-chip"}
                  aria-pressed={tab === item.id}
                  onClick={() => setTab(item.id)}
                >
                  {item.label} {item.count !== null && <em>{item.count}</em>}
                </button>
              ))}
            </div>
            <button className="dash-link" type="button" onClick={() => setReload((current) => current + 1)}>
              Actualiser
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

          {!data && !errorMessage && (
            <div className="dash-loading" role="status">
              <span className="dash-loading__spinner" aria-hidden="true" />
              Chargement…
            </div>
          )}

          {data && tab === "qrcode" && (
            <div className="event-presence__qr">
              {/* Image privée chargée avec le token admin : next/image ne peut pas la traiter */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={data.qrUrl} alt={`QR code de présence de l’atelier ${event.titre}`} />
              <p>
                À afficher dans la salle. Les inscrits peuvent le scanner du début de l’atelier jusqu’à 30 minutes
                après la fin.
              </p>
              <div className="event-presence__actions">
                <button
                  className="button button--primary button--small"
                  type="button"
                  disabled={isRegenerating}
                  onClick={() => printPoster(event, data.qrUrl)}
                >
                  Imprimer l’affiche
                </button>
                <a
                  className="button button--outline button--small"
                  href={data.qrUrl}
                  download={`qrcode-atelier-${event.id}.png`}
                >
                  Télécharger l’image
                </a>
              </div>
              <button
                className="dash-link"
                type="button"
                disabled={isRegenerating}
                onClick={() => void regenerate()}
              >
                {isRegenerating ? "Création en cours…" : "Générer un nouveau code (l’ancien ne marchera plus)"}
              </button>
            </div>
          )}

          {data && tab === "presences" &&
            (data.attendees.length > 0 ? (
              <ul className="event-presence__list">
                {data.attendees.map((attendee) => (
                  <li key={attendee.participantId}>
                    <div>
                      <strong>
                        {attendee.prenom} {attendee.nom}
                      </strong>
                      <span>{attendee.email}</span>
                    </div>
                    <span className={attendee.present ? "presence-tag presence-tag--ok" : "presence-tag"}>
                      {attendee.present ? "Présent" : "Non scanné"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="dash-empty dash-empty--box">
                <Icon name="users" size={26} />
                <p>Personne n’est inscrit à cet atelier.</p>
              </div>
            ))}

          {data && tab === "avis" &&
            (data.reviews.length > 0 ? (
              <ul className="event-presence__list event-presence__list--reviews">
                {data.reviews.map((review) => (
                  <li key={review.id}>
                    <strong>
                      {review.prenom} {review.nom}
                    </strong>
                    <span>{formatDateTime(review.date)}</span>
                    <p>{review.contenu}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="dash-empty dash-empty--box">
                <Icon name="pen" size={26} />
                <p>Aucun avis pour le moment.</p>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
