/*
 * Plan du bâtiment de l'IUT de Meaux (17 rue Jablinot), relevé sur les plans d'évacuation et
 * d'intervention CLIMEX (février 2023) affichés à chaque étage.
 *
 * Méthode : chaque forme est notée dans les coordonnées de la photo de son plan, puis ramenée par
 * une conversion (échelle, rotation, décalage) dans un repère commun : celui du plan du 3e étage.
 * Repères de calage : la rotonde (toilettes) et les escaliers, qui se superposent d'un étage à l'autre.
 *  - 3e étage : photo prise de face, sert de référence ;
 *  - 2e étage : même aile courbe que le 3e, aile nord relevée sur sa photo ;
 *  - 1er étage : photo à l'envers (rotation de 180°) ;
 *  - 4e étage : photo plus rapprochée ;
 *  - rez-de-chaussée : plan d'ensemble, tourné d'un quart de tour.
 *
 * Orientation : l'aile courbe en bas, l'aile nord (salles 3xx…) en haut.
 * Bâtiments : l'aile courbe est le bâtiment A (entrée, amphis, administration), l'aile nord le bâtiment B
 * (salles MMI, réfectoire au rez-de-chaussée). On ne passe de A à B qu'au 2e étage : pour aller dans B,
 * on entre par A, on monte au 2e, on traverse, puis on monte ou descend par les escaliers de B.
 * Pour ajouter une salle : une entrée dans ROOMS ; sa porte se place seule sur le couloir le plus proche.
 */

export type Floor = 0 | 1 | 2 | 3 | 4;
export type Point = { x: number; y: number };
export type Box = { x: number; y: number; width: number; height: number };
type P = [number, number];

export const FLOORS: Array<{ id: Floor; label: string; short: string }> = [
  { id: 0, label: "Rez-de-chaussée", short: "RDC" },
  { id: 1, label: "1er étage", short: "1er" },
  { id: 2, label: "2e étage", short: "2e" },
  { id: 3, label: "3e étage", short: "3e" },
  { id: 4, label: "4e étage", short: "4e" },
];

export const floorLabel = (floor: Floor) => FLOORS[floor].label;

/* ---------- Conversions photo → repère commun (calées sur la rotonde) ---------- */

type Transform = (p: P) => Point;
const T3: Transform = ([x, y]) => ({ x, y });
const T2_WING: Transform = ([x, y]) => ({ x: 1100 + (x - 1030) * 1.12, y: 1013 + (y - 995) * 1.12 });
const T1: Transform = ([x, y]) => ({ x: 1085 - (x - 965) * 0.92, y: 1165 - (y - 470) * 0.92 });
const T4: Transform = ([x, y]) => ({ x: 1085 + (x - 1215) * 0.662, y: 1165 + (y - 940) * 0.662 });
const T0: Transform = ([x, y]) => ({ x: 1085 + (y - 1540) * 1.85, y: 1165 - (x - 300) * 1.85 });

/* ---------- Escaliers ---------- */

export type StairId = "ouest" | "principal" | "est" | "sudest" | "aile" | "fond";

export const STAIR_NAMES: Record<StairId, string> = {
  ouest: "l’escalier ouest (à côté de l’ascenseur)",
  principal: "l’escalier principal",
  est: "l’escalier est",
  sudest: "l’escalier du bout de l’aile",
  aile: "l’escalier du bâtiment B",
  fond: "l’escalier du fond du bâtiment B",
};

/* ---------- Salles ---------- */

export type Room = {
  id: string;
  /** Nom affiché */
  name: string;
  /** La salle dans une phrase (« Depuis l’amphithéâtre… ») */
  phrase: string;
  /** Texte court écrit sur le plan */
  short: string;
  floor: Floor;
  box: Box;
  /** Contour exact quand la salle n'est pas un rectangle (bibliothèque en L) */
  path?: string;
  /** Mots qui permettent de reconnaître la salle dans le champ « lieu » d'un événement */
  aliases: string[];
};

