import { Icon } from "@/components/ui/icon";

/*
 * L'essentiel de la formation : deux graphiques simples (données de la brochure BUT MMI de l'IUT).
 * Une seule idée par graphique, écrite en titre ; les valeurs sont affichées directement, sans survol.
 */
const HOURS = { courses: 2000, projects: 600 };
const projectShare = HOURS.projects / (HOURS.courses + HOURS.projects);

const internships = [
  { label: "1re année", min: 4, max: 4 },
  { label: "2e année", min: 8, max: 12 },
  { label: "3e année", min: 12, max: 16 },
];
const longestInternship = 16;

// Salaire minimum d'un apprenti, en % du SMIC, selon l'âge et l'année du contrat
// (Code du travail, art. D6222-26 ; à partir de 21 ans : ou le minimum de la convention collective s'il est plus élevé)
const apprenticePay = [
  { age: "Moins de 18 ans", percents: [27, 39, 55] },
  { age: "18 à 20 ans", percents: [43, 51, 67] },
  { age: "21 à 25 ans", percents: [53, 61, 78] },
  { age: "26 ans et +", percents: [100, 100, 100] },
];

export function FormationSummary() {
  return (
    <>
      <div className="summary-grid">
        <figure className="summary-card">
          <figcaption>
            <h3>Beaucoup de projets en équipe</h3>
            <p>Ils occupent presque un quart du temps. Le reste, ce sont des cours, surtout pratiques.</p>
          </figcaption>
          <div className="donut">
            <svg viewBox="0 0 180 180" aria-hidden="true">
              <circle className="donut__courses" cx="90" cy="90" r="70" pathLength="100" />
              <circle
                className="donut__projects"
                cx="90"
                cy="90"
                r="70"
                pathLength="100"
                strokeDasharray={`${projectShare * 100} 100`}
                transform="rotate(-90 90 90)"
              />
            </svg>
            <ul className="donut__legend">
              <li className="donut__legend-projects">
                <strong>600 h</strong> de projets
              </li>
              <li>
                <strong>2 000 h</strong> de cours
              </li>
            </ul>
          </div>
        </figure>

        <figure className="summary-card">
          <figcaption>
            <h3>Un stage chaque année</h3>
            <p>Il est de plus en plus long. En 3e année, l’alternance peut le remplacer.</p>
          </figcaption>
          <ul className="stage-bars">
            {internships.map((row) => (
              <li key={row.label}>
                <span>{row.label}</span>
                <strong>{row.min === row.max ? row.min : `${row.min} à ${row.max}`} semaines</strong>
                <span className="stage-bars__track" aria-hidden="true">
                  <span style={{ width: `${(row.max / longestInternship) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </figure>
      </div>

      <aside className="chart-callout alternance" id="alternance">
        <div className="alternance__intro">
          <strong>La 3e année en alternance</strong>
          <p>
            C’est l’option recommandée : une semaine à l’IUT, une semaine en entreprise. Vous êtes étudiant et salarié à
            la fois.
          </p>
        </div>
        <ul className="alternance__perks">
          <li>Formation gratuite pour vous</li>
          <li>Un salaire tous les mois</li>
          <li>5 semaines de congés payés</li>
          <li>Une vraie expérience sur le CV</li>
        </ul>
        {/* Le détail des salaires ne s'affiche que si on le demande */}
        <details className="alternance__details">
          <summary>
            Combien est-on payé ?
            <Icon name="plus" size={16} />
          </summary>
          <table className="alternance__pay-table">
            <caption>Salaire minimum, en % du SMIC</caption>
            <thead>
              <tr>
                <th scope="col">Âge</th>
                <th scope="col">1re année</th>
                <th scope="col">2e année</th>
                <th scope="col">3e année</th>
              </tr>
            </thead>
            <tbody>
              {apprenticePay.map((row) => (
                <tr key={row.age}>
                  <th scope="row">{row.age}</th>
                  {row.percents.map((percent, i) => (
                    <td key={i}>{percent} %</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <span className="alternance__note">
            Année = année du contrat d’apprentissage. Minimum légal : l’entreprise peut payer plus.
          </span>
        </details>
      </aside>
    </>
  );
}
