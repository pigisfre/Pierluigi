"""Personaggio 3D originale di Pierluigi, modellato in Blender via Python.

Uso:
  blender -b -P tools/character.py -- <out.glb> [preview.png]

Stile: personaggio da videogioco stilizzato (forme morbide, testa un po' grande),
ricci castani, barba corta, occhi chiari, felpa nera con cappuccio, cargo,
sneakers con accenti arancioni, cordino arancione con badge senza scritte.
Blender: Z in alto, il personaggio guarda verso -Y (diventa +Z in three.js).
"""

import math
import random
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT = argv[0] if argv else "/tmp/character.glb"
PREVIEW = argv[1] if len(argv) > 1 else None

random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
coll = scene.collection


# ---------------------------------------------------------------- materiali

def lin(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def material(name, color, rough=0.6, metal=0.0, coat=0.0, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(color), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*lin(color), 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


M = {
    "skin": material("Skin", "#d9a07a", 0.5),
    "hair": material("Hair", "#5a3922", 0.5),
    "beard": material("Beard", "#5f3f29", 0.75),
    "brow": material("Brow", "#3f2a1b", 0.8),
    "hoodie": material("Hoodie", "#2a2d34", 0.88),
    "rib": material("Rib", "#22252b", 0.92),
    "pants": material("Pants", "#3b404a", 0.85),
    "shoe": material("Shoe", "#1c1e23", 0.45, coat=0.4),
    "sole": material("Sole", "#eee8de", 0.6),
    "orange": material("Orange", "#ff7a1a", 0.45, emit=0.15),
    "badge": material("Badge", "#f4f2ee", 0.3, coat=0.8),
    "metal": material("Metal", "#9aa0a8", 0.3, metal=1.0),
    "eye": material("EyeWhite", "#f6f3ee", 0.15, coat=1.0),
    "iris": material("Iris", "#6f93a8", 0.2, coat=1.0),
    "pupil": material("Pupil", "#0e0f12", 0.15, coat=1.0),
    "lash": material("Lash", "#24170f", 0.7),
    "mouth": material("Mouth", "#5a241e", 0.6),
    "lip": material("Lip", "#b9675a", 0.45),
}


# ---------------------------------------------------------------- utilità

def link(ob, parent=None):
    coll.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob


def activate(ob):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)


def apply_mods(ob):
    activate(ob)
    for mod in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def smooth(ob):
    for p in ob.data.polygons:
        p.use_smooth = True


def subsurf(ob, levels=2):
    m = ob.modifiers.new("sub", "SUBSURF")
    m.levels = m.render_levels = levels
    return m


def skin_body(name, verts, edges, radii, mat, levels=2, parent=None):
    """corpo morbido: scheletro di punti + modificatore Skin + suddivisione"""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, edges, [])
    ob = link(bpy.data.objects.new(name, me), parent)
    ob.modifiers.new("skin", "SKIN")
    sv = me.skin_vertices[0].data
    for i, r in enumerate(radii):
        sv[i].radius = r if isinstance(r, tuple) else (r, r)
    sv[0].use_root = True
    subsurf(ob, levels)
    apply_mods(ob)
    smooth(ob)
    ob.data.materials.append(mat)
    return ob


def uv_sphere(name, r, loc, scale=(1, 1, 1), mat=None, parent=None, segs=32, rings=16):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me), parent)
    ob.location = loc
    ob.scale = scale
    smooth(ob)
    if mat:
        ob.data.materials.append(mat)
    return ob


def rounded_box(name, size, loc, mat, bevel=0.02, parent=None, rot=(0, 0, 0), levels=2):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me), parent)
    ob.location = loc
    ob.rotation_euler = rot
    ob.scale = size
    activate(ob)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = ob.modifiers.new("bev", "BEVEL")
    b.width = bevel
    b.segments = 3
    subsurf(ob, levels)
    apply_mods(ob)
    smooth(ob)
    ob.data.materials.append(mat)
    return ob


def tube(name, pts, radius, mat, parent=None, flat=1.0, res=12):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.resolution_u = res
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(pts))
    ob = link(bpy.data.objects.new(name, cu), parent)
    activate(ob)
    bpy.ops.object.convert(target="MESH")
    ob = bpy.context.view_layer.objects.active
    if flat != 1.0:
        ob.scale = (1, flat, 1)
    smooth(ob)
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    return ob


