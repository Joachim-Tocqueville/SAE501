import { TrueFalseQuiz } from "@/components/games/true-false-quiz";

/* « Vrai ou faux » sur la page d'accueil, dans un bandeau coloré */
export function HomeQuiz() {
  return (
    <section className="quiz-band" id="vrai-ou-faux" aria-label="Mini-jeu : vrai ou faux sur le BUT MMI">
      <span className="quiz-band__blob quiz-band__blob--a" aria-hidden="true" />
      <span className="quiz-band__blob quiz-band__blob--b" aria-hidden="true" />
      <div className="container quiz-band__inner">
        <TrueFalseQuiz />
      </div>
    </section>
  );
}
