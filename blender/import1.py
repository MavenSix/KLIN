# usage: Blender -b --factory-startup -P import1.py
import bpy, os, math
from mathutils import Vector
H = os.path.expanduser('~/kiln-blender')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(H, 'kiln.glb'))
roots = [o for o in bpy.data.objects if o.parent is None]
print('ROOTS', [(o.name, o.type, tuple(round(v,4) for v in o.scale), tuple(round(v,4) for v in o.rotation_euler)) for o in roots])
kiln = bpy.data.objects.get('kiln')
print('kiln found', bool(kiln), kiln.type if kiln else None)
# bounding box of all meshes in world space
mn = Vector((1e9,)*3); mx = Vector((-1e9,)*3); n=0
for o in bpy.data.objects:
    if o.type == 'MESH':
        n+=1
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn = Vector((min(mn[i], w[i]) for i in range(3))); mx = Vector((max(mx[i], w[i]) for i in range(3)))
print('MESHES', n, 'BBOX', [round(v,4) for v in mn], [round(v,4) for v in mx])
print('MATERIALS', sorted(m.name for m in bpy.data.materials))
print('IMAGES', [(i.name, i.size[0], i.size[1]) for i in bpy.data.images])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(H, 'kiln_raw.blend'))
print('SAVED')
