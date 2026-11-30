"""
Sala 02 · Progetti — costruzione, illuminazione e bake della lightmap.

Uso (da questa cartella):
  blender -b --factory-startup -P build_sala_progetti.py -- [--preview] [--bake] [--samples N] [--size PX]

Coordinate: le funzioni accettano coordinate "three.js" (x, y verso l'alto, z verso
lo spettatore) e le convertono nel sistema Z-up di Blender. L'esportatore glTF
riconverte in Y-up, quindi nel browser le posizioni coincidono.

Uscite:
  ../app/public/models/sala-progetti.glb         geometria + materiali (UV0 = albedo, UV1 = lightmap)
  renders/sala-progetti-light-raw.png            lightmap grezza (solo luce, sRGB, scalata di LM_SCALE)
  ../app/public/models/sala-progetti-light.webp  lightmap pulita, prodotta da bake.sh
  renders/preview.png                            render di controllo dalla camera della visita
"""
import bpy, bmesh, math, os, sys, time
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, 'textures')
OUT_MODELS = os.path.normpath(os.path.join(HERE, '..', 'app', 'public', 'models'))
OUT_RENDERS = os.path.join(HERE, 'renders')
os.makedirs(OUT_MODELS, exist_ok=True); os.makedirs(OUT_RENDERS, exist_ok=True)

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREVIEW = '--preview' in argv
BAKE = '--bake' in argv
ENV = '--env' in argv
def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default
SAMPLES = arg('--samples', 128)
LM_SIZE = arg('--size', 2048)
LM_SCALE = 4.0   # la lightmap salvata contiene luce / LM_SCALE (per stare in 8 bit); nel browser lightMapIntensity = LM_SCALE

# ---------------------------------------------------------------- scena vuota
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
world = bpy.data.worlds.new('World'); scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.02, 0.02, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0

def B(x, y, z):
    """three.js (x, y-up, z) -> Blender (x, -z, y)"""
    return Vector((x, -z, y))

# ---------------------------------------------------------------- materiali
MATS = {}
def hexcol(h, a=1.0):
    h = h.lstrip('#'); r, g, b = (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), a)

def mat(name, color='#ffffff', rough=0.8, metal=0.0, image=None, mix_wall=None):
    """Principled BSDF. `image` = texture albedo su UVMap. `mix_wall` = colore di fondo
    dove l'immagine è trasparente (testi a parete stampati sul muro)."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = hexcol(color)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if image:
        uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(os.path.join(TEX, image))
        nt.links.new(uv.outputs['UV'], tex.inputs['Vector'])
        if mix_wall:
            mix = nt.nodes.new('ShaderNodeMixRGB')
            mix.inputs['Color1'].default_value = hexcol(mix_wall)
            nt.links.new(tex.outputs['Alpha'], mix.inputs['Fac'])
            nt.links.new(tex.outputs['Color'], mix.inputs['Color2'])
            nt.links.new(mix.outputs['Color'], bsdf.inputs['Base Color'])
        else:
            nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    MATS[name] = m
    return m

M_WALL = mat('wall', '#efeee8', 0.92)
M_FLOOR = mat('floor', '#cbc9c1', 0.55)
M_CEIL = mat('ceiling', '#f4f3ee', 0.95)
M_BLACK = mat('black', '#1c1c1b', 0.45)
M_WHITE = mat('white', '#f7f6f1', 0.6)
M_PLINTH = mat('plinth', '#f3f2ed', 0.75)
M_ASPHALT = mat('asphalt', '#3a3a38', 0.9)
M_LINE = mat('roadline', '#eeeee8', 0.7)
M_TOTEM = mat('totem', '#d6d6d0', 0.5, 0.2)
M_SCREEN = mat('screen', '#151515', 0.25)
M_TRUCK = mat('truck', '#b9b8b1', 0.5)
M_CAB = mat('cab', '#2b2b2a', 0.4)
M_TYRE = mat('tyre', '#121212', 0.9)
M_GLASS = mat('glass', '#9fb0b8', 0.15)
M_STRIPE = mat('stripes', '#ffffff', 0.5, image=None)
M_DOOR = mat('corridor', '#d9d8d2', 0.95)

# ---------------------------------------------------------------- geometria
STATIC = []   # oggetti che ricevono la lightmap

def finish(obj, m, bevel=0.0, static=True):
    obj.data.materials.clear(); obj.data.materials.append(m)
    if bevel > 0:
        mod = obj.modifiers.new('bevel', 'BEVEL'); mod.width = bevel; mod.segments = 3; mod.limit_method = 'ANGLE'
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier='bevel')
    for p in obj.data.polygons: p.use_smooth = bevel > 0
    if static: STATIC.append(obj)
    return obj

def box(name, size, center, m, bevel=0.0, rot_y=0.0, static=True):
    """size = (larghezza x, altezza y, profondità z) in coordinate three."""
    w, h, d = size
    bpy.ops.mesh.primitive_cube_add(size=1, location=B(*center))
    o = bpy.context.active_object; o.name = name
    o.scale = (w, d, h); o.rotation_euler = (0, 0, rot_y)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return finish(o, m, bevel, static)

def cyl(name, radius, height, center, m, axis='y', verts=32, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=height, vertices=verts, location=B(*center))
    o = bpy.context.active_object; o.name = name
    if axis == 'x': o.rotation_euler = (0, math.pi / 2, 0)
    if axis == 'z': o.rotation_euler = (math.pi / 2, 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return finish(o, m, bevel)

def quad(name, corners, m, uv=((0, 0), (1, 0), (1, 1), (0, 1)), static=True):
    """Quadrilatero da 4 angoli (coordinate three), con UV esplicite."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new(B(*c)) for c in corners]
    f = bm.faces.new(vs)
    layer = bm.loops.layers.uv.new('UVMap')
    for loop, u in zip(f.loops, uv): loop[layer].uv = u
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return finish(o, m, 0, static)

