import { Activities } from "@/components/home/activities";
import { FeedbackBanner } from "@/components/home/feedback-banner";
import { FormationFeature } from "@/components/home/formation-feature";
import { HomeGame } from "@/components/home/home-game";
import { HomeHero } from "@/components/home/home-hero";
import { HomeQuiz } from "@/components/home/home-quiz";
import { VisitOptions } from "@/components/home/visit-options";
import { WhyMeaux } from "@/components/home/why-meaux";

export default function Home() {
  return (
    <>
      <HomeHero />
      <VisitOptions />
      <Activities />
      <HomeGame />
      <WhyMeaux />
      <HomeQuiz />
      <FormationFeature />
      <FeedbackBanner />
    </>
  );
}