type RoomDef = Omit<Room, "box" | "floor" | "path"> & { a: P; b: P; outline?: P[] };

const room = (
  id: string,
  a: P,
  b: P,
  name: string,
  phrase: string,
  aliases: string[],
  short = name,
  outline?: P[],
): RoomDef => ({
  id,
  a,
  b,
  outline,
  name,
  phrase,
  aliases,
  short,
});

/* ---------- Relevés, étage par étage ---------- */

type Part = {
  t: Transform;
  /** Murs extérieurs (polygones fermés, traits épais) */
  walls?: P[][];
  /** Contours fins (brise-soleil, auvent) */
  outlines?: P[][];
  /** Cloisons */
  partitions?: Array<[number, number, number, number]>;
  /** Zones hachurées (vide du hall, terrasse) */
  voids?: Array<{ pts: P[]; label?: string }>;
  /** Couloirs : lignes sur lesquelles on marche */
  corridors?: P[][];
  stairs?: Array<{ id: StairId; a: P; b: P }>;
  lifts?: P[];
  /** La rotonde des toilettes */
  wc?: { c: P; r: number };
  /** Autres blocs sanitaires (petites pièces le long des couloirs) */
  toilets?: Array<[P, P]>;
  /** Rotonde sans fonction particulière (simple cercle) */
  rounds?: Array<{ c: P; r: number }>;
  rooms?: RoomDef[];
};

// Aile courbe des 2e et 3e étages (relevée sur le plan du 3e)
const LENS_23: Part = {
  t: T3,
  walls: [
    [
      [390, 1043], [700, 1025], [1062, 1015], [1137, 1013], [1300, 1010], [1450, 1025], [1660, 1062],
      [1650, 1100], [1525, 1105], [1525, 1248], [570, 1232], [570, 1112], [390, 1112],
    ],
  ],
  outlines: [
    [
      [395, 1225], [700, 1262], [1000, 1280], [1440, 1275], [1730, 1250], [1730, 1150], [1665, 1145],
      [1665, 1115], [1860, 1105], [1660, 1062],
    ],
  ],
  partitions: [
    [548, 1043, 548, 1112], [548, 1085, 1062, 1082], [700, 1025, 700, 1082], [860, 1020, 860, 1081],
    [1137, 1052, 1490, 1060], [1290, 1010, 1290, 1052], [1450, 1025, 1450, 1058],
    [570, 1127, 1040, 1127], [1130, 1127, 1525, 1130],
    [690, 1127, 690, 1234], [808, 1127, 808, 1236], [920, 1127, 920, 1238], [1040, 1127, 1040, 1240],
    [1130, 1127, 1130, 1242], [1258, 1129, 1258, 1244], [1325, 1129, 1325, 1200], [1258, 1200, 1325, 1200],
    [1445, 1130, 1445, 1247],
  ],
  corridors: [[[448, 1107], [1490, 1107]]],
  stairs: [
    { id: "ouest", a: [392, 1045], b: [445, 1110] },
    { id: "principal", a: [1175, 1015], b: [1230, 1050] },
    { id: "est", a: [1550, 1040], b: [1610, 1095] },
  ],
  lifts: [[528, 1062]],
  wc: { c: [1085, 1170], r: 45 },
};

