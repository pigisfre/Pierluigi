"""Denoise di una lightmap con OpenImageDenoise (compositor di Blender).
Uso: blender -b --factory-startup -P denoise_lightmap.py -- <input> <output>"""
import bpy, sys, os
inp, out = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
img = bpy.data.images.load(inp)
w, h = img.size
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
scene.collection.objects.link(cam); scene.camera = cam
scene.render.engine = 'CYCLES'; scene.cycles.samples = 1; scene.cycles.use_denoising = False
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = w, h, 100
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_depth = '8'
scene.use_nodes = True
nt = scene.node_tree
for n in list(nt.nodes): nt.nodes.remove(n)
a = nt.nodes.new('CompositorNodeImage'); a.image = img
d = nt.nodes.new('CompositorNodeDenoise'); d.use_hdr = False; d.prefilter = 'NONE'
c = nt.nodes.new('CompositorNodeComposite')
nt.links.new(a.outputs['Image'], d.inputs['Image']); nt.links.new(d.outputs['Image'], c.inputs['Image'])
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print('[denoise] ok', w, h, '->', out)