def surface(name, corners, m, meters=True):
    """Superficie grande con UV in metri (per texture ripetute come il cemento)."""
    a, b, c, d = [Vector(x) for x in corners]
    u_len = (b - a).length; v_len = (d - a).length
    uv = ((0, 0), (u_len, 0), (u_len, v_len), (0, v_len)) if meters else ((0, 0), (1, 0), (1, 1), (0, 1))
    return quad(name, corners, m, uv)

# Stanza: x -8..8, z -6.5..6.5, altezza 5
W, D, H = 16.0, 13.0, 5.0
x0, x1, z0, z1 = -W/2, W/2, -D/2, D/2
surface('floor', [(x0, 0, z1), (x1, 0, z1), (x1, 0, z0), (x0, 0, z0)], M_FLOOR)
surface('ceiling', [(x0, H, z0), (x1, H, z0), (x1, H, z1), (x0, H, z1)], M_CEIL)
surface('wall_back', [(x0, 0, z0), (x1, 0, z0), (x1, H, z0), (x0, H, z0)], M_WALL)
surface('wall_front', [(x1, 0, z1), (x0, 0, z1), (x0, H, z1), (x1, H, z1)], M_WALL)
surface('wall_right', [(x1, 0, z0), (x1, 0, z1), (x1, H, z1), (x1, H, z0)], M_WALL)
# parete sinistra con varco verso la Sala 03 (z -4.6..-2.4, alto 3)
dz0, dz1, dh = -4.6, -2.4, 3.0
surface('wall_left_a', [(x0, 0, z1), (x0, 0, dz1), (x0, H, dz1), (x0, H, z1)], M_WALL)
surface('wall_left_b', [(x0, 0, dz0), (x0, 0, z0), (x0, H, z0), (x0, H, dz0)], M_WALL)
surface('wall_left_c', [(x0, dh, dz1), (x0, dh, dz0), (x0, H, dz0), (x0, H, dz1)], M_WALL)
# corridoio oltre il varco
cx = x0 - 3.0
surface('corr_floor', [(cx, 0, dz1), (x0, 0, dz1), (x0, 0, dz0), (cx, 0, dz0)], M_FLOOR)
surface('corr_ceil', [(cx, dh, dz0), (x0, dh, dz0), (x0, dh, dz1), (cx, dh, dz1)], M_CEIL)
surface('corr_side_a', [(cx, 0, dz1), (cx, dh, dz1), (x0, dh, dz1), (x0, 0, dz1)], M_DOOR)
surface('corr_side_b', [(x0, 0, dz0), (x0, dh, dz0), (cx, dh, dz0), (cx, 0, dz0)], M_DOOR)
surface('corr_end', [(cx, 0, dz0), (cx, 0, dz1), (cx, dh, dz1), (cx, dh, dz0)], M_WALL)
# battiscopa
box('skirt_back', (W, 0.08, 0.02), (0, 0.04, z0 + 0.011), M_BLACK)
box('skirt_right', (0.02, 0.08, D), (x1 - 0.011, 0.04, 0), M_BLACK)
box('skirt_left_a', (0.02, 0.08, z1 - dz1), (x0 + 0.011, 0.04, (z1 + dz1) / 2), M_BLACK)
box('skirt_left_b', (0.02, 0.08, dz0 - z0), (x0 + 0.011, 0.04, (dz0 + z0) / 2), M_BLACK)

