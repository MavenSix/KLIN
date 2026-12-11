# first look: raw materials from the glTF import, studio lights, hero camera
import bpy, sys, os
sys.path.insert(0, os.path.expanduser('~/kiln-blender'))
import kiln_lib as K
from mathutils import Vector
scene = bpy.context.scene
K.setup_render(scene, 1280, 720, samples=48)
K.set_pose(100, 0)
K.clear_lights()
# world: near black
w = bpy.data.worlds.new('W') if not bpy.data.worlds else bpy.data.worlds[0]
scene.world = w; w.use_nodes = True
bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.012, 0.005, 0.002, 1); bg.inputs['Strength'].default_value = 1.0
f = K.make_floor(scene)
mat = bpy.data.materials.new('floor'); mat.use_nodes = True
b = mat.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.02, 0.01, 0.006, 1); b.inputs['Roughness'].default_value = 0.3
f.data.materials.append(mat)
K.add_area(scene, 'Key', Vector((-0.55, -0.45, 0.6)), Vector((0, 0, 0.06)), 0.6, 0.45, 120, (1.0, 0.93, 0.85), False)
K.add_area(scene, 'RimL', Vector((-0.5, 0.45, 0.25)), Vector((0, 0, 0.08)), 0.1, 0.6, 60, (0.8, 0.85, 1.0), False)
K.add_area(scene, 'RimR', Vector((0.6, 0.3, 0.2)), Vector((0, 0, 0.08)), 0.1, 0.6, 80, (1.0, 0.5, 0.2), False)
cam = K.aim_camera(scene, (-34, 38, 62), (-1, 6, 1), lens=50, fstop=0, shift=(-0.2, 0))
out = os.path.expanduser('~/kiln-blender/v1_hero.png')
K.timing_render(scene, out)
