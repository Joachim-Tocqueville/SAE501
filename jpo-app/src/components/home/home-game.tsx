import { Arcade317Game } from "@/components/games/arcade-317";

/* Mini-jeu « La chasse aux bugs » dans la salle 317 (maquette 3D), sur la page d'accueil */
export function HomeGame() {
  return (
    <section className="container section" id="jeu-salle-317">
      <header className="section-heading">
        <div>
          <span className="eyebrow">Mini-jeu</span>
          <h2>La chasse aux bugs</h2>
          <p className="section-heading__lead">
            Des bugs se promènent dans notre salle 317, modélisée en 3D par les étudiants : courez partout, grimpez sur les
            tables et attrapez-en un maximum en 60 secondes. Votre score entre au classement.
          </p>
        </div>
      </header>
      <Arcade317Game />
    </section>
  );
}
