"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  parseAuthSession,
  parseReturnPath,
  readAuthSession,
  saveAuthSession,
  subscribeAuthSession,
} from "@/lib/auth-session";
import { API_URL } from "@/lib/api";

const profiles = [
  { value: "lyceen", label: "Lycéen(ne)" },
  { value: "etudiant", label: "Étudiant(e)" },
  { value: "parent", label: "Parent ou accompagnateur" },
  { value: "autre", label: "Autre" },
];

// Centres d'intérêt proposés aux futurs étudiants (pas aux parents / accompagnateurs)
const interests = [
  { value: "3d", label: "J’aime la 3D et le jeu vidéo" },
  { value: "code", label: "J’aime le code et le développement web" },
  { value: "graphisme", label: "Le graphisme et le design" },
  { value: "audiovisuel", label: "La vidéo et l’audiovisuel" },
  { value: "communication", label: "La communication et les réseaux sociaux" },
  { value: "decouverte", label: "Je découvre, je ne sais pas encore" },
  { value: "autre", label: "Autre" },
];

type AuthMode = "register" | "login";

/** Change l'onglet dans l'URL sans recharger la page (useSearchParams suit automatiquement) */
function showMode(mode: AuthMode) {
  const params = new URLSearchParams();
  if (mode === "login") params.set("mode", "connexion");
  // On garde la page de retour (QR code de présence) quand on passe d'un onglet à l'autre
  const returnPath = parseReturnPath(new URLSearchParams(window.location.search).get("retour"));
  if (returnPath) params.set("retour", returnPath);
  const query = params.toString();
  window.history.replaceState(null, "", query ? `/inscription?${query}` : "/inscription");
}

/** Résultat du lien de confirmation reçu par mail : le back redirige ici avec ?confirme=1 ou ?confirme=0&erreur=… */
function getConfirmation(params: { get(name: string): string | null }) {
  const confirme = params.get("confirme");
  if (confirme === "1") {
    return { ok: true, message: "Votre adresse e-mail est confirmée. Vous pouvez vous connecter." };
  }
  if (confirme !== "0") return null;
  return {
    ok: false,
    message:
      params.get("erreur") === "expire"
        ? "Ce lien de confirmation a expiré. Saisissez votre adresse e-mail pour en recevoir un nouveau."
        : "Ce lien n’est pas valide ou a déjà été utilisé. Si votre compte est déjà confirmé, connectez-vous. Sinon, saisissez votre adresse e-mail pour recevoir un nouveau lien.",
  };
}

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

