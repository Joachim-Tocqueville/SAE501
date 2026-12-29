"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import {
  clearAuthSession,
  getAuthRoleSnapshot,
  readAuthSession,
  subscribeAuthSession,
  type AuthRole,
} from "@/lib/auth-session";
import { API_URL } from "@/lib/api";

const API = `${API_URL}/participant/evenements`;
const MAX_REVIEW_LENGTH = 2000;

type Presence = { titre: string; avis: string | null };
type ApiResult = { ok: true; presence: Presence } | { ok: false; message: string };

type PresenceCheckProps = { eventId: string; code: string };

function parsePresence(value: unknown): Presence | null {
  if (typeof value !== "object" || value === null) return null;
  if (!("titre" in value) || typeof value.titre !== "string") return null;
  // Le back n'envoie pas « avis » tant que le participant n'en a pas laissé
  const avis = "avis" in value && typeof value.avis === "string" ? value.avis : null;
  return { titre: value.titre, avis };
}

/** Appelle le back avec le compte connecté (présence ou avis : même format de réponse) */
async function sendToApi(url: string, method: "POST" | "PUT", body: object, signal?: AbortSignal): Promise<ApiResult> {
  const session = readAuthSession();
  if (!session) {
    clearAuthSession();
    return { ok: false, message: "Votre session a expiré. Reconnectez-vous." };
  }

  try {
    const response = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${session.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    const payload: unknown = await response.json().catch(() => null);
    // 401 seulement : ici, une 403 veut dire « mauvais QR code », la session reste valable
    if (response.status === 401) clearAuthSession(session.token);
    if (!response.ok) {
      const message =
        typeof payload === "object" && payload !== null && "message" in payload && typeof payload.message === "string"
          ? payload.message
          : `Le serveur a répondu une erreur (${response.status}).`;
      return { ok: false, message };
    }
    const presence = parsePresence(payload);
    return presence
      ? { ok: true, presence }
      : { ok: false, message: "Le serveur a renvoyé un format de données inattendu." };
  } catch {
    return { ok: false, message: "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez." };
  }
}

function PresenceCard({ icon, title, children }: { icon: "lock" | "info" | "check"; title: string; children: ReactNode }) {
  return (
    <div className="presence-card">
      <span className="presence-card__icon">
        <Icon name={icon} size={24} />
      </span>
      <h1>{title}</h1>
      {children}
    </div>
  );
}

export function PresenceCheck({ eventId, code }: PresenceCheckProps) {
  const role = useSyncExternalStore<AuthRole | "anonymous" | "loading">(
    subscribeAuthSession,
    getAuthRoleSnapshot,
    () => "loading",
  );

  if (!code) {
    return (
      <PresenceCard icon="info" title="QR code incomplet">
        <p role="alert">Scannez de nouveau le QR code affiché dans la salle de l’atelier.</p>
      </PresenceCard>
    );
  }

  if (role === "loading") return <p role="status">Vérification de la session…</p>;

  if (role === "ADMIN") {
    return (
      <PresenceCard icon="lock" title="Réservé aux participants">
        <p>Vous êtes connecté avec un compte administrateur : seul un participant peut confirmer sa présence.</p>
        <Link className="button button--primary" href="/dashboard">
          Aller au dashboard
        </Link>
      </PresenceCard>
    );
  }

  if (role === "anonymous") {
    const returnPath = `/presence/${eventId}?code=${encodeURIComponent(code)}`;
    return (
      <PresenceCard icon="lock" title="Confirmez votre présence">
        <p>Connectez-vous avec votre compte participant. Vous reviendrez ensuite automatiquement ici.</p>
        <Link
          className="button button--primary"
          href={`/inscription?mode=connexion&retour=${encodeURIComponent(returnPath)}#connexion`}
        >
          Se connecter
        </Link>
      </PresenceCard>
    );
  }

  return <ParticipantPresence key={`${eventId}-${code}`} eventId={eventId} code={code} />;
}

/** Participant connecté : la présence est confirmée dès l'ouverture de la page */
function ParticipantPresence({ eventId, code }: PresenceCheckProps) {
  const [result, setResult] = useState<ApiResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    // Rescanner ou recharger la page ne pose pas de problème : le back garde la présence confirmée
    void sendToApi(`${API}/${eventId}/presence`, "POST", { code }, controller.signal).then((response) => {
      if (!controller.signal.aborted) setResult(response);
    });
    return () => controller.abort();
  }, [eventId, code, attempt]);

  if (!result) return <p role="status">Confirmation de votre présence…</p>;

  if (!result.ok) {
    return (
      <PresenceCard icon="info" title="Présence non confirmée">
        <p role="alert">{result.message}</p>
        <button
          className="button button--primary"
          type="button"
          onClick={() => {
            setResult(null);
            setAttempt((current) => current + 1);
          }}
        >
          Réessayer
        </button>
        <Link className="button button--outline" href="/programme">
          Voir le programme
        </Link>
      </PresenceCard>
    );
  }

  return (
    <PresenceCard icon="check" title="Présence confirmée">
      <p role="status">
        Merci d’être venu à « <strong>{result.presence.titre}</strong> ».
      </p>
      <ReviewForm eventId={eventId} initialReview={result.presence.avis} />
    </PresenceCard>
  );
}

/** Avis sur l'atelier : un seul par participant, modifiable */
function ReviewForm({ eventId, initialReview }: { eventId: string; initialReview: string | null }) {
  const [savedReview, setSavedReview] = useState(initialReview);
  const [text, setText] = useState(initialReview ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const contenu = text.trim();
    if (!contenu) {
      setMessage({ ok: false, text: "Écrivez votre avis avant de l’envoyer." });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);
    const response = await sendToApi(`${API}/${eventId}/avis`, "PUT", { contenu });
    setIsSubmitting(false);
    if (!response.ok) {
      setMessage({ ok: false, text: response.message });
      return;
    }
    setSavedReview(response.presence.avis);
    setText(response.presence.avis ?? contenu);
    setMessage({ ok: true, text: "Merci, votre avis est enregistré." });
  }

  return (
    <form className="presence-review" onSubmit={handleSubmit}>
      <label className="form-field">
        <span>{savedReview ? "Votre avis (modifiable)" : "Qu’avez-vous pensé de cet atelier ?"}</span>
        <textarea
          name="contenu"
          rows={5}
          maxLength={MAX_REVIEW_LENGTH}
          value={text}
          onChange={(event) => setText(event.target.value)}
          required
        />
      </label>
      <p className="presence-review__note">Votre avis sera lu, avec votre nom, par l’équipe enseignante.</p>
      <button className="button button--primary" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Envoi en cours…" : savedReview ? "Modifier mon avis" : "Envoyer mon avis"}
      </button>
      {message && (
        <p
          className={message.ok ? "form-message" : "form-message form-message--error"}
          role={message.ok ? "status" : "alert"}
        >
          {message.text}
        </p>
      )}
    </form>
  );
}