def torus(name, R, r, loc, mat, rot=(0, 0, 0), scale=(1, 1, 1), parent=None):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    segs, sides = 48, 12
    verts = []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        ring = []
        for j in range(sides):
            b = 2 * math.pi * j / sides
            x = (R + r * math.cos(b)) * math.cos(a)
            y = (R + r * math.cos(b)) * math.sin(a)
            z = r * math.sin(b)
            ring.append(bm.verts.new((x, y, z)))
        verts.append(ring)
    for i in range(segs):
        for j in range(sides):
            bm.faces.new((verts[i][j], verts[(i + 1) % segs][j], verts[(i + 1) % segs][(j + 1) % sides], verts[i][(j + 1) % sides]))
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me), parent)
    ob.location = loc
    ob.rotation_euler = rot
    ob.scale = scale
    smooth(ob)
    ob.data.materials.append(mat)
    return ob


# ---------------------------------------------------------------- gerarchia

root = link(bpy.data.objects.new("Character", None))
torso = link(bpy.data.objects.new("Torso", None), root)
torso.location = (0, 0, 0.95)
NECK = Vector((0, 0, 1.49))
head = link(bpy.data.objects.new("Head", None), torso)
head.location = NECK - torso.location


def T(v):  # coordinate mondo → locali del busto
    return tuple(Vector(v) - torso.location)


def Hd(v):  # coordinate mondo → locali della testa
    return tuple(Vector(v) - NECK)


# ---------------------------------------------------------------- gambe e scarpe

# gambe separate (una diramazione nello Skin crea pieghe strane al bacino) + bacino ellissoide
for s in (-1, 1):
    skin_body(
        f"Leg{s}",
        [(s * 0.088, 0, 0.95), (s * 0.095, 0, 0.88), (s * 0.105, -0.01, 0.52), (s * 0.112, 0.0, 0.14)],
        [(0, 1), (1, 2), (2, 3)],
        [0.09, 0.105, 0.088, 0.082],
        M["pants"],
        parent=root,
    )
uv_sphere("Pelvis", 0.15, (0, 0, 0.9), (1.15, 0.8, 0.6), M["pants"], root)
for s in (-1, 1):
    # tasche cargo e polsini
    rounded_box(f"Cargo{s}", (0.035, 0.12, 0.13), (s * 0.185, 0.0, 0.64), M["pants"], 0.014, root, levels=1)
    rounded_box(f"CargoFlap{s}", (0.04, 0.125, 0.028), (s * 0.187, 0.0, 0.71), M["pants"], 0.01, root, levels=1)
    torus(f"Cuff{s}", 0.078, 0.022, (s * 0.115, 0, 0.17), M["pants"], parent=root)
    # scarpa: tomaia arrotondata, suola chiara, accenti arancioni, lacci
    x = s * 0.118
    shoe = rounded_box(f"Shoe{s}", (0.125, 0.28, 0.11), (x, -0.045, 0.085), M["shoe"], 0.045, root)
    for v in shoe.data.vertices:  # punta più bassa e arrotondata
        if v.co.y < -0.06:
            v.co.z -= (-(v.co.y) - 0.06) * 0.35 * max(0, v.co.z + 0.02) / 0.06
    rounded_box(f"Sole{s}", (0.13, 0.29, 0.038), (x, -0.045, 0.02), M["sole"], 0.018, root)
    rounded_box(f"Heel{s}", (0.09, 0.035, 0.07), (x, 0.1, 0.11), M["orange"], 0.012, root)
    rounded_box(f"Band{s}", (0.132, 0.1, 0.025), (x, 0.02, 0.06), M["orange"], 0.01, root, levels=1)
    for i in range(3):
        rounded_box(f"Lace{s}{i}", (0.06, 0.012, 0.01), (x, -0.07 + i * 0.035, 0.14 - i * 0.004), M["sole"], 0.004, root, levels=1)

# ---------------------------------------------------------------- busto (felpa)

hoodie = skin_body(
    "Hoodie",
    [
        T((0, 0, 0.88)),
        T((0, 0, 1.04)),
        T((0, 0, 1.23)),
        T((0, 0, 1.36)),
        T((0, 0, 1.45)),
        T((-0.205, 0.005, 1.37)),
        T((-0.25, 0.02, 1.12)),
        T((-0.265, -0.035, 0.9)),
        T((0.205, 0.005, 1.37)),
        T((0.255, 0.01, 1.12)),
        T((0.27, -0.045, 0.91)),
    ],
    [(0, 1), (1, 2), (2, 3), (3, 4), (3, 5), (5, 6), (6, 7), (3, 8), (8, 9), (9, 10)],
    [(0.178, 0.135), (0.18, 0.13), (0.2, 0.135), (0.18, 0.12), 0.07, 0.088, 0.072, 0.064, 0.088, 0.072, 0.064],
    M["hoodie"],
    levels=3,
    parent=torso,
)
torus("Hem", 0.17, 0.03, T((0, 0, 0.89)), M["rib"], scale=(1.05, 0.8, 1), parent=torso)
for s in (-1, 1):
    torus(f"SleeveCuff{s}", 0.056, 0.02, T((s * 0.268, -0.04, 0.92)), M["rib"], rot=(0.15, 0, 0), parent=torso)
