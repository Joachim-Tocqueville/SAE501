"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { adminFetch } from "@/lib/admin-api";
import {
  DISCOVERY_OPTIONS,
  isSurveyResponse,
  RATING_OPTIONS,
  SPACE_OPTIONS,
  type SurveyResponse,
} from "@/lib/survey";

type Option = { value: string; label: string };

function percent(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
}

/** Répartition des réponses à une question, une barre par choix */
function Breakdown({
  id,
  title,
  description,
  options,
  total,
  count,
}: {
  id: string;
  title: string;
  description: string;
  options: readonly Option[];
  total: number;
  count: (value: string) => number;
}) {
  return (
    <section className="dash-panel" aria-labelledby={id}>
      <header className="dash-panel__head">
        <div>
          <h3 id={id}>{title}</h3>
          <p>{description}</p>
        </div>
      </header>
      <ul className="dash-fill">
        {options.map((option) => {
          const value = count(option.value);
          return (
            <li key={option.value}>
              <div className="dash-fill__top">
                <strong>{option.label}</strong>
                <span>
                  {percent(value, total)} % · {value}
                </span>
              </div>
              <div className="dash-bar dash-bar--ok" aria-hidden="true">
                <span style={{ width: `${percent(value, total)}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Onglet « Questionnaire » du dashboard : résultats de la page /questionnaire */
export function SurveyResults() {
  const [responses, setResponses] = useState<SurveyResponse[] | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await adminFetch("questionnaire", { signal: controller.signal });
        const payload: unknown = await response.json();
        if (controller.signal.aborted) return;
        if (!Array.isArray(payload) || !payload.every(isSurveyResponse)) {
          throw new Error("Le serveur a renvoyé un format de données inattendu.");
        }
        setResponses(payload);
      } catch (error) {
        if (controller.signal.aborted) return;
        setErrorMessage(error instanceof Error ? error.message : "Impossible de charger les réponses.");
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  if (errorMessage) {
    return (
      <p className="form-message form-message--error" role="alert">
        {errorMessage}
      </p>
    );
  }

  if (!responses) {
    return (
      <div className="dash-loading" role="status">
        <span className="dash-loading__spinner" aria-hidden="true" />
        Chargement des réponses au questionnaire…
      </div>
    );
  }

  if (responses.length === 0) {
    return (
      <div className="dash-card">
        <div className="dash-empty dash-empty--box">
          <Icon name="mail" size={26} />
          <p>Aucune réponse au questionnaire pour le moment.</p>
        </div>
      </div>
    );
  }

  const total = responses.length;
  const satisfied = responses.filter((response) => response.accueil !== "A_AMELIORER").length;
  const comments = responses.filter((response) => response.commentaire !== null);

  return (
    <div className="dash-stats">
      <div className="dash-kpis">
        <article className="dash-kpi dash-kpi--purple">
          <span className="dash-kpi__icon">
            <Icon name="users" size={19} />
          </span>
          <span className="dash-kpi__label">Réponses</span>
          <strong className="dash-kpi__value">{total.toLocaleString("fr-FR")}</strong>
          <span className="dash-kpi__hint">questionnaire anonyme</span>
        </article>
        <article className="dash-kpi dash-kpi--mint">
          <span className="dash-kpi__icon">
            <Icon name="check" size={19} />
          </span>
          <span className="dash-kpi__label">Satisfaits de l’accueil</span>
          <strong className="dash-kpi__value">{percent(satisfied, total)} %</strong>
          <span className="dash-kpi__hint">satisfaisant ou très satisfaisant</span>
        </article>
        <article className="dash-kpi dash-kpi--purple">
          <span className="dash-kpi__icon">
            <Icon name="pen" size={19} />
          </span>
          <span className="dash-kpi__label">Commentaires</span>
          <strong className="dash-kpi__value">{comments.length.toLocaleString("fr-FR")}</strong>
          <span className="dash-kpi__hint">à lire plus bas</span>
        </article>
      </div>

      <div className="dash-panels">
        <Breakdown
          id="survey-rating"
          title="Avis sur l’accueil"
          description="Une seule réponse par visiteur."
          options={RATING_OPTIONS}
          total={total}
          count={(value) => responses.filter((response) => response.accueil === value).length}
        />
        <Breakdown
          id="survey-discovery"
          title="Comment ils ont connu la JPO"
          description="Une seule réponse par visiteur."
          options={DISCOVERY_OPTIONS}
          total={total}
          count={(value) => responses.filter((response) => response.decouverte === value).length}
        />
        <Breakdown
          id="survey-spaces"
          title="Espaces visités"
          description="Plusieurs réponses possibles : le total peut dépasser 100 %."
          options={SPACE_OPTIONS}
          total={total}
          count={(value) => responses.filter((response) => response.espaces.includes(value)).length}
        />
        <section className="dash-panel" aria-labelledby="survey-comments">
          <header className="dash-panel__head">
            <div>
              <h3 id="survey-comments">Commentaires</h3>
              <p>Du plus récent au plus ancien.</p>
            </div>
          </header>
          {comments.length > 0 ? (
            <ul className="event-presence__list event-presence__list--reviews survey-comments">
              {comments.map((response) => (
                <li key={response.id}>
                  <span>
                    {formatDate(response.date)} · accueil{" "}
                    {RATING_OPTIONS.find((option) => option.value === response.accueil)?.label.toLowerCase()}
                  </span>
                  <p>{response.commentaire}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-empty">Aucun commentaire pour le moment.</p>
          )}
        </section>
      </div>
    </div>
  );
}
