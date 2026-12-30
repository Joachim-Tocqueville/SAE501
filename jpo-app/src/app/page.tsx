import { Activities } from "@/components/home/activities";
import { FeedbackBanner } from "@/components/home/feedback-banner";
import { FormationFeature } from "@/components/home/formation-feature";
import { HomeGame } from "@/components/home/home-game";
import { HomeHero } from "@/components/home/home-hero";
import { HomeQuiz } from "@/components/home/home-quiz";
import { ParcoursNotice } from "@/components/home/parcours-notice";
import { VisitOptions } from "@/components/home/visit-options";

export default function Home() {
  return (
    <>
      <HomeHero />
      <VisitOptions />
      <ParcoursNotice />
      <Activities />
      <HomeGame />
      <HomeQuiz />
      <FormationFeature />
      <FeedbackBanner />
    </>
  );
}