rounded_box("Pocket", (0.26, 0.025, 0.11), T((0, -0.13, 1.0)), M["rib"], 0.012, torso, rot=(-0.12, 0, 0), levels=1)
# cappuccio appoggiato dietro il collo
torus("Hood", 0.085, 0.038, T((0, 0.06, 1.44)), M["hoodie"], rot=(math.radians(58), 0, 0), scale=(1.25, 1, 1), parent=torso)

# mani
for s in (-1, 1):
    skin_body(
        f"Hand{s}",
        [T((s * 0.268, -0.04, 0.9)), T((s * 0.275, -0.045, 0.83)), T((s * 0.272, -0.05, 0.765)), T((s * 0.245, -0.075, 0.825))],
        [(0, 1), (1, 2), (1, 3)],
        [0.035, (0.05, 0.03), (0.04, 0.025), 0.017],
        M["skin"],
        parent=torso,
    )

# cordino e badge
tube(
    "Lanyard",
    [T((-0.075, 0.02, 1.46)), T((-0.07, -0.1, 1.36)), T((-0.03, -0.14, 1.22)), T((0, -0.145, 1.18)), T((0.03, -0.14, 1.22)), T((0.07, -0.1, 1.36)), T((0.075, 0.02, 1.46))],
    0.008,
    M["orange"],
    parent=torso,
)
rounded_box("Clip", (0.02, 0.012, 0.03), T((0, -0.15, 1.165)), M["metal"], 0.005, torso, levels=1)
rounded_box("Badge", (0.07, 0.008, 0.1), T((0, -0.152, 1.1)), M["badge"], 0.008, torso, rot=(-0.08, 0, 0), levels=1)
# collo
skin_body("Neck", [T((0, 0, 1.42)), T((0, -0.005, 1.55))], [(0, 1)], [0.056, 0.054], M["skin"], levels=1, parent=torso)

# ---------------------------------------------------------------- testa

HC = Vector((0, -0.005, 1.655))  # centro testa
R = 0.125
head.scale = (1.12, 1.12, 1.12)  # testa un po' grande: proporzioni da personaggio di gioco


def head_shape(co):
    """deforma una sfera in una testa stilizzata: mascella, mento, zigomi, nuca"""
    x, y, z = co
    nz = z / R
    x *= 0.92
    z *= 1.14
    y *= 0.98
    if nz < 0:  # mascella che si stringe e mento in avanti
        x *= 1 - 0.2 * (-nz) ** 1.6
        y -= 0.022 * (-nz) ** 2 * (1 if y < 0 else 0.2)
    if y > 0:  # nuca piena
        y *= 1.06
    # zigomi
    if y < 0 and -0.3 < nz < 0.15:
        x *= 1 + 0.05 * (1 - abs(nz + 0.1) / 0.3) * min(1, -y / R)
    # orbite appena incavate
    for s in (-1, 1):
        d = (Vector((x, y, z)) - Vector((s * 0.043, -0.11, 0.03))).length
        if d < 0.03:
            y += 0.006 * (1 - d / 0.03)
    return Vector((x, y, z))


me = bpy.data.meshes.new("HeadSkin")
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=R)
for v in bm.verts:
    v.co = head_shape(v.co)
bm.to_mesh(me)
bm.free()
head_skin = link(bpy.data.objects.new("HeadSkin", me), head)
head_skin.location = HC - NECK
subsurf(head_skin, 2)
apply_mods(head_skin)
smooth(head_skin)
head_skin.data.materials.append(M["skin"])


def on_head(nx, ny, nz, out=0.0):
    """punto sulla superficie della testa nella direzione (nx, ny, nz), in coordinate della testa"""
    d = Vector((nx, ny, nz)).normalized()
    p = head_shape(d * R)
    return p + p.normalized() * out + (HC - NECK)


# naso, orecchie
uv_sphere("Nose", 0.022, HC - NECK + Vector((0, -0.135, -0.018)), (0.85, 1.0, 1.15), M["skin"], head)
uv_sphere("NoseTip", 0.017, HC - NECK + Vector((0, -0.146, -0.03)), (1.1, 0.9, 0.9), M["skin"], head)
for s in (-1, 1):
    uv_sphere(f"Ear{s}", 0.03, HC - NECK + Vector((s * 0.118, 0.005, -0.005)), (0.45, 0.8, 1.15), M["skin"], head)

