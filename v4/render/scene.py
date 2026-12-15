# Scena fotorealistica per l'apertura della v4: un portatile generico (nessun marchio) su una
# scrivania in rovere, luce da finestra + HDRI Poly Haven (CC0). La camera parte da lontano e
# arriva dritta davanti allo schermo. Per ogni fotogramma salva gli angoli dello schermo.
import bpy, bmesh, math, json, os, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ORIENT = argv[0] if argv else 'land'          # land | port
FRAMES = int(argv[1]) if len(argv) > 1 else 60
SAMPLES = int(argv[2]) if len(argv) > 2 else 48
ONLY = [int(x) for x in argv[3].split(',')] if len(argv) > 3 and argv[3] else None
OUT = argv[4] if len(argv) > 4 else '/tmp/out'
A = os.environ.get('ASSETS', './assets')  # Poly Haven CC0, vedi README.md

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ——— materiali ———
def mat(name, color, rough=0.5, metal=0.0, spec=0.5, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['Coat Weight'].default_value = coat
    return m

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

ALU = mat('alu', srgb('#c9c6c1'), rough=0.34, metal=1.0)
KEY = mat('key', srgb('#1b1a19'), rough=0.78, spec=0.3)
WELL = mat('well', srgb('#b9b5af'), rough=0.42, metal=1.0)
PAD = mat('pad', srgb('#bfbbb5'), rough=0.22, metal=0.9)
BEZEL = mat('bezel', srgb('#060606'), rough=0.06, spec=0.6)
SCREEN = mat('screen', srgb('#151412'), rough=0.22, spec=0.07)
MUG = mat('mug', srgb('#c8442a'), rough=0.18, coat=0.6)
MUGIN = mat('mug_in', srgb('#efe9df'), rough=0.2, coat=0.5)
BOOK = mat('book', srgb('#2b2724'), rough=0.85)
PAPER = mat('paper', srgb('#ece6da'), rough=0.9)
BAND = mat('band', srgb('#c8442a'), rough=0.6)
PENCIL = mat('pencil', srgb('#e2a63a'), rough=0.45)
WALL = mat('wall', srgb('#ece6db'), rough=0.95, spec=0.2)

# rovere della scrivania (texture Poly Haven)
OAK = bpy.data.materials.new('oak'); OAK.use_nodes = True
nt = OAK.node_tree; b = nt.nodes['Principled BSDF']
tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
mp.inputs['Scale'].default_value = (1.1, 1.1, 1.1)
nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
def img(path, non_color=False):
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path)
    if non_color: n.image.colorspace_settings.name = 'Non-Color'
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector']); return n
d = img(f'{A}/tex/oak_diff.jpg'); r = img(f'{A}/tex/oak_rough.jpg', True); n = img(f'{A}/tex/oak_nor.jpg', True)
hsv = nt.nodes.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = 0.8; hsv.inputs['Value'].default_value = 1.15
nt.links.new(d.outputs['Color'], hsv.inputs['Color']); nt.links.new(hsv.outputs['Color'], b.inputs['Base Color'])
rr = nt.nodes.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = 0.35; rr.inputs['To Max'].default_value = 0.7
nt.links.new(r.outputs['Color'], rr.inputs['Value']); nt.links.new(rr.outputs['Result'], b.inputs['Roughness'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.4
nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
b.inputs['Coat Weight'].default_value = 0.25; b.inputs['Coat Roughness'].default_value = 0.2

# ——— geometria ———
def box(name, size, loc, m, bevel=0.0, seg=3, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bevel; bv.segments = seg; bv.limit_method = 'ANGLE'
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth() if bevel else None
    return o

# scrivania e parete
box('desk', (2.4, 1.2, 0.04), (0, 0.15, -0.02), OAK, bevel=0.004)
box('wall', (6, 0.05, 3), (0, 0.85, 1.4), WALL)

# portatile: base
W, D, T = 0.304, 0.212, 0.0155
base = box('base', (W, D, T), (0, 0, T / 2), ALU, bevel=0.006, seg=5)
box('well', (W - 0.03, 0.118, 0.002), (0, 0.027, T - 0.0005), WELL, bevel=0.002)
# tasti
rows = [(14, 0.0), (14, 0.0), (13, 0.0), (12, 0.0), (11, 0.0)]
kw, gap = 0.0158, 0.0026
y0 = 0.072
for ri, (nk, _) in enumerate(rows):
    tot = W - 0.044
    w = (tot - gap * (nk - 1)) / nk
    for k in range(nk):
        x = -tot / 2 + w / 2 + k * (w + gap)
        box(f'k{ri}_{k}', (w, kw, 0.0016), (x, y0 - ri * (kw + gap), T + 0.0004), KEY, bevel=0.0012, seg=2)
yb = y0 - 5 * (kw + gap)
tot = W - 0.044
for (cx, cw) in [(-tot / 2 + 0.012, 0.024), (-tot / 2 + 0.04, 0.024), (0, 0.11), (tot / 2 - 0.04, 0.024), (tot / 2 - 0.012, 0.024)]:
    box('kb', (cw, kw, 0.0016), (cx, yb, T + 0.0004), KEY, bevel=0.0012, seg=2)
box('pad', (0.12, 0.072, 0.0006), (0, -0.062, T + 0.0001), PAD, bevel=0.003)

# coperchio: incernierato sul bordo posteriore, aperto di ~105°
OPEN = math.radians(105)
hinge = Vector((0, D / 2 - 0.004, T))
lid = bpy.data.objects.new('lid', None); sc.collection.objects.link(lid)
lid.location = hinge; lid.rotation_euler = (math.pi / 2 - OPEN + math.pi / 2, 0, 0)
LH, LT = 0.212, 0.0055
def child(o):
    o.parent = lid; o.matrix_parent_inverse.identity(); return o
# nel sistema del coperchio: y lungo il coperchio (verso l'alto quando è aperto), +z la faccia dello schermo
shell = child(box('shell', (W, LH, LT), (0, 0, 0), ALU, bevel=0.005, seg=5))
shell.location = (0, LH / 2, -LT / 2)
glass = child(box('glass', (W - 0.004, LH - 0.004, 0.0008), (0, 0, 0), BEZEL, bevel=0.002))
glass.location = (0, LH / 2, 0.0002)
SW, SH = 0.286, 0.286 / 1.6
scr_y = LH / 2 + 0.003
bpy.ops.mesh.primitive_plane_add(size=1); scr = bpy.context.object; scr.name = 'screen'
scr.scale = (SW, SH, 1); bpy.ops.object.transform_apply(scale=True)
scr.data.materials.append(SCREEN); child(scr)
scr.location = (0, scr_y, 0.0008)

# ruotato di 75° attorno a x: la faccia +z guarda la camera (-y del mondo), un filo verso l'alto
lid.rotation_euler = (math.radians(180 - 105), 0, 0)
bpy.context.view_layer.update()

# tazza
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.041, depth=0.094, location=(0.29, -0.02, 0.047))
mug = bpy.context.object; mug.data.materials.append(MUG)
sol = mug.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.004
bm = bmesh.new(); bm.from_mesh(mug.data)
top = [f for f in bm.faces if f.normal.z > 0.9]; bmesh.ops.delete(bm, geom=top, context='FACES'); bm.to_mesh(mug.data); bm.free()
bv = mug.modifiers.new('bv', 'BEVEL'); bv.width = 0.0015; bv.segments = 3
bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_torus_add(major_radius=0.026, minor_radius=0.0055, location=(0.333, -0.02, 0.05), rotation=(math.pi / 2, 0, 0))
h = bpy.context.object; h.data.materials.append(MUG); bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.036, depth=0.002, location=(0.29, -0.02, 0.078))
bpy.context.object.data.materials.append(mat('coffee', srgb('#2a1a12'), rough=0.08))

# quaderno chiuso con elastico e matita
nb = box('nb', (0.15, 0.21, 0.012), (-0.33, -0.03, 0.006), BOOK, bevel=0.003, rot=(0, 0, math.radians(14)))
box('nbp', (0.145, 0.205, 0.0105), (-0.33 + 0.002, -0.03, 0.006), PAPER, rot=(0, 0, math.radians(14)))
box('band', (0.006, 0.212, 0.0125), (-0.28, -0.042, 0.0062), BAND, rot=(0, 0, math.radians(14)))
bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.0038, depth=0.17, location=(-0.215, -0.06, 0.0038), rotation=(math.pi / 2, 0, math.radians(-8)))
bpy.context.object.data.materials.append(PENCIL)