export function RegistrationForm() {
  const router = useRouter();
  // L'onglet ouvert vient de l'URL : le bouton « Se connecter » du header mène à ?mode=connexion
  const searchParams = useSearchParams();
  const mode: AuthMode = searchParams.get("mode") === "connexion" ? "login" : "register";
  const confirmation = mode === "login" ? getConfirmation(searchParams) : null;
  const emailInput = useRef<HTMLInputElement>(null);
  const [resendMessage, setResendMessage] = useState("");
  const [previousMode, setPreviousMode] = useState(mode);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [profile, setProfile] = useState("");
  const [interest, setInterest] = useState("");

  // Changement d'onglet : on efface les messages de l'onglet précédent
  if (mode !== previousMode) {
    setPreviousMode(mode);
    setSubmitted(false);
    setResendMessage("");
    setErrorMessage("");
  }

  useEffect(() => {
    return subscribeAuthSession(() => {
      if (!readAuthSession()) {
        showMode("login");
        setSubmitted(false);
        setErrorMessage("");
      }
    });
  }, []);

  const isRegistering = mode === "register";

  // La question sur les centres d'intérêt n'apparaît qu'une fois un profil choisi,
  // et pas pour les parents / accompagnateurs
  const showInterest = profile !== "" && profile !== "parent";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(false);
    setResendMessage("");
    setErrorMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const formValue = (name: string) => {
      const value = formData.get(name);
      return typeof value === "string" ? value : "";
    };
    const selectedProfile = profiles.find((item) => item.value === profile)?.label;
    const selectedInterest = interests.find((item) => item.value === interest)?.label;
    const raison = [
      selectedProfile,
      selectedInterest,
      interest === "autre" ? formValue("interestOther") : null,
    ]
      .filter((value): value is string => typeof value === "string" && value.length > 0)
      .join(" - ");

    const requestBody = isRegistering
      ? {
          prenom: formValue("firstName"),
          nom: formValue("lastName"),
          email: formValue("email"),
          password: formValue("password"),
          raison,
        }
      : {
          email: formValue("email"),
          password: formValue("password"),
        };

    let response: Response;
    try {
      response = await fetch(
        `${API_URL}/auth/${isRegistering ? "inscription" : "login"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        },
      );
    } catch {
      setErrorMessage("Impossible de joindre le serveur. Vérifiez qu’il est démarré.");
      setIsSubmitting(false);
      return;
    }

    if (!response.ok) {
      const payload: unknown = await response.json().catch(() => null);
      setErrorMessage(
        getApiErrorMessage(payload) ??
          `La ${isRegistering ? "création du compte" : "connexion"} a échoué (erreur ${response.status}).`,
      );
      setIsSubmitting(false);
      return;
    }

    if (isRegistering) {
      setSubmitted(true);
    } else {
      const payload: unknown = await response.json().catch(() => null);
      const credentials = parseAuthSession(payload);
      if (!credentials) {
        setErrorMessage("La réponse du serveur ne contient pas les informations de connexion attendues.");
        setIsSubmitting(false);
        return;
      }

      try {
        saveAuthSession(credentials);
      } catch {
        setErrorMessage("Connexion réussie, mais la session n’a pas pu être enregistrée dans cet onglet.");
        setIsSubmitting(false);
        return;
      }

      router.replace(
        credentials.role === "ADMIN" ? "/dashboard" : (parseReturnPath(searchParams.get("retour")) ?? "/"),
      );
    }

    setIsSubmitting(false);
  }

  /** Demande un nouveau lien de confirmation pour l'adresse saisie dans le formulaire */
  async function resendConfirmation() {
    const input = emailInput.current;
    if (!input || !input.reportValidity()) return;

    setErrorMessage("");
    setResendMessage("");
    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/auth/renvoyer-confirmation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: input.value }),
      });
      if (response.ok) {
        setResendMessage(
          "Si un compte non confirmé existe pour cette adresse, un nouveau lien vient d’être envoyé. Consultez votre boîte mail.",
        );
      } else {
        const payload: unknown = await response.json().catch(() => null);
        setErrorMessage(
          getApiErrorMessage(payload) ?? `Le lien n’a pas pu être renvoyé (erreur ${response.status}).`,
        );
      }
    } catch {
      setErrorMessage("Impossible de joindre le serveur. Vérifiez qu’il est démarré.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <div
        className="auth-switcher"
        id="connexion"
        role="group"
        aria-label="Choisir entre inscription et connexion"
      >
        <button
          type="button"
          aria-pressed={isRegistering}
          disabled={isSubmitting}
          onClick={() => showMode("register")}
        >
          Inscription
        </button>
        <button
          type="button"
          aria-pressed={!isRegistering}
          disabled={isSubmitting}
          onClick={() => showMode("login")}
        >
          Connexion
        </button>
      </div>
      <div className="form-card__heading">
        <span className="eyebrow">Journée portes ouvertes</span>
        <h2>{isRegistering ? "Créez votre compte participant" : "Connectez-vous à votre compte"}</h2>
        <p>
          {isRegistering
            ? "Un lien de confirmation sera envoyé à l’adresse e-mail indiquée."
            : "Saisissez l’adresse e-mail et le mot de passe de votre compte."}
        </p>
      </div>
      {confirmation && (
        <p
          className={confirmation.ok ? "form-message" : "form-message form-message--error"}
          role={confirmation.ok ? "status" : "alert"}
        >
          {confirmation.message}
        </p>
      )}
      <div className="form-grid">
        {isRegistering && (
          <>
            <label className="form-field">
              <span>Prénom</span>
              <input name="firstName" autoComplete="given-name" maxLength={100} required />
            </label>
            <label className="form-field">
              <span>Nom</span>
              <input name="lastName" autoComplete="family-name" maxLength={100} required />
            </label>
          </>
        )}
        <label className="form-field">
          <span>Adresse e-mail</span>
          <input ref={emailInput} name="email" type="email" autoComplete="email" required />
        </label>
        <label className="form-field">
          <span>Mot de passe</span>
          <input
            name="password"
            type="password"
            autoComplete={isRegistering ? "new-password" : "current-password"}
            minLength={isRegistering ? 8 : undefined}
            maxLength={isRegistering ? 72 : undefined}
            required
          />
        </label>
        {isRegistering && (
          <>
            <label className="form-field">
              <span>Vous êtes</span>
              <select
                name="profile"
                value={profile}
                onChange={(event) => setProfile(event.target.value)}
                required
              >
                <option value="" disabled>
                  Sélectionnez votre profil
                </option>
                {profiles.map((item) => (
                  <option value={item.value} key={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            {showInterest && (
              <div className="form-field form-field--full form-field--reveal">
                <label className="form-field">
                  <span>Qu’est-ce qui vous intéresse dans la formation ?</span>
                  <select
                    name="interest"
                    value={interest}
                    onChange={(event) => setInterest(event.target.value)}
                    required
                  >
                    <option value="" disabled>
                      Choisissez ce qui vous attire
                    </option>
                    {interests.map((item) => (
                      <option value={item.value} key={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                {interest === "autre" && (
                  <label className="form-field form-field--reveal">
                    <span>Précisez</span>
                    <input
                      name="interestOther"
                      placeholder="Par exemple : la photo, le motion design…"
                      maxLength={150}
                      required
                    />
                  </label>
                )}
              </div>
            )}
          </>
        )}
      </div>
      {isRegistering && (
        <p className="form-privacy">
          Ces informations servent seulement à organiser la JPO. Vous pouvez demander à les voir, les corriger ou les
          supprimer : <Link href="/informations/confidentialite">vos données et vos droits</Link>.
        </p>
      )}
      <button
        className="button button--primary"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Envoi en cours…" : isRegistering ? "Créer mon compte" : "Se connecter"}
      </button>
      {confirmation && !confirmation.ok && (
        <button
          className="button button--outline"
          type="button"
          disabled={isSubmitting}
          onClick={() => void resendConfirmation()}
        >
          Renvoyer le mail de confirmation
        </button>
      )}
      {resendMessage && (
        <p className="form-message" role="status">
          {resendMessage}
        </p>
      )}
      {submitted && (
        <p className="form-message" role="status">
          Compte créé. Consultez votre boîte mail pour confirmer votre adresse.
        </p>
      )}
      {errorMessage && (
        <p className="form-message form-message--error" role="alert">
          {errorMessage}
        </p>
      )}
    </form>
  );
}