# occhi: bulbo, iride, pupilla, ciglia superiori
for s in (-1, 1):
    ec = HC - NECK + Vector((s * 0.043, -0.094, 0.028))
    uv_sphere(f"Eye{s}", 0.021, ec, (1, 1, 1), M["eye"], head)
    uv_sphere(f"Iris{s}", 0.0115, ec + Vector((s * -0.002, -0.0168, -0.001)), (1, 0.28, 1), M["iris"], head)
    uv_sphere(f"Pupil{s}", 0.0052, ec + Vector((s * -0.002, -0.0196, -0.001)), (1, 0.25, 1), M["pupil"], head)
    tube(
        f"Lash{s}",
        [tuple(ec + Vector((s * dx, -0.0165 + abs(dx) * 0.25, 0.009 + 0.009 * (1 - (dx / 0.024) ** 2)))) for dx in (-0.024, -0.012, 0, 0.012, 0.024)],
        0.0045,
        M["lash"],
        parent=head,
    )
    # sopracciglia folte, leggermente arcuate
    tube(
        f"Brow{s}",
        [tuple(HC - NECK + Vector((s * dx, -0.118 + dx * 0.25, 0.068 + 0.012 * math.sin(dx / 0.075 * math.pi)))) for dx in (0.012, 0.03, 0.05, 0.068)],
        0.0075,
        M["brow"],
        parent=head,
        flat=0.6,
    )

# bocca: sorriso e labbro inferiore
tube(
    "Smile",
    [tuple(HC - NECK + Vector((dx, -0.122 + abs(dx) * 0.6, -0.066 + (dx / 0.028) ** 2 * 0.009))) for dx in (-0.03, -0.015, 0, 0.015, 0.03)],
    0.0032,
    M["mouth"],
    parent=head,
)
uv_sphere("LowerLip", 0.014, HC - NECK + Vector((0, -0.118, -0.076)), (1.5, 0.55, 0.5), M["lip"], head)

# barba corta: guscio della pelle nella zona mascella/guance/mento, ispessito
beard_me = head_skin.data.copy()
beard = link(bpy.data.objects.new("Beard", beard_me), head)
beard.location = head_skin.location
bm = bmesh.new()
bm.from_mesh(beard_me)
kill = []
for v in bm.verts:
    x, y, z = v.co
    nz = z / (R * 1.14)
    front = y < 0.035
    ax = abs(x)
    # linea della barba: sotto gli zigomi, sale verso le basette vicino alle orecchie
    cheek_line = -0.34 + 0.12 * min(1, ax / 0.09)
    if ax > 0.095:
        cheek_line += 0.5 * min(1, (ax - 0.095) / 0.022)
    keep = front and nz < cheek_line and nz > -1.02
    # bocca libera
    if abs(x) < 0.033 and -0.62 < nz < -0.4 and y < -0.08:
        keep = False
    if not keep:
        kill.append(v)
bmesh.ops.delete(bm, geom=kill, context="VERTS")
# bordo morbido: rilassa il contorno (altrimenti segue la griglia "a scalini")
for _ in range(30):
    edge_verts = [v for v in bm.verts if v.is_boundary]
    bmesh.ops.smooth_vert(bm, verts=edge_verts, factor=0.6, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm.to_mesh(beard_me)
bm.free()
sw = beard.modifiers.new("wrap", "SHRINKWRAP")  # riappoggia sulla pelle
sw.target = head_skin
sw.wrap_method = "NEAREST_SURFACEPOINT"
sol = beard.modifiers.new("solid", "SOLIDIFY")
sol.thickness = 0.008
sol.offset = 1
subsurf(beard, 1)
apply_mods(beard)
smooth(beard)
beard.data.materials.clear()
beard.data.materials.append(M["beard"])
# baffi
tube(
    "Moustache",
    [tuple(HC - NECK + Vector((dx, -0.128 + abs(dx) * 0.5, -0.05 - (dx / 0.035) ** 2 * 0.008))) for dx in (-0.036, -0.018, 0, 0.018, 0.036)],
    0.007,
    M["beard"],
    parent=head,
    flat=0.7,
)

# ---------------------------------------------------------------- capelli ricci (metaball)

mb = bpy.data.metaballs.new("HairMeta")
mb.resolution = 0.009
mb.render_resolution = 0.009
mb.threshold = 0.6
hair_meta = link(bpy.data.objects.new("HairMeta", mb), head)
hair_meta.location = HC - NECK


def add_ball(p, r):
    e = mb.elements.new()
    e.co = p
    e.radius = r


pts = []
for _ in range(900):
    d = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1)))
    if d.length < 0.1 or d.length > 1:
        continue
    d.normalize()
    nz = d.z
    if d.y < -0.35 and nz < 0.42:  # fronte e viso liberi
        continue
    if nz < -0.15 and d.y < 0.3:  # niente capelli sotto le tempie
        continue
    if nz < -0.55:
        continue
    if abs(d.x) > 0.8 and nz < 0.2 and d.y < 0.25:  # orecchie scoperte
        continue
    pts.append(d)
