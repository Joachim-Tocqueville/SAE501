"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { clearAuthSession, readAuthSession } from "@/lib/auth-session";
import { QUIZ_API, isQuizQuestionDTO, type QuizQuestionDTO, type QuizQuestionRequest } from "@/lib/quiz-api";

type Editor = { key: number; question: QuizQuestionDTO | null };

type Props = {
  /** Appelé après chaque modification, pour recharger les statistiques */
  onChange: () => void;
};

const STATEMENT_MAX = 300;
const EXPLANATION_MAX = 600;

/**
 * Onglet « Vrai ou faux » du dashboard : liste des questions, ajout, modification
 * (affirmation, bonne réponse, explication), masquage et suppression.
 */
export function QuizQuestionManager({ onChange }: Props) {
  const [questions, setQuestions] = useState<QuizQuestionDTO[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [busy, setBusy] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const session = readAuthSession();
    if (!session || session.role !== "ADMIN") return;
    const controller = new AbortController();

    fetch(`${QUIZ_API}/admin/quiz/questions`, {
      headers: { Authorization: `Bearer ${session.token}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) {
          clearAuthSession(session.token);
          setLoadError("Votre session admin a expiré. Reconnectez-vous.");
          return;
        }
        if (!response.ok) {
          setLoadError(
            response.status === 404
              ? "Le serveur ne gère pas encore les questions (route GET /api/admin/quiz/questions)."
              : `Impossible de charger les questions (erreur ${response.status}).`,
          );
          return;
        }
        const payload: unknown = await response.json();
        if (!Array.isArray(payload) || !payload.every(isQuizQuestionDTO)) {
          setLoadError("Le serveur a renvoyé un format de questions inattendu.");
          return;
        }
        setLoadError("");
        setQuestions(payload);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError("Impossible de joindre le serveur pour charger les questions.");
      });

    return () => controller.abort();
  }, [reload]);

  function openEditor(question: QuizQuestionDTO | null) {
    setErrorMessage("");
    setSuccessMessage("");
    setEditor({ key: Date.now(), question });
  }

  /** Envoie une requête admin ; renvoie la réponse, ou null après avoir affiché l'erreur */
  async function send(url: string, method: string, body?: QuizQuestionRequest) {
    const session = readAuthSession();
    if (!session || session.role !== "ADMIN") {
      setErrorMessage("Votre session admin a expiré. Reconnectez-vous.");
      return null;
    }
    try {
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${session.token}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (response.status === 401 || response.status === 403) {
        clearAuthSession(session.token);
        setErrorMessage("Votre session admin a expiré. Reconnectez-vous.");
        return null;
      }
      if (!response.ok) {
        setErrorMessage(await readError(response));
        return null;
      }
      return response;
    } catch {
      setErrorMessage("Impossible de joindre le serveur.");
      return null;
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    const form = new FormData(event.currentTarget);
    const body: QuizQuestionRequest = {
      affirmation: String(form.get("affirmation") ?? "").trim(),
      reponse: form.get("reponse") === "true",
      explication: String(form.get("explication") ?? "").trim(),
      active: form.get("active") === "on",
    };
    setBusy("save");
    setErrorMessage("");
    const editing = editor.question;
    const response = await send(
      editing ? `${QUIZ_API}/admin/quiz/questions/${editing.id}` : `${QUIZ_API}/admin/quiz/questions`,
      editing ? "PUT" : "POST",
      body,
    );
    setBusy("");
    if (!response) return;
    setEditor(null);
    setSuccessMessage(editing ? "Question modifiée." : "Question ajoutée.");
    setReload((n) => n + 1);
    onChange();
  }

  async function toggleActive(question: QuizQuestionDTO) {
    setBusy(`toggle-${question.id}`);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await send(`${QUIZ_API}/admin/quiz/questions/${question.id}`, "PUT", {
      affirmation: question.affirmation,
      reponse: question.reponse,
      explication: question.explication,
      active: !question.active,
    });
    setBusy("");
    if (!response) return;
    setSuccessMessage(question.active ? "Question masquée aux visiteurs." : "Question de nouveau proposée aux visiteurs.");
    setReload((n) => n + 1);
    onChange();
  }

  async function remove(question: QuizQuestionDTO) {
    const ok = window.confirm(
      `Supprimer « ${question.affirmation} » ?\n\nSes statistiques seront aussi supprimées. Pour la retirer du jeu en les gardant, masquez-la plutôt.`,
    );
    if (!ok) return;
    setBusy(`delete-${question.id}`);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await send(`${QUIZ_API}/admin/quiz/questions/${question.id}`, "DELETE");
    setBusy("");
    if (!response) return;
    setSuccessMessage("Question supprimée.");
    setReload((n) => n + 1);
    onChange();
  }

  const activeCount = questions?.filter((q) => q.active).length ?? 0;

  return (
    <section className="dash-card quiz-manager" aria-labelledby="quiz-manager-heading">
      <div className="dash-toolbar">
        <div>
          <h2 id="quiz-manager-heading">Questions du vrai ou faux</h2>
          <p>
            {questions
              ? `${questions.length} question${questions.length > 1 ? "s" : ""} · ${activeCount} proposée${activeCount > 1 ? "s" : ""} aux visiteurs (8 tirées au sort par partie)`
              : "Les questions posées sur la page d’accueil."}
          </p>
        </div>
        <button
          className="button button--primary button--small"
          type="button"
          disabled={busy !== "" || !questions}
          onClick={() => openEditor(null)}
        >
          <Icon name="plus" size={16} />
          Ajouter une question
        </button>
      </div>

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

      {loadError ? (
        <div className="dash-empty dash-empty--box">
          <Icon name="info" size={26} />
          <p>{loadError}</p>
        </div>
      ) : !questions ? (
        <div className="dash-loading" role="status">
          <span className="dash-loading__spinner" aria-hidden="true" />
          Chargement des questions…
        </div>
      ) : questions.length === 0 ? (
        <div className="dash-empty dash-empty--box">
          <Icon name="check" size={26} />
          <p>Aucune question : le site utilise la liste par défaut.</p>
        </div>
      ) : (
        <ul className="quiz-list">
          {questions.map((question) => (
            <li className={question.active ? "quiz-row" : "quiz-row is-hidden"} key={question.id}>
              <span className={`quiz-row__answer quiz-row__answer--${question.reponse ? "true" : "false"}`}>
                {question.reponse ? "Vrai" : "Faux"}
              </span>
              <div className="quiz-row__main">
                <strong>{question.affirmation}</strong>
                <p>{question.explication}</p>
                {!question.active && <span className="quiz-row__badge">Masquée aux visiteurs</span>}
              </div>
              <div className="event-row__actions">
                <button
                  className="dash-icon-button"
                  type="button"
                  disabled={busy !== ""}
                  onClick={() => openEditor(question)}
                  aria-label={`Modifier « ${question.affirmation} »`}
                  title="Modifier"
                >
                  <Icon name="pen" size={17} />
                </button>
                <button
                  className={question.active ? "dash-icon-button" : "dash-icon-button is-off"}
                  type="button"
                  disabled={busy !== ""}
                  onClick={() => void toggleActive(question)}
                  aria-label={
                    question.active
                      ? `Masquer « ${question.affirmation} » aux visiteurs`
                      : `Proposer de nouveau « ${question.affirmation} »`
                  }
                  title={question.active ? "Masquer aux visiteurs" : "Proposer aux visiteurs"}
                >
                  {busy === `toggle-${question.id}` ? (
                    <span className="dash-loading__spinner" />
                  ) : (
                    <Icon name="eye" size={17} />
                  )}
                </button>
                <button
                  className="dash-icon-button dash-icon-button--danger"
                  type="button"
                  disabled={busy !== ""}
                  onClick={() => void remove(question)}
                  aria-label={`Supprimer « ${question.affirmation} »`}
                  title="Supprimer"
                >
                  {busy === `delete-${question.id}` ? (
                    <span className="dash-loading__spinner" />
                  ) : (
                    <Icon name="trash" size={17} />
                  )}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editor && (
        <div
          className="dash-drawer"
          onKeyDown={(keyEvent) => {
            if (keyEvent.key === "Escape" && busy === "") setEditor(null);
          }}
        >
          <button
            className="dash-drawer__backdrop"
            type="button"
            aria-label="Fermer le formulaire"
            tabIndex={-1}
            onClick={() => busy === "" && setEditor(null)}
          />
          <section
            className="dash-drawer__panel event-editor"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quiz-editor-heading"
          >
            <header className="dash-drawer__head">
              <div>
                <span className="dash-head__eyebrow">{editor.question ? "Modifier" : "Nouvelle"}</span>
                <h3 id="quiz-editor-heading">{editor.question ? "Modifier la question" : "Nouvelle question"}</h3>
                {editor.question && <p>Identifiant des statistiques : {editor.question.code}</p>}
              </div>
              <button
                className="dash-icon-button"
                type="button"
                aria-label="Fermer"
                disabled={busy !== ""}
                onClick={() => setEditor(null)}
              >
                <Icon name="close" size={18} />
              </button>
            </header>
            <QuestionForm key={editor.key} editor={editor} busy={busy} errorMessage={errorMessage} onCancel={() => setEditor(null)} onSubmit={save} />
          </section>
        </div>
      )}
    </section>
  );
}

type FormProps = {
  editor: Editor;
  busy: string;
  errorMessage: string;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

/** Formulaire du tiroir, avec un aperçu de la carte telle que la verront les visiteurs */
function QuestionForm({ editor, busy, errorMessage, onCancel, onSubmit }: FormProps) {
  const question = editor.question;
  const [statement, setStatement] = useState(question?.affirmation ?? "");
  const [answer, setAnswer] = useState(question?.reponse ?? true);
  const [explanation, setExplanation] = useState(question?.explication ?? "");

  return (
    <form className="event-editor__form" onSubmit={onSubmit}>
      <div className="event-editor__grid">
        <label className="form-field event-editor__full">
          <span>Affirmation</span>
          <textarea
            name="affirmation"
            value={statement}
            onChange={(event) => setStatement(event.target.value)}
            maxLength={STATEMENT_MAX}
            rows={3}
            required
            autoFocus
            placeholder="Ex. : On peut partir étudier un semestre au Québec."
          />
          <small className="quiz-editor__count">
            {statement.length}/{STATEMENT_MAX}
          </small>
        </label>

        <fieldset className="quiz-editor__answer event-editor__full">
          <legend>Bonne réponse</legend>
          <label className={answer ? "is-checked is-true" : ""}>
            <input type="radio" name="reponse" value="true" checked={answer} onChange={() => setAnswer(true)} />
            Vrai
          </label>
          <label className={!answer ? "is-checked is-false" : ""}>
            <input type="radio" name="reponse" value="false" checked={!answer} onChange={() => setAnswer(false)} />
            Faux
          </label>
        </fieldset>

        <label className="form-field event-editor__full">
          <span>Explication affichée après la réponse</span>
          <textarea
            name="explication"
            value={explanation}
            onChange={(event) => setExplanation(event.target.value)}
            maxLength={EXPLANATION_MAX}
            rows={5}
            required
            placeholder="Une ou deux phrases pour expliquer la bonne réponse."
          />
          <small className="quiz-editor__count">
            {explanation.length}/{EXPLANATION_MAX}
          </small>
        </label>

        <label className="quiz-editor__toggle event-editor__full">
          <input type="checkbox" name="active" defaultChecked={question?.active ?? true} />
          Proposer cette question aux visiteurs
        </label>

        <div className="quiz-editor__preview event-editor__full" aria-hidden="true">
          <span className="quiz-editor__preview-label">Aperçu</span>
          <p className="quiz-editor__preview-statement">«\u00a0{statement.trim() || "Votre affirmation"}\u00a0»</p>
          <p className="quiz-editor__preview-answer">
            C’est <strong>{answer ? "vrai" : "faux"}</strong>. {explanation.trim() || "Votre explication."}
          </p>
        </div>
      </div>
      {errorMessage && (
        <p className="form-message form-message--error" role="alert">
          {errorMessage}
        </p>
      )}
      <div className="event-editor__actions">
        <button className="button button--outline" type="button" disabled={busy !== ""} onClick={onCancel}>
          Annuler
        </button>
        <button className="button button--primary" type="submit" disabled={busy !== ""}>
          {busy === "save" ? "Enregistrement…" : question ? "Enregistrer" : "Ajouter la question"}
        </button>
      </div>
    </form>
  );
}

/** Message d'erreur du back (format ErreurResponse), avec le détail des champs invalides */
async function readError(response: Response) {
  try {
    const payload: unknown = await response.json();
    if (typeof payload === "object" && payload !== null && "message" in payload && typeof payload.message === "string") {
      const details =
        "erreurs" in payload && typeof payload.erreurs === "object" && payload.erreurs !== null
          ? Object.values(payload.erreurs).filter((v): v is string => typeof v === "string")
          : [];
      return details.length > 0 ? `${payload.message} : ${details.join(" ; ")}` : payload.message;
    }
  } catch {
    // corps vide ou illisible
  }
  return `Le serveur a répondu une erreur (${response.status}).`;
}