# binari e faretti
for rz in (-3.2, 1.6):
    box(f'rail_{rz}', (12, 0.04, 0.06), (0, H - 0.05, rz), M_BLACK)
FIXTURES = [  # (x, z, bersaglio, potenza W, apertura gradi)
    (-3.6, -3.2, (-3.6, 1.8, z0), 900, 38),
    (2.6, -3.2, (2.6, 1.8, z0), 900, 38),
    (-5.6, 1.6, (x0, 1.8, 1.1), 800, 40),
    (-0.9, 1.6, (-0.4, 1.0, -1.6), 1100, 46),
    (0.6, -3.2, (-0.4, 1.0, -1.6), 700, 40),
    (5.6, 1.6, (x1, 2.4, -1.2), 900, 52),
]
for i, (fx, fz, tgt, power, angle) in enumerate(FIXTURES):
    power *= 1.7
    pos = Vector((fx, H - 0.26, fz)); t = Vector(tgt)
    d = (t - pos).normalized()
    body = cyl(f'fixture_{i}', 0.08, 0.26, (fx, H - 0.26, fz), M_BLACK, verts=24, bevel=0.01)
    # orienta il corpo del faretto verso il bersaglio
    bd = Vector((d.x, -d.z, d.y))
    body.rotation_euler = bd.to_track_quat('-Z', 'Y').to_euler()
    ld = bpy.data.lights.new(f'spot_{i}', 'SPOT'); ld.energy = power; ld.spot_size = math.radians(angle)
    ld.spot_blend = 0.55; ld.shadow_soft_size = 0.06; ld.color = (1.0, 0.93, 0.84)
    lo = bpy.data.objects.new(f'spot_{i}', ld); bpy.context.collection.objects.link(lo)
    lo.location = B(fx, H - 0.4, fz)
    lo.rotation_euler = bd.to_track_quat('-Z', 'Y').to_euler()
# luce d'ambiente morbida dal soffitto (come i pannelli diffusori delle gallerie)
for i, (ax, az) in enumerate([(-4, -2.5), (4, -2.5), (-4, 3), (4, 3)]):
    ad = bpy.data.lights.new(f'area_{i}', 'AREA'); ad.shape = 'RECTANGLE'; ad.size = 5; ad.size_y = 3.5
    ad.energy = 70; ad.color = (1.0, 0.97, 0.93)
    ao = bpy.data.objects.new(f'area_{i}', ad); bpy.context.collection.objects.link(ao)
    ao.location = B(ax, H - 0.02, az)  # rivolta verso il basso (default -Z)
# una luce fioca nel corridoio, per invitare a entrare
cd = bpy.data.lights.new('corr', 'AREA'); cd.size = 1.6; cd.energy = 60; cd.color = (1, 0.95, 0.88)
co = bpy.data.objects.new('corr', cd); bpy.context.collection.objects.link(co); co.location = B(cx + 1.2, dh - 0.02, (dz0 + dz1) / 2)

