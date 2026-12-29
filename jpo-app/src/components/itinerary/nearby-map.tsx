"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";

/*
 * Bonnes adresses autour de l'IUT, affichées sur une carte.
 * Adresses relevées dans des annuaires en ligne (déc. 2026) : seules celles confirmées sont écrites ;
 * pour les autres, la carte cherche le lieu par son nom.
 */
const IUT = "IUT de Meaux, 17 rue Jablinot, 77100 Meaux";

const categories = {
  manger: "Fast Food",
  boulangerie: "Boulangeries",
  courses: "Supermarchés",
  culture: "Culture & sorties",
  balade: "Balades & patrimoine",
  sport: "Sport",
  services: "Services",
  transports: "Transports",
} as const;

type CategoryId = keyof typeof categories;

type Place = {
  id: string;
  category: CategoryId;
  name: string;
  text: string;
  address?: string;
  query: string;
};

const places: Place[] = [
  // Manger
  {
    id: "g-la-dalle",
    category: "manger",
    name: "G La Dalle",
    text: "Burgers et snacks, parfait pour la pause du midi.",
    query: "G La Dalle Meaux",
  },
  {
    id: "tasty-crousty",
    category: "manger",
    name: "Tasty Crousty",
    text: "Poulet croustillant, le classique des étudiants.",
    query: "Tasty Crousty Meaux",
  },
  {
    id: "burger-king",
    category: "manger",
    name: "Burger King",
    text: "Fast-food sur l'Avenue de la Haute Borne, 77100 Mareuil-lès-Meaux.",
    query: "ZAC de la Haute Borne, Avenue de la Haute Borne, 77100 Mareuil-lès-Meaux",
  },
  {
    id: "mcdonalds",
    category: "manger",
    name: "McDonald’s",
    text: "Avec drive, un peu plus loin du centre.",
    address: "Avenue du Président Salvador Allende",
    query: "McDonald's avenue du Président Salvador Allende, 77100 Meaux",
  },
  {
    id: "C'est bon",
    category: "manger",
    name: "C'est bon",
    text: "Traiteur asiatique à 2 pas de l'IUT.",
    address: "Rue du Commandant Berge",
    query: "C'est bon rue du Commandant Berge, 77100 Meaux",
  },

  // Boulangeries
  {
    id: "monchausse",
    category: "boulangerie",
    name: "Maison Monchaussé",
    text: "Pains et pâtisseries pour le petit-déj ou le goûter.",
    address: "43 rue du Commandant Berge",
    query: "Maison Monchaussé, 43 rue du Commandant Berge, 77100 Meaux",
  },
  {
    id: "plaisir-du-pain",
    category: "boulangerie",
    name: "Au Plaisir du Pain",
    text: "Boulangerie-pâtisserie près de la cathédrale.",
    address: "4 rue Saint-Rémy",
    query: "Au Plaisir du Pain, 4 rue Saint-Rémy, 77100 Meaux",
  },
  {
    id: "marie-blachere",
    category: "boulangerie",
    name: "Marie Blachère",
    text: "Sandwichs et viennoiseries à petits prix.",
    query: "Marie Blachère Meaux",
  },

  // Courses
  {
    id: "franprix",
    category: "courses",
    name: "Franprix",
    text: "Supérette du centre-ville, ouverte tous les jours.",
    address: "73 rue du Commandant Berge",
    query: "Franprix, 73 rue du Commandant Berge, 77100 Meaux",
  },
  {
    id: "leclerc-express",
    category: "courses",
    name: "E.Leclerc Express",
    text: "Pour les courses rapides en centre-ville.",
    address: "Cours Raoult",
    query: "E.Leclerc Express cours Raoult, 77100 Meaux",
  },
  {
    id: "match",
    category: "courses",
    name: "Supermarché Match",
    text: "Supermarché en plein centre.",
    address: "Rue du Grand Cerf",
    query: "Supermarché Match rue du Grand Cerf, 77100 Meaux",
  },
  {
    id: "lidl",
    category: "courses",
    name: "Lidl",
    text: "Supermarché sur l’avenue de la Victoire.",
    address: "69 avenue de la Victoire",
    query: "Lidl, 69 avenue de la Victoire, 77100 Meaux",
  },
  {
    id: "leclerc",
    category: "courses",
    name: "E.Leclerc",
    text: "Le grand hypermarché, avec galerie marchande.",
    address: "3 rue Georges Claude",
    query: "E.Leclerc, 3 rue Georges Claude, 77100 Meaux",
  },

  // Culture & sorties
  {
    id: "mediatheque",
    category: "culture",
    name: "Médiathèque Luxembourg",
    text: "Juste à côté de l’IUT : idéale pour travailler au calme.",
    address: "2 rue Cornillon",
    query: "Médiathèque Luxembourg, 2 rue Cornillon, 77100 Meaux",
  },
  {
    id: "theatre",
    category: "culture",
    name: "Théâtre Luxembourg",
    text: "La salle de spectacle de Meaux, dans le même espace culturel.",
    address: "4 rue Cornillon",
    query: "Théâtre Luxembourg, 4 rue Cornillon, 77100 Meaux",
  },
  {
    id: "majestic",
    category: "culture",
    name: "UGC Le Majestic",
    text: "Le cinéma du centre-ville.",
    address: "11 place Henri IV",
    query: "UGC Le Majestic, 11 place Henri IV, 77100 Meaux",
  },
  {
    id: "musee",
    category: "culture",
    name: "Musée de la Grande Guerre",
    text: "L’un des plus grands musées d’Europe sur 14-18. Accessible en bus.",
    address: "Rue Lazare Ponticelli",
    query: "Musée de la Grande Guerre, rue Lazare Ponticelli, 77100 Meaux",
  },

  // Balades & patrimoine
  {
    id: "cathedrale",
    category: "balade",
    name: "Cathédrale Saint-Étienne",
    text: "La cathédrale gothique, au cœur de la cité épiscopale.",
    address: "Rue Saint-Étienne",
    query: "Cathédrale Saint-Étienne, rue Saint-Étienne, 77100 Meaux",
  },
  {
    id: "jardin-bossuet",
    category: "balade",
    name: "Jardin Bossuet",
    text: "Jardin à la française au pied de la cathédrale, avec vue sur les remparts. Gratuit.",
    query: "Jardin Bossuet Meaux",
  },
  {
    id: "office-tourisme",
    category: "balade",
    name: "Office de tourisme",
    text: "Plans, visites et bons plans de la ville.",
    address: "5 place Charles de Gaulle",
    query: "Office de tourisme, 5 place Charles de Gaulle, 77100 Meaux",
  },
  {
    id: "patis",
    category: "balade",
    name: "Parc du Pâtis",
    text: "150 hectares de nature au bord de la Marne, ouvert toute l’année.",
    address: "Avenue de la Marne",
    query: "Parc du Pâtis Meaux",
  },

  // Sport
  {
    id: "piscine-frot",
    category: "sport",
    name: "Espace aquatique Frot",
    text: "Piscine couverte : bassin de 25 m, sauna et hammam.",
    address: "Rue Louis Braille",
    query: "Espace aquatique Frot, rue Louis Braille, 77100 Meaux",
  },
  {
    id: "piscine-tauziet",
    category: "sport",
    name: "Espace aquatique Georges Tauziet",
    text: "Deuxième piscine de la ville, près du stade.",
    address: "Avenue du Président Roosevelt",
    query: "Espace aquatique Georges Tauziet, avenue du Président Roosevelt, 77100 Meaux",
  },

  // Services
  {
    id: "poste",
    category: "services",
    name: "La Poste Meaux Principal",
    text: "Bureau de poste et Banque Postale.",
    address: "5 quai Jacques Prévert",
    query: "La Poste, 5 quai Jacques Prévert, 77100 Meaux",
  },

  // Transports
  {
    id: "gare",
    category: "transports",
    name: "Gare de Meaux",
    text: "Ligne P du Transilien vers Paris Gare de l’Est.",
    address: "Place de la Gare",
    query: "Gare de Meaux, place de la Gare, 77100 Meaux",
  },
];

