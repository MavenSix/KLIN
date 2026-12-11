import bpy, sys, os, time
sys.path.insert(0, os.path.expanduser('~/kiln-blender'))
import importlib, kiln_lib as K, kiln_scene as S
t0 = time.time()
scene = bpy.context.scene
# parity check of set_pose against the glTF import (open 100, explode 0)
names = ['base','chassis','bay','mainboard','shield','deck','keyboard','hinge','lid','lid shell','display board','backlight','lcd','glass','bezel']
before = {n: bpy.data.objects[n].matrix_world.copy() for n in names}
K.set_pose(100, 0)
worst = 0.0
for n in names:
    d = max(abs(a - b) for ra, rb in zip(before[n], bpy.data.objects[n].matrix_world) for a, b in zip(ra, rb))
    worst = max(worst, d)
    if d > 1e-5: print('[kiln] POSE DIFF', n, d)
print('[kiln] pose parity worst abs diff (m):', worst)
K.set_pose(60, 0.5)
print('[kiln] perturb check lid z diff (m):', max(abs(a-b) for ra, rb in zip(before['lid'], bpy.data.objects['lid'].matrix_world) for a, b in zip(ra, rb)))
K.set_pose(100, 0)
K.setup_render(scene, 960, 540, samples=64)
print('[kiln] view', scene.view_settings.view_transform, '| look', scene.view_settings.look, '| looks', [i.identifier for i in scene.view_settings.bl_rna.properties['look'].enum_items])
scene.render.use_persistent_data = True
S.build_materials()
S.build_stage(scene)
S.plasma_light(scene)
S.apply_state(scene, S.CAMS['hero'])
print('[kiln] scene built in %.1fs' % (time.time() - t0))
bpy.ops.wm.save_as_mainfile(filepath=os.path.expanduser('~/kiln-blender/kiln_scene.blend'))
# warm-up (kernel + BVH) then timed render
scene.render.resolution_x = 160; scene.render.resolution_y = 90; scene.cycles.samples = 4
K.timing_render(scene, os.path.expanduser('~/kiln-blender/v2_warm.png'))
scene.render.resolution_x = 960; scene.render.resolution_y = 540; scene.cycles.samples = 64
K.timing_render(scene, os.path.expanduser('~/kiln-blender/v2_hero.png'))
print('[kiln] done total %.1fs' % (time.time() - t0))