# ---------------------------------------------------------------- opere
def artwork(key, w, h, center, rot_y=0.0):
    """Cornice nera smussata + passe-partout bianco + stampa."""
    g = []
    cxn, cy, cz = center
    def P(dx, dy, dz):
        # offset locale (dx lungo la parete, dz uscente) ruotato attorno a Y
        c, s = math.cos(rot_y), math.sin(rot_y)
        return (cxn + dx * c + dz * s, cy + dy, cz - dx * s + dz * c)
    fr = box(f'frame_{key}', (w + 0.12, h + 0.12, 0.05), P(0, 0, 0.025), M_BLACK, bevel=0.008, rot_y=rot_y)
    hw, hh = w / 2, h / 2
    def Q(name, sx, sy, dz, m):
        return quad(name, [P(-sx, -sy, dz), P(sx, -sy, dz), P(sx, sy, dz), P(-sx, sy, dz)], m)
    Q(f'mat_{key}', hw, hh, 0.051, M_WHITE)
    img = bpy.data.images.load(os.path.join(TEX, f'art-{key}.png'))
    iw, ih = img.size; ar = iw / ih
    aw, ah = (w * 0.8, w * 0.8 / ar) if ar > w / h else (h * 0.8 * ar, h * 0.8)
    Q(f'art_{key}', aw / 2, ah / 2, 0.052, mat(f'art-{key}', image=f'art-{key}.png', rough=0.85))

def label(key, center, rot_y=0.0, w=0.42, h=0.231):
    c, s = math.cos(rot_y), math.sin(rot_y)
    cxn, cy, cz = center
    P = lambda dx, dy, dz: (cxn + dx * c + dz * s, cy + dy, cz - dx * s + dz * c)
    box(f'labelbox_{key}', (w, h, 0.012), P(0, 0, 0.006), M_WHITE, bevel=0.002, rot_y=rot_y)
    quad(f'label_{key}', [P(-w/2, -h/2, 0.0125), P(w/2, -h/2, 0.0125), P(w/2, h/2, 0.0125), P(-w/2, h/2, 0.0125)],
         mat(f'label-{key}', image=f'label-{key}.png', rough=0.7))

artwork('enterprise', 1.6, 2.0, (-3.6, 2.0, z0 + 0.001))
label('enterprise', (-2.25, 1.45, z0 + 0.001))
artwork('dati', 2.1, 1.7, (2.6, 2.0, z0 + 0.001))
label('dati', (4.15, 1.45, z0 + 0.001))
artwork('interfacce', 1.5, 1.9, (x0 + 0.001, 2.0, 1.1), rot_y=math.pi / 2)
label('interfacce', (x0 + 0.001, 1.45, 2.35), rot_y=math.pi / 2)

# testo di sala stampato sulla parete destra (stesso colore del muro dove è trasparente)
tw, th = 4.4, 2.75
quad('walltext', [(x1 - 0.002, 2.4 - th/2, -1.2 - tw/2), (x1 - 0.002, 2.4 - th/2, -1.2 + tw/2),
                  (x1 - 0.002, 2.4 + th/2, -1.2 + tw/2), (x1 - 0.002, 2.4 + th/2, -1.2 - tw/2)],
     mat('wall-progetti', '#efeee8', 0.92, image='wall-progetti.png', mix_wall='#efeee8'))
# il testo è un adesivo: non deve fare ombra né bloccare la luce sulla parete
wt = bpy.data.objects['walltext']
wt.visible_shadow = False; wt.visible_diffuse = False; wt.visible_glossy = False; wt.visible_transmission = False
# cartello sopra il varco
quad('sign', [(x0 + 0.003, 3.2, dz1 + 0.2), (x0 + 0.003, 3.2, dz0 - 0.2 + 0.4),
              (x0 + 0.003, 3.55, dz0 - 0.2 + 0.4), (x0 + 0.003, 3.55, dz1 + 0.2)],
     mat('sign-archivio', image='sign-archivio.png', rough=0.9))

# ---------------------------------------------------------------- installazione Kiosk (plastico)
PX, PZ = -0.4, -1.6
box('plinth', (4.2, 0.9, 2.6), (PX, 0.45, PZ), M_PLINTH, bevel=0.015)
box('road', (4.0, 0.01, 2.4), (PX, 0.905, PZ), M_ASPHALT)
for i in range(7):  # mezzeria tratteggiata
    box(f'dash_{i}', (0.22, 0.004, 0.035), (PX - 1.75 + i * 0.5, 0.912, PZ + 0.35), M_LINE)