const PLAN: Record<Floor, Part[]> = {
  /* Rez-de-chaussée (plan d'ensemble, partie « REZ-DE-CHAUSSÉE ») */
  0: [
    {
      t: T0,
      walls: [
        [
          [250, 1255], [265, 1172], [370, 1165], [386, 1185], [388, 1600], [382, 2100], [352, 2240],
          [300, 2050], [252, 1900], [228, 1750], [218, 1600], [225, 1450], [240, 1330],
        ],
        // Annexe (base de l'aile nord), de l'autre côté du passage d'entrée
        [
          [461.5, 1524.7], [502.7, 1524.7], [502.7, 1458.8], [824, 1438.5], [827, 1673], [708.7, 1680], [706, 1622],
          [574, 1629], [571, 1571.5], [461.5, 1574],
        ],
      ],
      partitions: [
        [345, 1180, 345, 1445], [250, 1268, 345, 1268], [245, 1425, 345, 1425], [240, 1610, 350, 1610],
        [240, 1725, 345, 1725], [235, 1770, 335, 1770], [245, 1870, 335, 1870], [255, 1960, 335, 1960],
        [335, 1740, 335, 2100],
        // Annexe : réfectoire le long de la façade, puis petites pièces et toilettes
        [560.4, 1450.6, 560.4, 1522], [598.8, 1516.5, 719.7, 1516.5], [741.7, 1504.4, 821, 1501],
        [574, 1561.6, 620.8, 1561.6], [651, 1580, 651, 1621],
        [675.8, 1577, 675.8, 1610], [675.8, 1610, 719.7, 1610], [697.7, 1574, 733.5, 1574],
        [783, 1582.5, 783, 1676], [774.6, 1560.5, 826.8, 1557.7], [785.6, 1610, 818.6, 1610],
        [780, 1637.4, 818.6, 1637.4],
      ],
      corridors: [
        [[365, 1190], [365, 1440], [330, 1500], [320, 1600], [330, 1800], [340, 2000], [345, 2180]],
        // Passage de l'entrée (côté bâtiment A)
        [[330, 1500], [395, 1500]],
        // Annexe : base du bâtiment B, desservie seulement par son escalier (pas de passage avec A au RDC)
        [[461.5, 1546.7], [752.7, 1546.7], [752.7, 1676]],
      ],
      stairs: [
        { id: "ouest", a: [345, 1180], b: [385, 1260] },
        { id: "principal", a: [350, 1452], b: [386, 1492] },
        { id: "sudest", a: [340, 2120], b: [375, 2200] },
        { id: "aile", a: [492, 1523], b: [512, 1542] },
      ],
      lifts: [[557.6, 1533]],
      wc: { c: [300, 1540], r: 24 },
      // Toilettes de l'annexe (rangée de cabines)
      toilets: [[[576, 1563], [622, 1627]]],
      rooms: [
        room("amphi-luxembourg", [248, 1275], [335, 1420], "Amphithéâtre Luxembourg", "l’amphithéâtre Luxembourg", ["luxembourg"], "Amphi Luxembourg"),
        room("amphi-bossuet", [242, 1620], [338, 1720], "Amphithéâtre Bossuet", "l’amphithéâtre Bossuet", ["bossuet"], "Amphi Bossuet"),
        room("salle-manger", [562, 1450], [823, 1514], "Réfectoire", "le réfectoire", ["refectoire", "manger", "repas", "restauration", "cafeteria", "cafet", "dejeuner"], "Réfectoire"),
      ],
    },
  ],

  /* 1er étage (photo à l'envers) */
  1: [
    {
      t: T1,
      walls: [
        [
          [265, 442], [720, 376], [1120, 346], [1700, 355], [1520, 365], [1520, 465], [1700, 465], [1700, 530],
          [1525, 530], [1300, 590], [800, 640], [400, 655], [115, 600], [265, 545],
        ],
        // Bloc des salles 133 et 141 (non relié à l'aile courbe à cet étage)
        [
          [915, 760], [1000, 760], [1000, 830], [1130, 825], [1130, 1110], [1160, 1110], [1160, 1525],
          [680, 1525], [680, 1240], [800, 1240], [800, 975], [915, 975],
        ],
      ],
      partitions: [
        // Salles le long de la façade courbe (haut de la photo)
        [330, 430, 330, 545], [415, 418, 415, 470], [470, 410, 470, 470], [570, 395, 570, 470], [665, 385, 665, 470],
        [785, 375, 785, 500], [870, 368, 870, 400], [980, 358, 980, 400], [1040, 352, 1040, 400], [1100, 350, 1100, 400],
        [1180, 348, 1180, 400], [1240, 348, 1240, 400], [1300, 348, 1300, 400], [1360, 348, 1360, 400], [1420, 350, 1420, 400],
        [790, 400, 1500, 400], [1060, 440, 1230, 440], [1060, 440, 1060, 490], [1230, 440, 1230, 490],
        // Salles côté nord (bas de la photo)
        [340, 590, 760, 590], [380, 590, 380, 650], [440, 590, 440, 650], [530, 585, 530, 645], [615, 580, 615, 642],
        [680, 578, 680, 640], [740, 575, 740, 638], [1030, 565, 1500, 530], 
        // Bureaux côté façade, relevés cloison par cloison (le 4e est celui de Mme Pois)
        [1084, 552, 1084, 615], [1144, 547, 1144, 608], [1206, 541, 1206, 602], [1328, 531, 1328, 589],
        [1391, 525, 1391, 582], [1456, 520, 1456, 575],
        // Bloc nord
        [920, 975, 920, 1240], [1010, 830, 1010, 1300], [800, 1090, 920, 1090], [1010, 1110, 1160, 1110],
        [760, 1360, 760, 1525], [830, 1370, 830, 1525], [830, 1370, 920, 1370], [920, 1370, 920, 1525],
        [1020, 1300, 1160, 1300], [680, 1300, 760, 1300],
      ],
      voids: [{ pts: [[810, 460], [1060, 455], [1060, 490], [1250, 490], [1250, 525], [1040, 560], [810, 560]], label: "Vide sur hall" }],
      corridors: [
        [[1620, 505], [1500, 515], [1250, 545], [790, 562], [340, 555]],
        [[1500, 515], [1500, 418], [790, 418], [790, 562]],
        [[958, 800], [958, 1310], [795, 1310], [795, 1500]],
      ],
      stairs: [
        { id: "ouest", a: [1630, 470], b: [1690, 530] },
        { id: "principal", a: [900, 565], b: [1020, 600] },
        { id: "est", a: [430, 605], b: [500, 640] },
        { id: "sudest", a: [320, 440], b: [365, 480] },
        { id: "aile", a: [915, 762], b: [1000, 830] },
        { id: "fond", a: [690, 1240], b: [900, 1280] },
      ],
      lifts: [[1575, 537], [980, 935]],
      // Blocs sanitaires du bloc nord, le long du couloir
      toilets: [
        [[970, 1005], [1015, 1078]],
        [[975, 1145], [1015, 1235]],
      ],
      // Au 1er, la rotonde n'est pas un bloc de toilettes
      rounds: [{ c: [965, 470], r: 40 }],
      rooms: [
        room("scolarite", [570, 385], [665, 470], "Scolarité", "la scolarité", ["scolarite"]),
        room("salle-fayol", [670, 385], [782, 490], "Salle Fayol", "la salle Fayol", ["fayol"], "Fayol"),
        room("secretariat", [1208, 543], [1326, 590], "Secrétariat pédagogique (Mme Pois)", "le secrétariat de Mme Pois", ["pois", "secretariat"], "Mme Pois"),
        room("salle-133", [802, 1094], [918, 1236], "Salle 133", "la salle 133", ["133"], "133"),
        room("salle-141", [1012, 834], [1128, 1106], "Salle 141", "la salle 141", ["141"], "141"),
      ],
    },
  ],

  /* 2e étage : aile courbe identique au 3e + aile nord relevée sur la photo du 2e */
  2: [
    {
      ...LENS_23,
      rooms: [
        room("salle-204", [922, 1129], [1038, 1229], "Salle 204", "la salle 204", ["204"], "204"),
        room("salle-b4", [1132, 1130], [1256, 1232], "Salle B4", "la salle B4", ["b4"], "B4"),
      ],
    },
    {
      // Aile nord du 2e, relevée pièce par pièce sur la photo du plan du 2e
      t: T2_WING,
      walls: [
        [
          [1000, 995], [999, 830], [917.5, 835], [920, 396], [1241.6, 336], [1244, 519], [1156.5, 530],
          [1156.5, 717], [1068.6, 725], [1068.6, 995],
        ],
      ],
      partitions: [
        // Côté gauche du couloir : bibliothèque (en L), salle intermédiaire, 215
        [1002.6, 513.8, 1002.6, 830], [1002.6, 513.8, 1071, 513.8], [917.5, 629, 1002.6, 629],
        [931, 725.3, 1002.6, 725.3],
        // Fond de l'aile : salle carrée et pièces du coin
        [1071, 368, 1071, 453], [1071, 453, 1153.7, 453], [1153.7, 357, 1153.7, 453],
        [1192, 346, 1192, 516], [1192, 450.6, 1241.6, 450.6],
        // Côté droit du couloir : 212 puis la salle suivante
        [1066, 541.2, 1066, 717], [1068.6, 541.2, 1156.5, 541.2], [1068.6, 618, 1156.5, 618],
      ],
      corridors: [[[1047, 1079], [1047, 522]]],
      stairs: [
        { id: "aile", a: [1019, 816], b: [1041, 884.6] },
        { id: "fond", a: [1066, 500], b: [1153.7, 541.2] },
      ],
      lifts: [[1016, 752.8]],
      toilets: [
        [[1004, 515.5], [1030, 604.4]],
        [[1004, 645.6], [1030, 703.3]],
      ],
      rooms: [
        room("bibliotheque", [917.5, 368], [1071, 629], "Bibliothèque", "la bibliothèque", ["bibliotheque"], "Bibliothèque", [
          [920, 396], [1071, 368], [1071, 513.8], [1002.6, 513.8], [1002.6, 629], [917.5, 629],
        ]),
        room("salle-215", [917.5, 725.3], [999, 833], "Salle 215", "la salle 215", ["215"], "215"),
        room("salle-212", [1068.6, 541.2], [1156.5, 618], "Salle 212 · jeux vidéo", "la salle 212 (jeux vidéo)", ["212", "jeux video", "jeu video", "gaming", "esport", "e-sport"], "212"),
      ],
    },
  ],

  /* 3e étage (référence) */
  3: [
    LENS_23,
    {
      t: T3,
      walls: [
        [
          [1062, 1015], [1062, 828], [952, 828], [950, 275], [1335, 292], [1333, 487], [1240, 487], [1240, 717],
          [1137, 717], [1137, 1013],
        ],
      ],
      partitions: [
        [1058, 285, 1058, 828], [952, 430, 1058, 430], [952, 580, 1058, 580], [952, 733, 1058, 733],
        [1058, 395, 1133, 395], [1133, 290, 1133, 420], [1237, 292, 1237, 487], [1237, 405, 1333, 405],
        [1135, 470, 1135, 1013], [1135, 600, 1240, 600], [1135, 503, 1240, 503],
      ],
      toilets: [
        [[1062, 460], [1090, 560]],
        [[1062, 615], [1090, 690]],
      ],
      // Pas de passage vers l'aile courbe à cet étage : le couloir s'arrête au mur
      corridors: [[[1100, 1000], [1100, 445], [1230, 445]]],
      stairs: [
        { id: "aile", a: [1090, 815], b: [1135, 900] },
        { id: "fond", a: [1137, 450], b: [1232, 500] },
      ],
      lifts: [[1080, 740]],
      rooms: [
        room("salle-316", [952, 282], [1056, 428], "Salle 316", "la salle 316", ["316"], "316"),
        room("salle-317", [952, 432], [1056, 578], "Salle 317", "la salle 317", ["317"], "317"),
        room("salle-318", [952, 582], [1056, 731], "Salle 318", "la salle 318", ["318"], "318"),
        room("salle-319", [952, 735], [1056, 826], "Salle 319", "la salle 319", ["319"], "319"),
        room("salle-315", [1060, 288], [1131, 393], "Salle 315", "la salle 315", ["315"], "315"),
        room("fond-vert", [1239, 294], [1331, 403], "Studio fond vert", "le studio fond vert", ["fond vert", "fond-vert", "studio"], "Fond vert"),
        room("regie", [1239, 407], [1331, 485], "Régie", "la régie", ["regie"]),
        room("salle-312", [1139, 505], [1236, 598], "Salle 312", "la salle 312", ["312"], "312"),
        room("salle-311", [1139, 602], [1236, 715], "Salle 311 · informatique", "la salle 311", ["311"], "311"),
      ],
    },
  ],

  /* 4e étage : aile courbe seule, avec la terrasse */
  4: [
    {
      t: T4,
      walls: [
        [
          [165, 760], [415, 752], [415, 730], [1580, 714], [1580, 800], [1500, 880], [1450, 880], [1450, 1040],
          [455, 1045], [455, 865], [165, 865],
        ],
      ],
      outlines: [[[1580, 714], [1800, 735], [1985, 770], [1975, 830], [1780, 800]]],
      partitions: [
        [560, 790, 1290, 790], [650, 732, 650, 790], [905, 726, 905, 790], [1145, 722, 1145, 790], [1290, 716, 1290, 800],
        [455, 872, 1500, 880], [640, 872, 640, 1043], [820, 873, 820, 1043], [985, 875, 985, 1043], [1145, 876, 1145, 1042],
        [1300, 878, 1300, 1041], [415, 752, 415, 865],
      ],
      voids: [
        {
          pts: [[1450, 880], [1500, 880], [1580, 800], [1780, 800], [1780, 885], [1830, 890], [1830, 1032], [1450, 1037]],
          label: "Terrasse",
        },
      ],
      corridors: [[[420, 830], [1490, 830]]],
      stairs: [
        { id: "ouest", a: [210, 770], b: [300, 860] },
        { id: "principal", a: [1300, 716], b: [1390, 790] },
      ],
      lifts: [[385, 775]],
      wc: { c: [1215, 940], r: 60 },
    },
  ],
};

