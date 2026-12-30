import type { Metadata } from "next";
import { NearbyMap } from "@/components/itinerary/nearby-map";

export const metadata: Metadata = {
  title: "Infos pratiques | JPO BUT MMI",
  description: "Où manger, faire une pause ou se promener près de l’IUT de Meaux : les bonnes adresses du quartier sur une carte.",
};

export default function ItineraryPage() {
  return (
    <section className="container page-section page-section--last">
      <header className="section-heading">
        <div>
          <span className="eyebrow">Infos pratiques</span>
          <h1>Les bonnes adresses autour de l’IUT</h1>
        </div>
      </header>
      <NearbyMap />
    </section>
  );
}