box('stopline', (0.05, 0.004, 1.0), (PX + 0.75, 0.912, PZ - 0.2), M_LINE)
# pesa (piattaforma metallica)
box('scale', (1.3, 0.025, 0.62), (PX - 0.55, 0.92, PZ - 0.05), mat('scale', '#7d7c77', 0.35, 0.8), bevel=0.004)
# totem
box('totem', (0.32, 0.95, 0.2), (0.2, 0.9 + 0.475 + 0.05, -2.25), M_TOTEM, bevel=0.02)
box('totem_base', (0.42, 0.05, 0.28), (0.2, 0.925, -2.25), M_CAB, bevel=0.005)
box('totem_screen', (0.24, 0.36, 0.01), (0.2, 1.62, -2.145), M_SCREEN, bevel=0.002)
box('totem_reader', (0.16, 0.06, 0.03), (0.2, 1.35, -2.14), M_BLACK, bevel=0.004)
quad('totem_ui', [(0.2 - 0.11, 1.62 - 0.165, -2.1385), (0.2 + 0.11, 1.62 - 0.165, -2.1385),
                  (0.2 + 0.11, 1.62 + 0.165, -2.1385), (0.2 - 0.11, 1.62 + 0.165, -2.1385)],
     mat('totem-ui', image='totem-ui.png', rough=0.2))
# sbarra
box('barrier_post', (0.1, 0.42, 0.1), (0.62, 1.11, -2.15), M_CAB, bevel=0.01)
arm = box('barrier_arm', (1.5, 0.05, 0.05), (0.62 + 0.75 * math.cos(0.32), 1.3 + 0.75 * math.sin(0.32), -2.15), mat('barrier', '#e9e8e2', 0.5), bevel=0.006)
arm.rotation_euler = (0, -0.32, 0); bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
# camion per il trasporto rifiuti
TX, TZ = -1.25, -1.55
box('truck_body', (1.15, 0.46, 0.46), (TX - 0.12, 0.9 + 0.12 + 0.23 + 0.06, TZ), M_TRUCK, bevel=0.03)
box('truck_cab', (0.42, 0.42, 0.44), (TX + 0.68, 0.9 + 0.12 + 0.21 + 0.04, TZ), M_CAB, bevel=0.03)
box('truck_glass', (0.02, 0.17, 0.36), (TX + 0.9, 0.9 + 0.12 + 0.32, TZ), M_GLASS, bevel=0.005)
box('truck_chassis', (1.7, 0.06, 0.36), (TX + 0.1, 0.9 + 0.12, TZ), M_BLACK)
for wx in (-0.55, -0.25, 0.62):
    for wz in (-0.2, 0.2):
        cyl(f'wheel_{wx}_{wz}', 0.1, 0.08, (TX + wx, 0.9 + 0.1, TZ + wz), M_TYRE, axis='z', bevel=0.01)

# panca
box('bench_top', (2.2, 0.08, 0.55), (-0.6, 0.46, 2.1), M_BLACK, bevel=0.01)
box('bench_leg_a', (0.08, 0.42, 0.5), (-1.55, 0.21, 2.1), M_BLACK)
box('bench_leg_b', (0.08, 0.42, 0.5), (0.35, 0.21, 2.1), M_BLACK)
# leggio con didascalia del Kiosk
box('lectern', (0.08, 0.9, 0.08), (1.55, 0.45, -0.36), M_BLACK)
label('kiosk', (1.55, 0.98, -0.28), rot_y=-0.35)

SHELL_NAMES = ('floor', 'ceiling', 'wall_', 'corr_', 'skirt_', 'walltext', 'sign')
SHELL = [o for o in STATIC if o.name.startswith(SHELL_NAMES)]
PROPS = [o for o in STATIC if o not in SHELL]
print(f'[sala] {len(STATIC)} oggetti statici: {len(SHELL)} stanza, {len(PROPS)} oggetti')

# ---------------------------------------------------------------- camera di controllo
cam_d = bpy.data.cameras.new('cam'); cam_d.lens_unit = 'FOV'; cam_d.angle = math.radians(62)
cam = bpy.data.objects.new('cam', cam_d); bpy.context.collection.objects.link(cam); scene.camera = cam
cam.location = B(-2.6, 1.7, 6.0)
look = B(1.6, 1.35, -3.2) - cam.location
cam.rotation_euler = look.to_track_quat('-Z', 'Y').to_euler()