/** Point de départ : l'entrée, au rez-de-chaussée, dans le passage entre l'aile courbe et l'annexe */
export const START = { floor: 0 as Floor, x: 992, y: 965, label: "l’entrée" };

/* ---------- Géométrie calculée (repère commun) ---------- */

type Stair = { id: StairId; floor: Floor; box: Box };

export type FloorGeometry = {
  walls: string[];
  outlines: string[];
  partitions: Array<[number, number, number, number]>;
  voids: Array<{ d: string; label?: string; at: Point }>;
  corridors: Point[][];
  stairs: Stair[];
  lifts: Point[];
  wc: { cx: number; cy: number; r: number } | null;
  toilets: Box[];
  rounds: Array<{ cx: number; cy: number; r: number }>;
  viewBox: { x: number; y: number; width: number; height: number };
};

const toBox = (a: Point, b: Point): Box => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x),
  height: Math.abs(a.y - b.y),
});

const pathOf = (points: Point[], closed: boolean) =>
  points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") + (closed ? " Z" : "");

export const ROOMS: Room[] = [];
export const GEOMETRY = {} as Record<Floor, FloorGeometry>;

for (const { id: floor } of FLOORS) {
  const geometry: FloorGeometry = {
    walls: [],
    outlines: [],
    partitions: [],
    voids: [],
    corridors: [],
    stairs: [],
    lifts: [],
    wc: null,
    toilets: [],
    rounds: [],
    viewBox: { x: 0, y: 0, width: 0, height: 0 },
  };
  const all: Point[] = [];

  for (const part of PLAN[floor]) {
    const t = part.t;
    for (const wall of part.walls ?? []) {
      const pts = wall.map(t);
      all.push(...pts);
      geometry.walls.push(pathOf(pts, true));
    }
    for (const line of part.outlines ?? []) {
      const pts = line.map(t);
      all.push(...pts);
      geometry.outlines.push(pathOf(pts, false));
    }
    for (const [x1, y1, x2, y2] of part.partitions ?? []) {
      const a = t([x1, y1]);
      const b = t([x2, y2]);
      geometry.partitions.push([a.x, a.y, b.x, b.y]);
    }
    for (const zone of part.voids ?? []) {
      const pts = zone.pts.map(t);
      all.push(...pts);
      const at = {
        x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
        y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
      };
      geometry.voids.push({ d: pathOf(pts, true), label: zone.label, at });
    }
    for (const line of part.corridors ?? []) geometry.corridors.push(line.map(t));
    for (const stair of part.stairs ?? []) {
      geometry.stairs.push({ id: stair.id, floor, box: toBox(t(stair.a), t(stair.b)) });
    }
    for (const lift of part.lifts ?? []) geometry.lifts.push(t(lift));
    for (const [a, b] of part.toilets ?? []) geometry.toilets.push(toBox(t(a), t(b)));
    const scale = Math.hypot(t([1, 0]).x - t([0, 0]).x, t([1, 0]).y - t([0, 0]).y);
    if (part.wc) {
      const c = t(part.wc.c);
      geometry.wc = { cx: c.x, cy: c.y, r: part.wc.r * scale };
    }
    for (const round of part.rounds ?? []) {
      const c = t(round.c);
      geometry.rounds.push({ cx: c.x, cy: c.y, r: round.r * scale });
    }
    for (const def of part.rooms ?? []) {
      const { a, b, outline, ...rest } = def;
      ROOMS.push({ ...rest, floor, box: toBox(t(a), t(b)), path: outline ? pathOf(outline.map(t), true) : undefined });
    }
  }

  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const pad = 70;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  geometry.viewBox = { x, y, width: Math.max(...xs) + pad - x, height: Math.max(...ys) + pad - y };
  GEOMETRY[floor] = geometry;
}

