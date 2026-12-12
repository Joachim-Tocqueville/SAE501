# Régénère public/plans3d/etage-N.glb (+ plans3d.json, à recopier dans src/components/parcours/plan-3d-data.ts)
# depuis le modèle Blender de l'IUT. Le .blend est ouvert en lecture seule et jamais enregistré.
# Usage : blender -b IUT_MEAUX_topologie.blend --python scripts/export-plans3d.py -- public/plans3d

import bpy, bmesh, sys, re, json, os
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = argv[0]
os.makedirs(OUT, exist_ok=True)

FLOORS = {
    "0": ["RDC (+0.00 m)", "Palier R+2 5 (-0.12 m)"],
    "1": ["R+1 (+4.16 m)", "Palier R+2 8 (+3.79 m)"],
    "2": ["R+2 (+7.36 m)"],
    "3": ["Palier R+2/R+3 (+10.96 m)"],
    "4": ["R+4 (+14.56 m)"],
}
CUT_ABOVE = 1.35
SKIP_ROOM = re.compile(r"Lgt|Fosse|Mach\.|Chaufferie|Détente|^Espace · 149")
CATS = [
    (r"Salle à Manger|Caf[ée]t|Zone de distribution|Dépose Plateaux", "resto"),
    (r"Lecture|Rayonnages|Multi m|Repro_|Formation ·|Groupe ·|^Accueil · 302", "biblio"),
    (r"Studio|Régie|Audioscopie|Fond vert", "mmi"),
    (r"Amphi", "amphi"),
    (r"Salle de Cou|Travaux Dirigés|Informatique|Salle de langue|S[ée]quences|IUM_125|Salle de Réunion|Atelier", "cours"),
    (r"Sanit|WC|Vestiaires", "sanit"),
    (r"Circulation|Hall|Palier|Dégagement|Espace|Rampe|SAS", "circ"),
    (r"Bureau|Secrétariat|Scolarité|Direction|Chef|Service|RAA|RI ·|Courriers|Archives|Infirmerie|Accueil|BDE|Professeurs|Annexe|Repas Personnels|Patrimoine|Vacataire", "admin"),
]
FURN_MAT = {"Chaise_plastique": "chair", "Table_stratifie": "furn", "Metal_noir": "furn_dark", "Chrome": "furn_dark",
            "Aluminium": "furn_dark", "Tableau_blanc": "board", "Verre": "glass", "Beton": "furn"}
KIND_MAT = {"Murs": "wall", "Portes": "door", "Escaliers": "stairs", "Poteaux": "column", "Dalles": "slab"}

def category(name):
    for rx, cat in CATS:
        if re.search(rx, name):
            return cat
    return "autre"

def level_of(name):
    for key, levels in FLOORS.items():
        for lv in levels:
            if name.endswith(lv):
                return key
    return None

obj_floor, obj_kind, room_of = {}, {}, {}
for col in bpy.data.collections:
    lv = level_of(col.name)
    if lv is None:
        continue
    kind = col.name.split(" – ")[0]
    if kind == "Toitures":
        continue
    if kind == "Salles":
        for sub in col.children:
            if SKIP_ROOM.search(sub.name):
                continue
            for o in sub.all_objects:
                obj_floor[o.name] = lv
                room_of[o.name] = sub.name
                obj_kind[o.name] = "room" if o.name.startswith(("SALLE_", "IUM_")) else "furn"
    else:
        for o in col.all_objects:
            obj_floor[o.name] = lv
            obj_kind[o.name] = kind

def world_bbox(o):
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return (min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts),
            max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))

# Hauteur de sol de chaque étage = médiane du bas des coques de salles
fz = {}
for o in bpy.data.objects:
    if obj_kind.get(o.name) == "room":
        fz.setdefault(obj_floor[o.name], []).append(world_bbox(o)[2])