if PREVIEW:
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.render.filepath = os.path.join(OUT_RENDERS, 'preview.png')
    t = time.time(); bpy.ops.render.render(write_still=True)
    print(f'[sala] preview in {time.time() - t:.0f}s')

# ---------------------------------------------------------------- lightmap
def bake_group(objs, tag):
    """Lightmap dedicata a un gruppo di oggetti: UV 'Lightmap', bake, salvataggio grezzo."""
    import numpy as np
    for o in objs:
        uvs = o.data.uv_layers
        if 'UVMap' not in uvs: uvs.new(name='UVMap')
        uvs.active = uvs.new(name='Lightmap')
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin=0.003)
    bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(f'lightmap_{tag}', LM_SIZE, LM_SIZE, float_buffer=True)
    for m in bpy.data.materials:
        n = m.node_tree.nodes.get('BAKE') or m.node_tree.nodes.new('ShaderNodeTexImage')
        n.name = 'BAKE'; n.image = img; m.node_tree.nodes.active = n
    t = time.time()
    bpy.ops.object.bake(type='DIFFUSE')
    print(f'[sala] bake {tag}: {LM_SIZE}px / {SAMPLES} campioni in {time.time() - t:.0f}s')
    px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4)
    print(f'[sala] {tag} luce p99 / media:', float(np.percentile(px[:, :3], 99)), float(px[:, :3].mean()))
    lin = np.clip(px[:, :3] / LM_SCALE, 0, 1)
    px[:, :3] = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)
    px[:, 3] = 1.0
    out = bpy.data.images.new(f'lightmap_{tag}_srgb', LM_SIZE, LM_SIZE, float_buffer=False)
    out.pixels = px.ravel().tolist()
    out.filepath_raw = os.path.join(OUT_RENDERS, f'light-{tag}-raw.png'); out.file_format = 'PNG'; out.save()

if BAKE:
    scene.cycles.bake_type = 'DIFFUSE'
    scene.render.bake.use_pass_direct = True
    scene.render.bake.use_pass_indirect = True
    scene.render.bake.use_pass_color = False
    scene.render.bake.margin = 8
    scene.cycles.samples = SAMPLES
    bake_group(SHELL, 'shell')
    bake_group(PROPS, 'props')
    for m in bpy.data.materials:
        n = m.node_tree.nodes.get('BAKE')
        if n: m.node_tree.nodes.remove(n)
    for o in STATIC:
        o.data.uv_layers.active = o.data.uv_layers['UVMap']
        o.data.uv_layers['UVMap'].active_render = True
    bpy.ops.object.select_all(action='DESELECT')
    for o in STATIC: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT_MODELS, 'sala-progetti.glb'), export_format='GLB',
                              use_selection=True, export_lights=False, export_cameras=False,
                              export_texcoords=True, export_normals=True, export_apply=True,
                              export_image_format='WEBP')
    print('[sala] esportato', OUT_MODELS)

if ENV:
    # foto a 360° della sala dal centro, per i riflessi nel browser (HDR)
    pano = bpy.data.cameras.new('pano'); pano.type = 'PANO'
    try:
        pano.panorama_type = 'EQUIRECTANGULAR'
    except AttributeError:
        pano.cycles.panorama_type = 'EQUIRECTANGULAR'
    po = bpy.data.objects.new('pano', pano); bpy.context.collection.objects.link(po)
    po.location = B(0.0, 1.6, 0.6)
    po.rotation_euler = (math.pi / 2, 0, -math.pi / 2)  # guarda lungo -Z three = +Y Blender
    scene.camera = po
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 1024, 512, 100
    scene.cycles.samples = 96; scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'Standard'; scene.view_settings.look = 'None'
    scene.render.image_settings.file_format = 'HDR'
    scene.render.filepath = os.path.join(OUT_MODELS, 'sala-progetti-env.hdr')
    t = time.time(); bpy.ops.render.render(write_still=True)
    print(f'[sala] panorama in {time.time() - t:.0f}s')