# pianta Poly Haven
p = f'{A}/models/potted_plant_04/potted_plant_04.blend'
with bpy.data.libraries.load(p, link=False) as (src, dst):
    dst.objects = src.objects
for o in dst.objects:
    if o and o.type == 'MESH':
        sc.collection.objects.link(o)
        o.location = (-0.38, 0.30, 0); o.scale = (1.15, 1.15, 1.15)
bpy.ops.file.find_missing_files(directory=f'{A}/models/potted_plant_04/textures')

# ——— luce ———
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
env = w.node_tree.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(f'{A}/hdri/loft.hdr')
bg = w.node_tree.nodes['Background']; bg.inputs['Strength'].default_value = 0.8
mpw = w.node_tree.nodes.new('ShaderNodeMapping'); tcw = w.node_tree.nodes.new('ShaderNodeTexCoord')
mpw.inputs['Rotation'].default_value = (0, 0, math.radians(110))
w.node_tree.links.new(tcw.outputs['Generated'], mpw.inputs['Vector']); w.node_tree.links.new(mpw.outputs['Vector'], env.inputs['Vector'])
w.node_tree.links.new(env.outputs['Color'], bg.inputs['Color'])
# finestra a sinistra: luce morbida e calda
bpy.ops.object.light_add(type='AREA', location=(-1.3, -0.4, 1.1))
win = bpy.context.object; win.data.shape = 'RECTANGLE'; win.data.size = 1.2; win.data.size_y = 1.6
win.data.energy = 260; win.data.color = (1.0, 0.95, 0.88)
win.rotation_euler = (0, math.radians(-55), math.radians(-20))
# luce di riempimento da destra-dietro la camera
bpy.ops.object.light_add(type='AREA', location=(1.0, -1.4, 0.9))
fill = bpy.context.object; fill.data.size = 1.5; fill.data.energy = 60; fill.data.color = (1.0, 0.98, 0.95)
c = fill.constraints.new('TRACK_TO'); c.target = base; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'

