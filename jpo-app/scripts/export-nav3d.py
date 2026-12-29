# Grille de déplacement par étage (sols des salles moins les murs), pour le bonhomme de la maquette 3D.
# Lecture seule du .blend. Sortie : nav.json (bitsets base64) dans le dossier donné.
import bpy, sys, re, json, os, base64
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = argv[0]
CHECK = json.loads(argv[1]) if len(argv) > 1 else {}

FLOORS = {"0": ["RDC (+0.00 m)", "Palier R+2 5 (-0.12 m)"], "1": ["R+1 (+4.16 m)", "Palier R+2 8 (+3.79 m)"],
          "2": ["R+2 (+7.36 m)"], "3": ["Palier R+2/R+3 (+10.96 m)"], "4": ["R+4 (+14.56 m)"]}
SKIP_ROOM = re.compile(r"Lgt|Fosse|Mach\.|Chaufferie|Détente|^Espace · 149")
RES = 0.25
BAND = (0.3, 1.1)  # tranche de hauteur où un mur bloque le passage


def level_of(n):
    for k, ls in FLOORS.items():
        for l in ls:
            if n.endswith(l):
                return k


obj_floor, obj_kind = {}, {}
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
                obj_kind[o.name] = "room" if o.name.startswith(("SALLE_", "IUM_")) else "furn"
    else:
        for o in col.all_objects:
            obj_floor[o.name] = lv
            obj_kind[o.name] = kind


def wb(o):
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return [min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts),
            max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)]


rooms = [o for o in bpy.data.objects if obj_kind.get(o.name) == "room"]
bx = [wb(o) for o in rooms]
CX = (min(b[0] for b in bx) + max(b[3] for b in bx)) / 2
CY = (min(b[1] for b in bx) + max(b[4] for b in bx)) / 2
fz = {}
for o, b in zip(rooms, bx):
    fz.setdefault(obj_floor[o.name], []).append(b[2])
