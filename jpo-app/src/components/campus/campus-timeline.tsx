/*
 * Frise « De 1992 à aujourd'hui » (page Le campus).
 * Sources : ouverture du site en septembre 1992 (fiche Wikipédia de l'IUT de Meaux),
 * réformes nationales (DUT SRC renommé MMI en 2013, BUT en 3 ans à la rentrée 2021),
 * création de l'Université Gustave Eiffel au 1er janvier 2020, affiche de la JPO 2027.
 */
const events = [
  {
    year: "1992",
    title: "Ouverture du site de Meaux",
    text: "L’IUT accueille ses premiers étudiants dans un bâtiment tout neuf, à côté de la médiathèque.",
  },
  {
    year: "2013",
    title: "SRC devient MMI",
    text: "La formation « Services et Réseaux de Communication » prend le nom de Métiers du Multimédia et de l’Internet.",
  },
  {
    year: "2020",
    title: "Université Gustave Eiffel",
    text: "L’université de Marne-la-Vallée rejoint la nouvelle Université Gustave Eiffel.",
  },
  {
    year: "2021",
    title: "Le BUT en 3 ans",
    text: "Le DUT en 2 ans laisse la place au BUT, un diplôme bac+3 avec des parcours de spécialité.",
  },
  {
    year: "2027",
    title: "Votre journée portes ouvertes",
    text: "Samedi 30 janvier, de 9 h 30 à 17 h : venez découvrir le département.",
    highlight: true,
  },
];

export function CampusTimeline() {
  return (
    <ol className="timeline">
      {events.map((event) => (
        <li className={`timeline__item${event.highlight ? " timeline__item--highlight" : ""}`} key={event.year}>
          <span className="timeline__year">{event.year}</span>
          <span className="timeline__dot" aria-hidden="true" />
          <strong>{event.title}</strong>
          <p>{event.text}</p>
        </li>
      ))}
    </ol>
  );
}