/* ---------- Réseau de déplacement ---------- */

export type PlanNode = { id: string; floor: Floor; x: number; y: number; stair?: StairId };

export const NODES = new Map<string, PlanNode>();
const EDGES = new Map<string, Array<{ to: string; cost: number }>>();

function link(a: string, b: string, cost: number) {
  EDGES.set(a, [...(EDGES.get(a) ?? []), { to: b, cost }]);
  EDGES.set(b, [...(EDGES.get(b) ?? []), { to: a, cost }]);
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const center = (box: Box): Point => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

export const START_NODE = "depart";
export const roomDoor = (target: Room) => `porte:${target.id}`;
const stairNode = (stair: Stair) => `${stair.floor}:escalier:${stair.id}`;

for (const { id: floor } of FLOORS) {
  // 1. Les couloirs, segment par segment
  let segments: Array<[string, string]> = [];
  // À quel couloir appartient chaque point (pour relier les couloirs entre eux)
  const lineOf = new Map<string, number>();
  GEOMETRY[floor].corridors.forEach((line, i) => {
    line.forEach((point, j) => {
      const id = `${floor}:couloir:${i}:${j}`;
      NODES.set(id, { id, floor, ...point });
      lineOf.set(id, i);
      if (j > 0) segments.push([`${floor}:couloir:${i}:${j - 1}`, id]);
    });
  });

  // 2. On « accroche » portes, escaliers et entrée au point le plus proche d'un couloir
  const attach = (point: Point, id: string, stair?: StairId) => {
    let best: { index: number; q: Point; d: number } | null = null;
    segments.forEach(([a, b], index) => {
      const A = NODES.get(a)!;
      const B = NODES.get(b)!;
      const length2 = (B.x - A.x) ** 2 + (B.y - A.y) ** 2;
      const t =
        length2 === 0
          ? 0
          : Math.min(Math.max(((point.x - A.x) * (B.x - A.x) + (point.y - A.y) * (B.y - A.y)) / length2, 0), 1);
      const q = { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t };
      const d = dist(point, q);
      if (!best || d < best.d) best = { index, q, d };
    });
    if (!best) return;
    const { index, q } = best as { index: number; q: Point };
    const [a, b] = segments[index];
    NODES.set(id, { id, floor, ...q, stair });
    lineOf.set(id, lineOf.get(a) ?? -1);
    segments = [...segments.slice(0, index), [a, id], [id, b], ...segments.slice(index + 1)];
  };

  GEOMETRY[floor].stairs.forEach((stair) => attach(center(stair.box), stairNode(stair), stair.id));
  ROOMS.filter((r) => r.floor === floor).forEach((r) => attach(center(r.box), roomDoor(r)));
  if (floor === START.floor) {
    attach(START, `${floor}:porte-entree`);
    NODES.set(START_NODE, { id: START_NODE, floor, x: START.x, y: START.y });
    link(START_NODE, `${floor}:porte-entree`, dist(START, NODES.get(`${floor}:porte-entree`)!));
  }

  for (const [a, b] of segments) link(a, b, dist(NODES.get(a)!, NODES.get(b)!));

  // 3. Deux couloirs qui se touchent (aile nord / aile courbe, boucle du hall) sont reliés
  const vertices = [...NODES.values()].filter((node) => node.floor === floor && node.id.includes(":couloir:"));
  for (const end of vertices) {
    const line = lineOf.get(end.id);
    for (const [a, b] of segments) {
      if (lineOf.get(a) === line) continue;
      const A = NODES.get(a)!;
      const B = NODES.get(b)!;
      if (Math.abs(dist(A, end) + dist(end, B) - dist(A, B)) < 0.5) {
        link(end.id, a, dist(end, A));
        link(end.id, b, dist(end, B));
      }
    }
  }
}

// 4. Les escaliers relient les étages (un étage ≈ 180 unités de marche)
const ALL_STAIRS = FLOORS.flatMap(({ id }) => GEOMETRY[id].stairs);
for (const stair of ALL_STAIRS) {
  const above = ALL_STAIRS.find((s) => s.id === stair.id && s.floor === stair.floor + 1);
  if (above) link(stairNode(stair), stairNode(above), 180);
}

/** Plus court chemin (Dijkstra) entre deux nœuds */
export function findPath(from: string, to: string): PlanNode[] {
  const distance = new Map<string, number>([[from, 0]]);
  const previous = new Map<string, string>();
  const queue = new Set<string>([from]);

  while (queue.size > 0) {
    let current = "";
    let best = Infinity;
    for (const id of queue) {
      const d = distance.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        current = id;
      }
    }
    queue.delete(current);
    if (current === to) break;
    for (const edge of EDGES.get(current) ?? []) {
      const next = best + edge.cost;
      if (next < (distance.get(edge.to) ?? Infinity)) {
        distance.set(edge.to, next);
        previous.set(edge.to, current);
        queue.add(edge.to);
      }
    }
  }

  const path: PlanNode[] = [];
  for (let id: string | undefined = to; id; id = previous.get(id)) {
    const node = NODES.get(id);
    if (node) path.unshift(node);
    if (id === from) break;
  }
  return path[0]?.id === from ? path : [];
}

const normalize = (text: string) =>
  ` ${text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")} `;

/** Retrouve la salle à partir du texte libre « lieu » d'un événement */
export function matchRoom(lieu: string | null): Room | null {
  if (!lieu) return null;
  const text = normalize(lieu);
  return ROOMS.find((r) => r.aliases.some((alias) => text.includes(normalize(alias).trim()))) ?? null;
}