floor_z = {k: sorted(v)[len(v) // 2] for k, v in fz.items()}

# Centre commun (pour que les étages s'empilent juste)
rooms = [o for o in bpy.data.objects if obj_kind.get(o.name) == "room"]
bx = [world_bbox(o) for o in rooms]
CX = (min(b[0] for b in bx) + max(b[3] for b in bx)) / 2
CY = (min(b[1] for b in bx) + max(b[4] for b in bx)) / 2
Z0 = floor_z["0"]
print("centre", CX, CY, Z0, floor_z)

depsgraph = bpy.context.evaluated_depsgraph_get()
MAT_ORDER = []
def mat_index(key):
    if key not in MAT_ORDER:
        MAT_ORDER.append(key)
    return MAT_ORDER.index(key)

def append_object(bm, o, key_for_slot):
    ev = o.evaluated_get(depsgraph)
    me = ev.to_mesh()
    tmp = bmesh.new()
    tmp.from_mesh(me)
    tmp.transform(o.matrix_world)
    keys = [key_for_slot(s.material.name if s.material else "") for s in o.material_slots] or [key_for_slot("")]
    drop = [f for f in tmp.faces if keys[min(f.material_index, len(keys) - 1)] is None]
    bmesh.ops.delete(tmp, geom=drop, context="FACES")
    for f in tmp.faces:
        f.material_index = mat_index(keys[min(f.material_index, len(keys) - 1)])
    me2 = bpy.data.meshes.new("tmp")
    tmp.to_mesh(me2)
    tmp.free()
    ev.to_mesh_clear()
    bm.from_mesh(me2)
    bpy.data.meshes.remove(me2)

labels = []
LABEL_SKIP = re.compile(r"Brassage|Brassassage|^Scolarité · 78")
# Noms corrigés d après la visite des lieux (le modèle Blender se trompe ou ne numérote pas)
RELABEL = {"Service Financier · 99": "Scolarité", "Travaux Dirigés · 51": "204", "Travaux Dirigés · 45": "B4"}

def short_label(room):
    n = room.split(" · ")[0]
    m = re.search(r"(\d{3})$", n)
    if re.match(r"Salle de Cou", n) and m:
        return m.group(1)
    rep = {"Amphithéatre Bossuet": "Amphi Bossuet", "Amphithéatre Luxembourg": "Amphi Luxembourg",
           "Salle à Manger 154 p": "Réfectoire", "Caféteria": "Cafétéria", "Lecture": "Bibliothèque",
           "Travaux Dirigés": "TD", "Informatique": "Info", "Salle de langue 140": "140 · Langues",
           "Salle des Professeurs": "Salle des profs", "Salle de Réunion": "Réunion",
           "Secrétariat MMI": "Secr. MMI", "Zone de distribution": "Self", "IUM_125_TD_Travaux Dirigés.001": "TD"}
    return rep.get(n, n)

LABEL_RX = re.compile(r"Salle de Cou|Amphi|Salle à Manger|Caféteria|Lecture|Studio|Régie 313|Travaux Dirigés|Informatique|Salle de langue|Accueil · 156|BDE|Scolarité|Secrétariat MMI|Infirmerie · 102|Salle des Professeurs|Salle de Réunion|Hall · 199|Audioscopie|Zone de distribution|Atelier|IUM_125|Bureau 315|Service Financier · 99")

def to_gltf(x, y, z):  # Blender Z-up -> glTF Y-up, recentré
    return [round(x - CX, 3), round(z - Z0, 3), round(-(y - CY), 3)]

for lv in FLOORS:
    cut = floor_z[lv] + CUT_ABOVE
    bm = bmesh.new()
    MAT_ORDER.clear()
    for o in bpy.data.objects:
        if o.type != "MESH" or obj_floor.get(o.name) != lv:
            continue
        b = world_bbox(o)
        if (b[3] - b[0]) * (b[4] - b[1]) > 3000:  # terrain / dalle géante
            continue
        if b[2] > cut:  # entièrement au-dessus de la coupe
            continue
        k = obj_kind[o.name]
        if k == "room":
            cat = category(room_of[o.name])
            append_object(bm, o, lambda m, cat=cat: ("sol_" + cat) if "Sol" in m else None)
        elif k == "furn":
            append_object(bm, o, lambda m: FURN_MAT.get(m, "furn"))
        elif k == "Façades":
            append_object(bm, o, lambda m: "glass" if m == "Verre" else "wall")
        elif k == "Dalles":
            if b[5] > floor_z[lv] + 0.3:  # garder seulement la dalle sous l'étage
                continue
            append_object(bm, o, lambda m: "slab")
        else:
            append_object(bm, o, lambda m, k=k: KIND_MAT.get(k, "wall"))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=0.0001,
                                 plane_co=(0, 0, cut), plane_no=(0, 0, 1), clear_outer=True)
    cut_edges = [e for e in res["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
    before = set(bm.faces)
    bmesh.ops.holes_fill(bm, edges=cut_edges, sides=0)
    cap = mat_index("cap")
    for f in bm.faces:
        if f not in before:
            f.material_index = cap
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if f.material_index == cap and len(f.verts) > 4])
    me = bpy.data.meshes.new(f"etage_{lv}")
    bm.to_mesh(me)
    bm.free()
    for key in MAT_ORDER:
        mat = bpy.data.materials.get("p3d_" + key) or bpy.data.materials.new("p3d_" + key)
        me.materials.append(mat)
    ob = bpy.data.objects.new(f"etage_{lv}", me)
    ob.location = (-CX, -CY, -Z0)
    bpy.context.scene.collection.objects.link(ob)
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    path = os.path.join(OUT, f"etage-{lv}.glb")
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_apply=True,
                              export_normals=True, export_materials="EXPORT",
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_yup=True)
    print("export", lv, len(me.polygons), os.path.getsize(path))
    bpy.data.objects.remove(ob)

# Étiquettes
for col in bpy.data.collections:
    if col.name not in set(room_of.values()) or not LABEL_RX.search(col.name) or LABEL_SKIP.search(col.name):
        continue
    shells = [o for o in col.all_objects if obj_kind.get(o.name) == "room"]
    if not shells:
        continue
    b = world_bbox(shells[0])
    lv = obj_floor[shells[0].name]
    labels.append({"floor": int(lv), "label": RELABEL.get(col.name, short_label(col.name)), "room": col.name,
                   "cat": category(col.name),
                   "pos": to_gltf((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, floor_z[lv] + CUT_ABOVE + 0.2)})

meta = {"floors": {lv: round(floor_z[lv] - Z0, 3) for lv in FLOORS}, "cut": CUT_ABOVE, "labels": labels}
with open(os.path.join(OUT, "plans3d.json"), "w", encoding="utf-8") as fh:
    json.dump(meta, fh, ensure_ascii=False, indent=1)
print("FIN", len(labels))