const filters: Array<"all" | CategoryId> = ["all", ...(Object.keys(categories) as CategoryId[])];

const embedUrl = (query: string) =>
  `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;

const routeFromIut = (query: string) =>
  `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(IUT)}&destination=${encodeURIComponent(query)}&travelmode=walking`;

export function NearbyMap() {
  const [filter, setFilter] = useState<"all" | CategoryId>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  // Sur mobile, la carte est au-dessus de la liste : on remonte pour voir le lieu choisi
  const select = (id: string | null) => {
    setSelectedId(id);
    if (id && window.matchMedia("(max-width: 900px)").matches) {
      mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const visible = filter === "all" ? places : places.filter((place) => place.category === filter);
  const selected = places.find((place) => place.id === selectedId) ?? null;
  const count = (id: "all" | CategoryId) =>
    id === "all" ? places.length : places.filter((place) => place.category === id).length;

  return (
    <div className="nearby">
      <div className="nearby__filters" role="group" aria-label="Filtrer les adresses">
        {filters.map((id) => (
          <button
            key={id}
            type="button"
            className={`nearby__chip${id === "all" ? "" : ` nearby__chip--${id}`}${filter === id ? " is-active" : ""}`}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {id === "all" ? "Tout" : categories[id]}
            <span className="nearby__chip-count">{count(id)}</span>
          </button>
        ))}
      </div>

      <div className="nearby__layout">
        <ul className="nearby__list">
          {visible.map((place) => {
            const active = place.id === selectedId;
            return (
              <li key={place.id}>
                <button
                  type="button"
                  className={`nearby-place nearby-place--${place.category}${active ? " is-active" : ""}`}
                  aria-pressed={active}
                  onClick={() => select(active ? null : place.id)}
                >
                  <span className="nearby-place__pin" aria-hidden="true">
                    <Icon name="pin" size={16} />
                  </span>
                  <span className="nearby-place__body">
                    <span className="nearby-place__tag">{categories[place.category]}</span>
                    <strong>{place.name}</strong>
                    <span className="nearby-place__text">{place.text}</span>
                    {place.address && <span className="nearby-place__address">{place.address}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="nearby__map" ref={mapRef}>
          <iframe
            src={embedUrl(selected ? selected.query : IUT)}
            title={selected ? `Carte : ${selected.name}` : "Carte : IUT de Meaux"}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div className="nearby__map-bar">
            <div>
              <span>{selected ? categories[selected.category] : "Point de départ"}</span>
              <strong>{selected ? selected.name : "IUT de Meaux"}</strong>
            </div>
            {selected ? (
              <a
                className="button button--primary button--small"
                href={routeFromIut(selected.query)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="map" size={14} />
                Itinéraire depuis l’IUT
              </a>
            ) : (
              <small>Choisissez une adresse pour la voir sur la carte</small>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