floor_z = {k: sorted(v)[len(v) // 2] for k, v in fz.items()}

# Repère glTF : gx = x - CX, gz = -(y - CY)
GX0 = min(b[0] for b in bx) - CX - 1
GX1 = max(b[3] for b in bx) - CX + 1
GZ0 = -(max(b[4] for b in bx) - CY) - 1
GZ1 = -(min(b[1] for b in bx) - CY) + 1
W = int((GX1 - GX0) / RES) + 1
H = int((GZ1 - GZ0) / RES) + 1
print("grille", W, H)

dg = bpy.context.evaluated_depsgraph_get()


def tris_of(o, keep_slot=None):
    ev = o.evaluated_get(dg)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    mw = o.matrix_world
    verts = [mw @ v.co for v in me.vertices]
    names = [s.material.name if s.material else "" for s in o.material_slots]
    out = []
    for t in me.loop_triangles:
        if keep_slot and not keep_slot(names[t.material_index] if t.material_index < len(names) else ""):
            continue
        out.append([(verts[i].x - CX, -(verts[i].y - CY), verts[i].z) for i in t.vertices])
    ev.to_mesh_clear()
    return out


def cell(x, z):
    return (x - GX0) / RES, (z - GZ0) / RES


def fill_tri(grid, tri):
    (x0, z0), (x1, z1), (x2, z2) = [cell(p[0], p[1]) for p in tri]
    i0, i1 = int(max(0, np.floor(min(x0, x1, x2)))), int(min(W - 1, np.ceil(max(x0, x1, x2))))
    j0, j1 = int(max(0, np.floor(min(z0, z1, z2)))), int(min(H - 1, np.ceil(max(z0, z1, z2))))
    if i1 < i0 or j1 < j0:
        return
    xs, zs = np.meshgrid(np.arange(i0, i1 + 1) + 0.5, np.arange(j0, j1 + 1) + 0.5)
    d = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2)
    if abs(d) < 1e-9:
        return
    a = ((z1 - z2) * (xs - x2) + (x2 - x1) * (zs - z2)) / d
    b = ((z2 - z0) * (xs - x2) + (x0 - x2) * (zs - z2)) / d
    c = 1 - a - b
    m = (a >= -0.02) & (b >= -0.02) & (c >= -0.02)
    grid[j0:j1 + 1, i0:i1 + 1] |= m


def line(grid, a, b):
    (xa, za), (xb, zb) = cell(*a), cell(*b)
    n = int(max(abs(xb - xa), abs(zb - za)) * 3) + 1
    for k in range(n + 1):
        t = k / n
        i, j = int(xa + (xb - xa) * t), int(za + (zb - za) * t)
        if 0 <= i < W and 0 <= j < H:
            grid[j, i] = True


def clip(poly, z, keep_above):
    out = []
    for i in range(len(poly)):
        p, q = poly[i], poly[(i + 1) % len(poly)]
        pin = p[2] >= z if keep_above else p[2] <= z
        qin = q[2] >= z if keep_above else q[2] <= z
        if pin:
            out.append(p)
        if pin != qin:
            t = (z - p[2]) / (q[2] - p[2])
            out.append(tuple(p[k] + (q[k] - p[k]) * t for k in range(3)))
    return out


floors_out = {}
for lv in FLOORS:
    base = floor_z[lv]
    sol = np.zeros((H, W), bool)
    wall = np.zeros((H, W), bool)
    door = np.zeros((H, W), bool)
    for o in bpy.data.objects:
        if o.type != "MESH" or obj_floor.get(o.name) != lv:
            continue
        k = obj_kind[o.name]
        if k == "room":
            tris = tris_of(o, lambda m: "Sol" in m)
            area = sum(abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) / 2 for t in tris)
            if area < 1.0:  # sol absent du modèle (hall) : on prend l emprise du plafond
                tris = tris_of(o, lambda m: "Plafond" in m)
            for t in tris:
                fill_tri(sol, t)
        elif k == "Portes" and o.name.endswith("_Cadre"):
            b = wb(o)
            x0, x1 = b[0] - CX, b[3] - CX
            z0, z1 = -(b[4] - CY), -(b[1] - CY)
            if (x1 - x0) < (z1 - z0):
                x0, x1, z0, z1 = x0 - 0.35, x1 + 0.35, z0 + 0.08, z1 - 0.08
            else:
                x0, x1, z0, z1 = x0 + 0.08, x1 - 0.08, z0 - 0.35, z1 + 0.35
            i0, i1 = int((x0 - GX0) / RES), int((x1 - GX0) / RES)
            j0, j1 = int((z0 - GZ0) / RES), int((z1 - GZ0) / RES)
            door[max(0, j0):j1 + 1, max(0, i0):i1 + 1] = True
        elif k in ("Murs", "Façades", "Poteaux", "Escaliers"):
            b = wb(o)
            if b[5] < base + BAND[0] or b[2] > base + BAND[1]:
                continue
            for t in tris_of(o):
                poly = clip(clip(t, base + BAND[0], True), base + BAND[1], False)
                if len(poly) < 2:
                    continue
                for i in range(len(poly)):
                    line(wall, (poly[i][0], poly[i][1]), (poly[(i + 1) % len(poly)][0], poly[(i + 1) % len(poly)][1]))
                if len(poly) >= 3:
                    for i in range(1, len(poly) - 1):
                        fill_tri(wall, [poly[0], poly[i], poly[i + 1]])
    walk = (sol & ~wall) | door
    if lv != "2":  # bâtiments A et B reliés seulement au 2e étage : on ferme les autres passages
        i0, i1 = int((12.5 - GX0) / RES), int((15.2 - GX0) / RES)
        j0, j1 = int((0.0 - GZ0) / RES), int((16.0 - GZ0) / RES)
        walk[j0:j1 + 1, i0:i1 + 1] = False
    floors_out[lv] = walk
    print("étage", lv, "marchable", int(walk.sum()))

# Composantes connexes (4-voisinage) pour vérifier les liaisons
def components(walk):
    lab = np.zeros(walk.shape, np.int32)
    n = 0
    hh, ww = walk.shape
    for j in range(hh):
        for i in range(ww):
            if walk[j, i] and not lab[j, i]:
                n += 1
                stack = [(j, i)]
                lab[j, i] = n
                while stack:
                    y, x = stack.pop()
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        yy, xx = y + dy, x + dx
                        if 0 <= yy < hh and 0 <= xx < ww and walk[yy, xx] and not lab[yy, xx]:
                            lab[yy, xx] = n
                            stack.append((yy, xx))
    return lab


for lv, pts in CHECK.items():
    lab = components(floors_out[lv])
    sizes = np.bincount(lab.ravel())
    res = []
    for name, (x, z) in pts.items():
        i, j = int((x - GX0) / RES), int((z - GZ0) / RES)
        # cellule marchable la plus proche
        best = None
        for r in range(0, 16):
            win = lab[max(0, j - r):j + r + 1, max(0, i - r):i + r + 1]
            nz = win[win > 0]
            if nz.size:
                best = int(np.bincount(nz).argmax())
                break
        res.append(f"{name}=C{best}({sizes[best] if best else 0})")
    print("CHECK", lv, " ".join(res))

data = {"res": RES, "x0": round(GX0, 3), "z0": round(GZ0, 3), "w": W, "h": H,
        "floors": [base64.b64encode(np.packbits(floors_out[lv].ravel()).tobytes()).decode() for lv in FLOORS]}
os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, "nav.json"), "w") as fh:
    json.dump(data, fh)
np.save(os.path.join(OUT, "nav_preview.npy"), np.stack([floors_out[lv] for lv in FLOORS]))
print("FIN", os.path.getsize(os.path.join(OUT, "nav.json")))
