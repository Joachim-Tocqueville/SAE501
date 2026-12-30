import { Icon } from "@/components/ui/icon";

/*
 * Ce qui se passe en continu, sans inscription.
 * La visite n'est pas un événement du dashboard : elle dure toute la journée et bloquerait
 * l'inscription aux conférences (le serveur refuse deux créneaux qui se chevauchent).
 * Source : programme de la JPO du 14 février 2026, à confirmer pour 2027.
 */
const allDay = [
  {
    icon: "users",
    title: "Le stand MMI",
    text: "Posez vos questions aux enseignants, aux étudiants et aux anciens diplômés.",
    detail: "De 9h30 à 17h, dans le bâtiment (à confirmer)",
  },
  {
    icon: "map",
    title: "La visite des locaux",
    text: "Salles de cours, amphis, salles informatiques et réalité virtuelle, par groupes de 10 maximum.",
    detail: "Toute la journée, à la demande (à confirmer)",
  },
] as const;

export function AllDay() {
  return (
    <div className="all-day">
      <h3 className="all-day__title">Toute la journée</h3>
      <ul>
        {allDay.map((item) => (
          <li className="card all-day__item" key={item.title}>
            <span className="icon-badge icon-badge--mint">
              <Icon name={item.icon} size={17} />
            </span>
            <div>
              <h4>{item.title}</h4>
              <p>{item.text}</p>
              <p className="all-day__detail">{item.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
