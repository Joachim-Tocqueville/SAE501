// Généré par scripts/export-plans3d.py depuis IUT_MEAUX_topologie.blend (étages en GLB dans public/plans3d).
// Coordonnées glTF (Y vers le haut, en mètres), recentrées sur le bâtiment.

export type Plan3DLabel = { floor: number; label: string; cat: string; pos: [number, number, number] };

/** Hauteur du sol de chaque étage, en mètres au-dessus du RDC */
export const PLAN3D_FLOOR_HEIGHTS = [0, 4.16, 7.365, 10.965, 14.565];

/** Hauteur de la coupe au-dessus du sol */
export const PLAN3D_CUT = 1.35;

export const PLAN3D_LABELS: Plan3DLabel[] = [
  { floor: 0, label: "Accueil", cat: "admin", pos: [32.57, 1.55, 15.73] },
  { floor: 0, label: "Amphi Bossuet", cat: "amphi", pos: [27.875, 1.55, -9.218] },
  { floor: 0, label: "Amphi Luxembourg", cat: "amphi", pos: [27.833, 1.55, 31.567] },
  { floor: 0, label: "Atelier", cat: "cours", pos: [28.468, 1.55, -21.267] },
  { floor: 0, label: "BDE", cat: "admin", pos: [32.657, 1.55, 4.021] },
  { floor: 0, label: "Cafétéria", cat: "resto", pos: [0.266, 1.55, 15.242] },
  { floor: 0, label: "Hall", cat: "circ", pos: [26.021, 1.55, 4.547] },
  { floor: 0, label: "Réfectoire", cat: "resto", pos: [-17.845, 1.55, 16.522] },
  { floor: 0, label: "Self", cat: "resto", pos: [-16.392, 1.55, 10.079] },
  { floor: 1, label: "133", cat: "cours", pos: [-15.431, 5.71, 3.99] },
  { floor: 1, label: "139", cat: "cours", pos: [-27.844, 5.71, 17.163] },
  { floor: 1, label: "140 · Langues", cat: "cours", pos: [-17.735, 5.71, 16.447] },
  { floor: 1, label: "141", cat: "cours", pos: [-4.631, 5.71, 15.565] },
  { floor: 1, label: "Infirmerie", cat: "admin", pos: [20.352, 5.71, -35.731] },
  { floor: 1, label: "Réunion", cat: "cours", pos: [29.485, 5.71, -7.721] },
  { floor: 1, label: "Salle des profs", cat: "admin", pos: [26.477, 5.71, 27.193] },
  { floor: 1, label: "Scolarité", cat: "admin", pos: [30.409, 5.71, -14.812] },
  { floor: 1, label: "Secr. MMI", cat: "admin", pos: [31.573, 5.71, 29.646] },
  { floor: 2, label: "204", cat: "cours", pos: [26.98, 8.915, 14.73] },
  { floor: 2, label: "211", cat: "cours", pos: [-8.732, 8.915, 3.513] },
  { floor: 2, label: "212", cat: "cours", pos: [-15.138, 8.915, 3.972] },
  { floor: 2, label: "214", cat: "cours", pos: [-8.758, 8.915, 15.859] },
  { floor: 2, label: "215", cat: "cours", pos: [-0.577, 8.915, 15.274] },
  { floor: 2, label: "B4", cat: "cours", pos: [27.213, 8.915, 0.332] },
  { floor: 2, label: "Bibliothèque", cat: "biblio", pos: [-19.271, 8.915, 16.607] },
  { floor: 2, label: "Info", cat: "cours", pos: [28.297, 8.915, -32.167] },
  { floor: 2, label: "Info", cat: "cours", pos: [28.525, 8.915, -21.429] },
  { floor: 2, label: "TD", cat: "cours", pos: [27.446, 8.915, -14.066] },
  { floor: 2, label: "TD", cat: "cours", pos: [27.329, 8.915, -6.867] },
  { floor: 2, label: "TD", cat: "cours", pos: [26.863, 8.915, 21.929] },
  { floor: 2, label: "TD", cat: "cours", pos: [26.747, 8.915, 29.128] },
  { floor: 2, label: "TD", cat: "cours", pos: [26.631, 8.915, 36.262] },
  { floor: 3, label: "311", cat: "cours", pos: [-8.735, 12.515, 3.488] },
  { floor: 3, label: "312", cat: "cours", pos: [-15.959, 12.515, 4.003] },
  { floor: 3, label: "316", cat: "cours", pos: [-27.838, 12.515, 17.213] },
  { floor: 3, label: "317", cat: "cours", pos: [-17.732, 12.515, 16.497] },
  { floor: 3, label: "318", cat: "cours", pos: [-7.759, 12.515, 15.789] },
  { floor: 3, label: "319", cat: "cours", pos: [0.324, 12.515, 15.214] },
  { floor: 3, label: "Audioscopie", cat: "mmi", pos: [27.224, 12.515, -0.343] },
  { floor: 3, label: "Bureau 315", cat: "admin", pos: [-30.73, 12.515, 11.139] },
  { floor: 3, label: "Régie 313", cat: "mmi", pos: [-23.234, 12.515, -2.573] },
  { floor: 3, label: "Studio 314", cat: "mmi", pos: [-30.501, 12.515, -2.08] },
  { floor: 3, label: "TD", cat: "cours", pos: [26.631, 12.515, 36.262] },
  { floor: 3, label: "TD", cat: "cours", pos: [26.747, 12.515, 29.128] },
  { floor: 3, label: "TD", cat: "cours", pos: [26.863, 12.515, 21.929] },
  { floor: 3, label: "TD", cat: "cours", pos: [26.98, 12.515, 14.73] },
  { floor: 3, label: "TD", cat: "cours", pos: [27.435, 12.515, -13.391] },
  { floor: 3, label: "TD", cat: "cours", pos: [27.59, 12.515, -20.53] },
  { floor: 4, label: "TD", cat: "cours", pos: [27.212, 16.115, 0.397] },
  { floor: 4, label: "TD", cat: "cours", pos: [26.98, 16.115, 14.73] },
  { floor: 4, label: "TD", cat: "cours", pos: [26.863, 16.115, 21.929] },
  { floor: 4, label: "TD", cat: "cours", pos: [26.747, 16.115, 29.128] },
  { floor: 4, label: "TD", cat: "cours", pos: [26.631, 16.115, 36.262] },
];
