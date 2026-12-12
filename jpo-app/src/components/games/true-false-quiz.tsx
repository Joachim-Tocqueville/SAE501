"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import { Mascot } from "@/components/ui/mascot";
import { QUESTIONS_PER_GAME, TRUE_FALSE_QUESTIONS, type TrueFalseQuestion } from "@/content/vrai-faux";
import { launchConfetti } from "@/lib/confetti";
import { QUIZ_API, fetchQuizQuestions } from "@/lib/quiz-api";

type Answer = { question: TrueFalseQuestion; given: boolean };

/**
 * Envoie la réponse au serveur pour les statistiques du dashboard.
 * Anonyme : seulement l'identifiant de la question et juste / faux.
 * Si le serveur ne répond pas (route pas encore créée…), le jeu continue normalement.
 */
function sendAnswer(questionId: string, correcte: boolean) {
  void fetch(`${QUIZ_API}/quiz/reponses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ questionId, correcte }),
    keepalive: true,
  }).catch(() => undefined);
}

function drawQuestions(source: TrueFalseQuestion[]) {
  const pool = [...source];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, QUESTIONS_PER_GAME);
}

function verdict(score: number, total: number) {
  const rate = score / total;
  if (rate === 1) return { emoji: "🏆", title: "Sans faute !", text: "Vous connaissez le BUT MMI sur le bout des doigts. On vous attend à la rentrée ?" };
  if (rate >= 0.75) return { emoji: "🚀", title: "Très bien joué !", text: "Vous avez déjà une bonne idée de la formation. Venez poser vos dernières questions aux étudiants." };
  if (rate >= 0.5) return { emoji: "👌", title: "Pas mal du tout", text: "Quelques idées reçues à corriger : les étudiants et les profs sont là pour ça pendant la JPO." };
  return { emoji: "🧭", title: "Plein de choses à découvrir", text: "C’est justement le but de la journée portes ouvertes : venez rencontrer l’équipe !" };
}

const RIGHT_REACTIONS = ["Bien vu !", "Exactement !", "Bravo !", "Dans le mille !", "Vous assurez !"];
const WRONG_REACTIONS = ["Raté !", "Presque…", "Eh non !", "Piège !"];

/** Série de bonnes réponses en cours (depuis la dernière erreur) */
function currentStreak(answers: Answer[]) {
  let streak = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i].given === answers[i].question.answer; i -= 1) streak += 1;
  return streak;
}

export function TrueFalseQuiz() {
  // Questions du serveur (modifiables dans le dashboard), ou la liste locale en attendant / en secours
  const [bank, setBank] = useState<TrueFalseQuestion[]>(TRUE_FALSE_QUESTIONS);
  const [questions, setQuestions] = useState<TrueFalseQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [revealed, setRevealed] = useState(false);

  const perGame = Math.min(QUESTIONS_PER_GAME, bank.length);
  const total = questions?.length ?? perGame;
  const index = answers.length - (revealed ? 1 : 0);
  const finished = !!questions && answers.length === questions.length && !revealed;
  const score = answers.filter((item) => item.given === item.question.answer).length;
  const playing = !!questions && !finished;
  const question = playing ? questions[index] : null;

  function start() {
    setQuestions(drawQuestions(bank));
    setAnswers([]);
    setRevealed(false);
  }

  function answer(value: boolean) {
    if (!question || revealed) return;
    setAnswers((current) => [...current, { question, given: value }]);
    setRevealed(true);
    sendAnswer(question.id, value === question.answer);
  }

  useEffect(() => {
    const controller = new AbortController();
    void fetchQuizQuestions(controller.signal).then((list) => {
      if (!controller.signal.aborted) setBank(list);
    });
    return () => controller.abort();
  }, []);

  // Raccourcis clavier pendant la partie : V = vrai, F = faux
  useEffect(() => {
    if (!playing || revealed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest("input, textarea, select")) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "v" || key === "f") answer(key === "v");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Confettis pour les bons scores
  useEffect(() => {
    if (finished && score / total >= 0.75) launchConfetti();
  }, [finished, score, total]);

  /* ----- Écran d'accueil ----- */
  if (!questions) {
    return (
      <div className="tf tf--intro">
        <div className="tf-intro__text">
          <span className="tf-eyebrow">Testez-vous</span>
          <h2>
            Vrai <span>ou</span> faux ?
          </h2>
          <p>
            Maths, stages, alternance, 3D… Saurez-vous démêler le vrai du faux sur le BUT MMI ? Une explication
            après chaque réponse : vous en saurez plus en 2 minutes qu’avec une brochure.
          </p>
          <ul className="tf-chips" aria-label="Le défi en bref">
            <li>{perGame} questions</li>
            <li>2 minutes</li>
            <li>Touches V et F</li>
          </ul>
          <button className="tf-start" type="button" onClick={start}>
            Relever le défi
            <Icon name="arrow" size={18} />
          </button>
          <p className="tf-privacy">Réponses comptées de façon anonyme, pour savoir quelles idées reçues expliquer le jour J.</p>
        </div>

        <div className="tf-intro__visual" aria-hidden="true">
          <div className="tf-deck">
            <div className="tf-deck__card tf-deck__card--back2" />
            <div className="tf-deck__card tf-deck__card--back1" />
            <div className="tf-deck__card tf-deck__card--front">
              <span className="tf-deck__number">#1</span>
              <p>« Il faut être fort en maths pour faire MMI. »</p>
              <span className="tf-deck__hint">Alors, vrai ou faux ?</span>
            </div>
            <span className="tf-stamp tf-stamp--true">Vrai</span>
            <span className="tf-stamp tf-stamp--false">Faux</span>
          </div>
          <Mascot variant="graduate" className="tf-mascot" />
        </div>
      </div>
    );
  }

  /* ----- Résultat ----- */
  if (finished) {
    const result = verdict(score, total);
    const percent = Math.round((score / total) * 100);
    return (
      <div className="tf tf--result">
        <div
          className="tf-ring"
          style={{ "--tf-score": `${percent * 3.6}deg` } as CSSProperties}
          role="img"
          aria-label={`Score : ${score} sur ${total}`}
        >
          <span>{result.emoji}</span>
          <strong>
            {score}
            <small>/{total}</small>
          </strong>
        </div>
        <h2>{result.title}</h2>
        <p className="tf-result__text">{result.text}</p>
        <ol className="tf-recap">
          {answers.map(({ question: item, given }) => {
            const ok = given === item.answer;
            return (
              <li key={item.id} className={ok ? "is-right" : "is-wrong"}>
                <span className="tf-recap__icon" aria-label={ok ? "Bonne réponse" : "Mauvaise réponse"}>
                  <Icon name={ok ? "check" : "close"} size={14} />
                </span>
                <span>{item.statement}</span>
                <strong>{item.answer ? "Vrai" : "Faux"}</strong>
              </li>
            );
          })}
        </ol>
        <div className="tf-actions">
          <button className="tf-start" type="button" onClick={start}>
            Rejouer
            <Icon name="arrow" size={18} />
          </button>
          <Link className="button button--outline" href="/programme">
            Voir le programme de la JPO
          </Link>
        </div>
      </div>
    );
  }

  /* ----- Question en cours ----- */
  if (!question) return null;
  const given = revealed ? answers[answers.length - 1].given : null;
  const correct = given !== null && given === question.answer;
  const streak = currentStreak(answers);
  const reactions = correct ? RIGHT_REACTIONS : WRONG_REACTIONS;
  const reaction = reactions[index % reactions.length];

  return (
    <div className="tf tf--game">
      <div className="tf-top">
        <ol className="tf-dots" aria-label={`Question ${index + 1} sur ${total}`}>
          {questions.map((item, i) => {
            const done = answers[i];
            const state = done ? (done.given === item.answer ? "is-right" : "is-wrong") : i === index ? "is-current" : "";
            return <li key={item.id} className={state} />;
          })}
        </ol>
        <div className="tf-meta">
          {streak >= 2 && <span className="tf-streak">🔥 {streak} d’affilée</span>}
          <span className="tf-score">
            Score <strong>{score}</strong>
          </span>
        </div>
      </div>

      <div className={`tf-card${revealed ? (correct ? " is-right" : " is-wrong") : ""}`} key={question.id}>
        <span className="tf-card__number">
          Question {index + 1}/{total}
        </span>
        <p className="tf-card__statement" aria-live="polite">
          « {question.statement} »
        </p>
        {revealed && (
          <span className={`tf-card__stamp tf-card__stamp--${question.answer ? "true" : "false"}`} aria-hidden="true">
            {question.answer ? "Vrai" : "Faux"}
          </span>
        )}
      </div>

      {!revealed ? (
        <div className="tf-choices">
          <button className="tf-choice tf-choice--true" type="button" onClick={() => answer(true)}>
            <Icon name="check" size={28} />
            Vrai
            <kbd>V</kbd>
          </button>
          <button className="tf-choice tf-choice--false" type="button" onClick={() => answer(false)}>
            <Icon name="close" size={28} />
            Faux
            <kbd>F</kbd>
          </button>
        </div>
      ) : (
        <div className={correct ? "tf-feedback is-right" : "tf-feedback is-wrong"} role="status">
          <span className="tf-feedback__emoji" aria-hidden="true">
            {correct ? "🎉" : "🤔"}
          </span>
          <div>
            <strong>
              {reaction} C’est {question.answer ? "vrai" : "faux"}.
            </strong>
            <p>{question.explanation}</p>
          </div>
          <button className="tf-start tf-start--small" type="button" autoFocus onClick={() => setRevealed(false)}>
            {answers.length === total ? "Voir mon score" : "Suivante"}
            <Icon name="arrow" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
