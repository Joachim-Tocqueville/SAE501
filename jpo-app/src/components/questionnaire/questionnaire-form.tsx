"use client";

import { useState, type FormEvent } from "react";
import { API_URL } from "@/lib/api";
import { DISCOVERY_OPTIONS, RATING_OPTIONS, SPACE_OPTIONS } from "@/lib/survey";

export function QuestionnaireForm() {
  const [submitted, setSubmitted] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch(`${API_URL}/questionnaire`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decouverte: formData.get("discovery"),
          espaces: formData.getAll("spaces"),
          accueil: formData.get("rating"),
          commentaire: formData.get("comment"),
        }),
      });
      if (response.ok) setSubmitted(true);
      else setErrorMessage(`Votre avis n’a pas pu être enregistré (erreur ${response.status}). Réessayez.`);
    } catch {
      setErrorMessage("Impossible de joindre le serveur. Vos réponses sont toujours là : réessayez dans un instant.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Le formulaire disparaît une fois envoyé : pas de double envoi par erreur
  if (submitted) {
    return (
      <div className="form-card survey-card" role="status">
        <div className="form-card__heading">
          <span className="eyebrow">C’est envoyé</span>
          <h2>Merci pour votre retour !</h2>
          <p>Votre réponse anonyme nous aidera à préparer les prochaines portes ouvertes.</p>
        </div>
      </div>
    );
  }

  return (
    <form className="form-card survey-card" onSubmit={handleSubmit}>
      <div className="form-card__heading">
        <span className="eyebrow">Votre retour compte</span>
        <h2>Comment s’est passée votre visite ?</h2>
        <p>Le questionnaire est anonyme et prend environ 2 minutes.</p>
      </div>
      <fieldset className="form-fieldset">
        <legend>Comment avez-vous connu cette journée portes ouvertes ?</legend>
        <div className="choice-row">
          {DISCOVERY_OPTIONS.map((option) => (
            <label className="choice-chip" key={option.value}>
              <input type="radio" name="discovery" value={option.value} required />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="form-fieldset">
        <legend>Quels espaces avez-vous visités ?</legend>
        <div className="choice-row">
          {SPACE_OPTIONS.map((option) => (
            <label className="choice-chip" key={option.value}>
              <input type="checkbox" name="spaces" value={option.value} />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="form-field">
        <span>Votre avis sur l’accueil</span>
        <select name="rating" defaultValue="" required>
          <option value="" disabled>
            Choisissez une réponse
          </option>
          {RATING_OPTIONS.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="form-field">
        <span>Un commentaire ou une suggestion ?</span>
        <textarea name="comment" rows={4} maxLength={2000} placeholder="Votre réponse (facultatif)" />
      </label>
      <button className="button button--mint" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Envoi en cours…" : "Envoyer mon avis"}
      </button>
      {errorMessage && (
        <p className="form-message form-message--error" role="alert">
          {errorMessage}
        </p>
      )}
    </form>
  );
}