for d in pts[:240]:
    base = head_shape(d * R)
    lift = 0.012 + 0.03 * max(0, d.z) + random.uniform(0, 0.012)
    add_ball(base + base.normalized() * lift, random.uniform(0.028, 0.04))
# ciuffi ricci che cadono sulla fronte
for x, z, r in [(-0.06, 0.075, 0.03), (-0.02, 0.085, 0.032), (0.025, 0.08, 0.03), (0.065, 0.07, 0.027), (0.0, 0.062, 0.022)]:
    add_ball(Vector((x, -0.105, z)), r)

activate(hair_meta)
bpy.ops.object.convert(target="MESH")
hair = bpy.context.view_layer.objects.active
hair.name = "Hair"
smooth(hair)
hair.data.materials.clear()
hair.data.materials.append(M["hair"])

# riccioli in superficie: piccole spirali che danno la texture "riccia"
for i in range(70):
    d = random.choice(pts)
    base = head_shape(d * R)
    n = base.normalized()
    c = base + n * (0.045 + 0.03 * max(0, d.z)) + (HC - NECK)
    t1 = n.cross(Vector((0, 0, 1))).normalized() if abs(n.z) < 0.9 else Vector((1, 0, 0))
    t2 = n.cross(t1).normalized()
    rr = random.uniform(0.012, 0.018)
    a0 = random.uniform(0, 6.28)
    spiral = [tuple(c + (t1 * math.cos(a0 + k * 0.9) + t2 * math.sin(a0 + k * 0.9)) * rr * (1 - k * 0.08) + n * (k * 0.002)) for k in range(7)]
    tube(f"Curl{i}", spiral, 0.0055, M["hair"], parent=head, res=6)

# ---------------------------------------------------------------- unisci per materiale (meno oggetti nel GLB)


def join_children(parent):
    groups = {}
    for ob in list(parent.children):
        if ob.type != "MESH":
            continue
        key = ob.data.materials[0].name if ob.data.materials else "none"
        groups.setdefault(key, []).append(ob)
    for key, obs in groups.items():
        if len(obs) < 2:
            obs[0].name = f"{parent.name}_{key}"
            continue
        activate(obs[0])
        for o in obs[1:]:
            o.select_set(True)
        bpy.ops.object.join()
        bpy.context.view_layer.objects.active.name = f"{parent.name}_{key}"


for p in (root, torso, head):
    join_children(p)

tris = sum(len(o.data.polygons) for o in scene.objects if o.type == "MESH")
print(f"oggetti mesh: {sum(1 for o in scene.objects if o.type == 'MESH')}, poligoni: {tris}")

# ---------------------------------------------------------------- export

bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    export_apply=True,
    export_yup=True,
    export_materials="EXPORT",
    export_normals=True,
    # compressione Draco: il decoder è servito dal sito stesso (public/draco), nessun CDN
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=7,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
)
print("esportato", OUT)

# ---------------------------------------------------------------- anteprima (Cycles, CPU)

if PREVIEW:
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.device = "CPU"
    scene.render.resolution_x = 700
    scene.render.resolution_y = 1000
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("W")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.055, 0.07, 1)
    scene.world = world
    cam = link(bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")))
    cam.data.lens = 70
    cam.location = (1.1, -4.6, 1.25)
    cam.rotation_euler = (math.radians(88), 0, math.radians(13.5))
    scene.camera = cam

    def area(name, loc, energy, size, color=(1, 1, 1)):
        l = bpy.data.lights.new(name, "AREA")
        l.energy = energy
        l.size = size
        l.color = color
        o = link(bpy.data.objects.new(name, l))
        o.location = loc
        d = Vector((0, 0, 1.1)) - Vector(loc)
        o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

    area("Key", (-2, -3, 3), 900, 2)
    area("Fill", (2.5, -2.5, 1.5), 300, 3, (0.85, 0.9, 1))
    area("Rim", (1.5, 2.5, 2.5), 700, 1.5, (1, 0.75, 0.55))
    scene.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
    print("anteprima", PREVIEW)