# ——— camera ———
bpy.context.view_layer.update()
mw = scr.matrix_world
corners_local = [Vector((-SW / 2, SH / 2, 0)), Vector((SW / 2, SH / 2, 0)), Vector((SW / 2, -SH / 2, 0)), Vector((-SW / 2, -SH / 2, 0))]  # alto-sx, alto-dx, basso-dx, basso-sx
C = mw @ Vector((0, 0, 0))
normal = (mw.to_3x3() @ Vector((0, 0, 1))).normalized()
if normal.y > 0: normal = -normal
up = (mw.to_3x3() @ Vector((0, 1, 0))).normalized()

cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam_d.lens = 50; cam_d.sensor_fit = 'HORIZONTAL' if ORIENT == 'land' else 'VERTICAL'; cam_d.sensor_width = 36; cam_d.sensor_height = 36
cam_d.clip_start = 0.01
if ORIENT == 'land':
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900
else:
    sc.render.resolution_x, sc.render.resolution_y = 750, 1334
aspect = sc.render.resolution_x / sc.render.resolution_y
# distanza finale: lo schermo riempie il 78% della larghezza (orizzontale) o il 90% (verticale)
fill_w = 0.78 if ORIENT == 'land' else 0.92
if ORIENT == 'land':
    fov_h = 2 * math.atan(36 / 2 / cam_d.lens)
else:
    fov_v = 2 * math.atan(36 / 2 / cam_d.lens); fov_h = 2 * math.atan(math.tan(fov_v / 2) * aspect)
end_dist = (SW / fill_w) / 2 / math.tan(fov_h / 2)
END = C + normal * end_dist
if ORIENT == 'land':
    START = C + Vector((-0.42, -1.05, 0.38)); START_T = C + Vector((0.0, 0.02, -0.07))
else:
    START = C + Vector((-0.30, -1.55, 0.55)); START_T = C + Vector((0.0, 0.02, -0.1))
target = bpy.data.objects.new('tgt', None); sc.collection.objects.link(target)

def ease(t):  # ingresso morbido, arrivo dolce
    return t * t * t * (t * (t * 6 - 15) + 10)

def place(f):
    t = f / (FRAMES - 1); e = ease(t)
    # arco: la camera gira attorno alla scrivania mentre si avvicina
    pos = START.lerp(END, e)
    pos.z += math.sin(e * math.pi) * 0.04
    side = math.sin(e * math.pi) * 0.06
    pos.x += side * (1 - e)
    tg = START_T.lerp(C, ease(min(1, t * 1.15)))
    cam.location = pos
    dirv = (tg - pos).normalized()
    # orientamento senza rollio: asse z mondo come "su"
    q = (-dirv).to_track_quat('Z', 'Y')
    cam.rotation_euler = q.to_euler()
    cam_d.dof.use_dof = True
    cam_d.dof.focus_distance = (C - pos).length
    cam_d.dof.aperture_fstop = 2.2 + 8 * e

# ——— render ———
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.03
sc.cycles.use_denoising = True
sc.cycles.denoiser = 'OPENIMAGEDENOISE'
sc.cycles.max_bounces = 6
sc.render.use_persistent_data = True
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Base Contrast'
sc.render.image_settings.file_format = 'PNG'
sc.render.film_transparent = False
os.makedirs(OUT, exist_ok=True)

data = {'w': sc.render.resolution_x, 'h': sc.render.resolution_y, 'frames': []}
for f in range(FRAMES):
    place(f); bpy.context.view_layer.update()
    pts = []
    for lc in corners_local:
        v = world_to_camera_view(sc, cam, mw @ lc)
        pts.append([round(v.x, 5), round(1 - v.y, 5)])  # origine in alto a sinistra
    data['frames'].append(pts)
    if ONLY is None or f in ONLY:
        sc.render.filepath = f'{OUT}/f{f:03d}.png'
        bpy.ops.render.render(write_still=True)
json.dump(data, open(f'{OUT}/corners.json', 'w'))
print('DONE', ORIENT, end_dist)
