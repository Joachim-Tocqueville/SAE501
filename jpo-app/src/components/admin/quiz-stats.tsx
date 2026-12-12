"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { TRUE_FALSE_QUESTIONS } from "@/content/vrai-faux";
import { isQuizStatDTO, type QuizStatDTO } from "@/lib/admin-types";
import { clearAuthSession, readAuthSession } from "@/lib/auth-session";
import { QUIZ_API } from "@/lib/quiz-api";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; stats: QuizStatDTO[] };

/**
 * Onglet « Vrai ou faux » du dashboard : pour chaque question, combien de visiteurs
 * ont bien répondu. Les questions les plus ratées sont en premier : ce sont les idées
 * reçues à expliquer pendant la JPO.
 */
type Props = {
  /** Change à chaque modification des questions, pour recharger les statistiques */
  refreshKey?: number;
};

export function QuizStats({ refreshKey = 0 }: Props) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const session = readAuthSession();
    if (!session || session.role !== "ADMIN") return;
    const controller = new AbortController();

    fetch(`${QUIZ_API}/admin/quiz/statistiques`, {
      headers: { Authorization: `Bearer ${session.token}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) {
          clearAuthSession(session.token);
          setState({ status: "error", message: "Votre session admin a expiré. Reconnectez-vous." });
          return;
        }
        if (response.status === 404) {
          setState({
            status: "error",
            message:
              "Le serveur ne fournit pas encore ces statistiques (route GET /api/admin/quiz/statistiques à créer côté back).",
          });
          return;
        }
        if (!response.ok) {
          setState({ status: "error", message: `Impossible de charger les statistiques (erreur ${response.status}).` });
          return;
        }
        const payload: unknown = await response.json();
        if (!Array.isArray(payload) || !payload.every(isQuizStatDTO)) {
          setState({ status: "error", message: "Le serveur a renvoyé un format de données inattendu." });
          return;
        }
        setState({ status: "ready", stats: payload });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ status: "error", message: "Impossible de joindre le serveur pour charger les statistiques." });
        }
      });

    return () => controller.abort();
  }, [refreshKey]);

  if (state.status === "loading") {
    return (
      <div className="dash-loading" role="status">
        <span className="dash-loading__spinner" aria-hidden="true" />
        Chargement des réponses au vrai ou faux…
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="dash-card">
        <div className="dash-empty dash-empty--box">
          <Icon name="info" size={26} />
          <p>{state.message}</p>
        </div>
      </div>
    );
  }

  // Le back renvoie l'affirmation de chaque question ; sinon (ancienne version) on reprend la liste locale
  const fromServer = state.stats.some((stat) => stat.affirmation !== undefined);
  const rows = (
    fromServer
      ? state.stats.map((stat) => ({
          question: {
            id: stat.questionId,
            statement: stat.affirmation ?? stat.questionId,
            answer: stat.reponse ?? false,
            hidden: stat.active === false,
          },
          stat,
        }))
      : TRUE_FALSE_QUESTIONS.map((question) => ({
          question: { ...question, hidden: false },
          stat: state.stats.find((stat) => stat.questionId === question.id),
        }))
  )
    .map(({ question, stat }) => {
      const total = stat?.total ?? 0;
      const correct = stat?.correctes ?? 0;
      return { question, total, correct, rate: total > 0 ? correct / total : null };
    })
    .sort((a, b) => (a.rate ?? 2) - (b.rate ?? 2));

  const totalAnswers = rows.reduce((sum, row) => sum + row.total, 0);
  const totalCorrect = rows.reduce((sum, row) => sum + row.correct, 0);
  const worst = rows.find((row) => row.rate !== null);

  return (
    <div className="dash-stats">
      <div className="dash-kpis">
        <article className="dash-kpi dash-kpi--purple">
          <span className="dash-kpi__icon">
            <Icon name="check" size={19} />
          </span>
          <span className="dash-kpi__label">Réponses enregistrées</span>
          <strong className="dash-kpi__value">{totalAnswers.toLocaleString("fr-FR")}</strong>
          <span className="dash-kpi__hint">sur {rows.length} questions</span>
        </article>
        <article className="dash-kpi dash-kpi--mint">
          <span className="dash-kpi__icon">
            <Icon name="chart" size={19} />
          </span>
          <span className="dash-kpi__label">Bonnes réponses</span>
          <strong className="dash-kpi__value">
            {totalAnswers > 0 ? `${Math.round((totalCorrect / totalAnswers) * 100)} %` : "—"}
          </strong>
          <span className="dash-kpi__hint">toutes questions confondues</span>
        </article>
        <article className="dash-kpi dash-kpi--red">
          <span className="dash-kpi__icon">
            <Icon name="info" size={19} />
          </span>
          <span className="dash-kpi__label">Idée reçue n° 1</span>
          <strong className="dash-kpi__value">{worst?.rate != null ? `${Math.round(worst.rate * 100)} %` : "—"}</strong>
          <span className="dash-kpi__hint">{worst ? `de bonnes réponses à « ${worst.question.statement} »` : "Pas encore de réponse"}</span>
        </article>
      </div>

      <section className="dash-panel" aria-labelledby="quiz-stats-heading">
        <header className="dash-panel__head">
          <div>
            <h3 id="quiz-stats-heading">Résultats par question</h3>
            <p>Les questions les plus ratées en premier : ce sont les idées reçues à expliquer pendant la JPO.</p>
          </div>
        </header>
        <ul className="dash-fill quiz-stats">
          {rows.map(({ question, total, correct, rate }) => {
            const level = rate === null ? "ok" : rate < 0.5 ? "full" : rate < 0.75 ? "high" : "ok";
            return (
              <li key={question.id}>
                <div className="dash-fill__top">
                  <strong title={question.statement}>
                    {question.statement}
                    {question.hidden && <em className="quiz-stats__hidden"> · masquée</em>}
                  </strong>
                  <span>
                    {rate === null ? "Aucune réponse" : `${Math.round(rate * 100)} % · ${correct}/${total}`}
                  </span>
                </div>
                <div className={`dash-bar dash-bar--${level}`} aria-hidden="true">
                  <span style={{ width: `${rate === null ? 0 : Math.max(rate * 100, 2)}%` }} />
                </div>
                <span className="quiz-stats__answer">
                  Bonne réponse : <strong>{question.answer ? "Vrai" : "Faux"}</strong>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
