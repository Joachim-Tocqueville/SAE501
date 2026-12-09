"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  parseAuthSession,
  readAuthSession,
  saveAuthSession,
  subscribeAuthSession,
} from "@/lib/auth-session";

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
  const [mode, setMode] = useState<AuthMode>("register");
  const [submitted, setSubmitted] = useState(false);
  const [loginSucceeded, setLoginSucceeded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [profile, setProfile] = useState("");
  const [interest, setInterest] = useState("");

  useEffect(() => {
    return subscribeAuthSession(() => {
      if (!readAuthSession()) {
        setMode("login");
        setSubmitted(false);
        setLoginSucceeded(false);
        setErrorMessage("");
      }
    });
  }, []);

  const isRegistering = mode === "register";

  // La question sur les centres d'intérêt n'apparaît qu'une fois un profil choisi,
  // et pas pour les parents / accompagnateurs
  const showInterest = profile !== "" && profile !== "parent";

  function selectMode(nextMode: AuthMode) {
    setMode(nextMode);
    setSubmitted(false);
    setLoginSucceeded(false);
    setErrorMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(false);
    setLoginSucceeded(false);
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
        `http://localhost:8080/api/auth/${isRegistering ? "inscription" : "login"}`,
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

      setLoginSucceeded(true);
    }

    setIsSubmitting(false);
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
          onClick={() => selectMode("register")}
        >
          Inscription
        </button>
        <button
          type="button"
          aria-pressed={!isRegistering}
          disabled={isSubmitting}
          onClick={() => selectMode("login")}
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
          <input name="email" type="email" autoComplete="email" required />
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
      <button
        className="button button--primary"
        type="submit"
        disabled={isSubmitting || (mode === "login" && loginSucceeded)}
      >
        {isSubmitting ? "Envoi en cours…" : isRegistering ? "Créer mon compte" : "Se connecter"}
      </button>
      {submitted && (
        <p className="form-message" role="status">
          Compte créé. Consultez votre boîte mail pour confirmer votre adresse.
        </p>
      )}
      {loginSucceeded && (
        <p className="form-message" role="status">
          Connexion réussie. Votre session est enregistrée pour cet onglet.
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
