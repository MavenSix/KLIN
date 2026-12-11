# KILN FC-1: materials, lights, floor, chapter cameras. Run inside Blender (background or GUI).
# World units are metres. Meshes live in centimetres under the 0.01-scaled 'kiln' empty, so 'Object' texture
# coordinates are in cm (noise scale 1 = one feature per cm).
import bpy, os, sys, math, time
from mathutils import Vector, Euler
sys.path.insert(0, os.path.expanduser('~/kiln-blender'))
import kiln_lib as K

HOME = os.path.expanduser('~/kiln-blender')

# ------------------------------------------------------------------ node helpers
class MB:
    def __init__(self, mat):
        self.mat = mat
        self.nt = mat.node_tree
        self.nt.nodes.clear()
        self.n = self.nt.nodes
        self.l = self.nt.links
        self.out = self.n.new('ShaderNodeOutputMaterial')
        self._x = -200
    def node(self, kind, **props):
        nd = self.n.new(kind)
        for k, v in props.items():
            setattr(nd, k, v)
        return nd
    def link(self, a, b):
        self.l.new(a, b)
    def put(self, sock, val):
        """val: socket -> link, number/tuple -> default_value"""
        if hasattr(val, 'node'):
            self.l.new(val, sock)
        else:
            sock.default_value = val
    def principled(self, **kw):
        b = self.node('ShaderNodeBsdfPrincipled')
        for k, v in kw.items():
            name = k.replace('_', ' ')
            if name not in b.inputs:
                print('[kiln] WARN principled has no input', name); continue
            self.put(b.inputs[name], v)
        return b
    def finish(self, shader):
        self.link(shader, self.out.inputs['Surface'])

def mix_rgb(mb, fac, a, b):
    m = mb.node('ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    assert m.inputs[6].name == 'A' and m.inputs[6].type == 'RGBA' and m.outputs[2].type == 'RGBA'
    mb.put(m.inputs[0], fac)
    mb.put(m.inputs[6], a)
    mb.put(m.inputs[7], b)
    return m.outputs[2]

def rgb(mb, c):
    n = mb.node('ShaderNodeRGB')
    n.outputs[0].default_value = (c[0], c[1], c[2], 1.0)
    return n.outputs[0]

def math_(mb, op, a, b=None, clamp=False):
    m = mb.node('ShaderNodeMath', operation=op, use_clamp=clamp)
    mb.put(m.inputs[0], a)
    if b is not None:
        mb.put(m.inputs[1], b)
    return m.outputs['Value']

def map_range(mb, val, fmin, fmax, tmin, tmax, clamp=True):
    m = mb.node('ShaderNodeMapRange', clamp=clamp)
    mb.put(m.inputs['Value'], val)
    m.inputs['From Min'].default_value = fmin; m.inputs['From Max'].default_value = fmax
    m.inputs['To Min'].default_value = tmin; m.inputs['To Max'].default_value = tmax
    return m.outputs['Result']

def objcoord(mb):
    return mb.node('ShaderNodeTexCoord').outputs['Object']

def noise(mb, scale, detail=4.0, rough=0.55, vec=None, stretch=None, distortion=0.0):
    v = vec if vec is not None else objcoord(mb)
    if stretch is not None:
        mp = mb.node('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = stretch
        mb.link(v, mp.inputs['Vector']); v = mp.outputs['Vector']
    nz = mb.node('ShaderNodeTexNoise', noise_dimensions='3D')
    mb.link(v, nz.inputs['Vector'])
    nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = detail
    nz.inputs['Roughness'].default_value = rough; nz.inputs['Distortion'].default_value = distortion
    return nz.outputs['Fac']

def edge_mask(mb, radius, lo=0.012, hi=0.2):
    """Geometry-driven edge mask from the bevel normal. Returns (mask 0..1, bevel normal)."""
    bev = mb.node('ShaderNodeBevel', samples=5)
    bev.inputs['Radius'].default_value = radius
    geo = mb.node('ShaderNodeNewGeometry')
    dot = mb.node('ShaderNodeVectorMath', operation='DOT_PRODUCT')
    mb.link(bev.outputs['Normal'], dot.inputs[0]); mb.link(geo.outputs['Normal'], dot.inputs[1])
    inv = math_(mb, 'SUBTRACT', 1.0, dot.outputs['Value'])
    return map_range(mb, inv, lo, hi, 0.0, 1.0), bev.outputs['Normal']

def ao_mask(mb, dist=0.006, samples=4):
    ao = mb.node('ShaderNodeAmbientOcclusion', samples=samples, inside=False, only_local=False)
    ao.inputs['Distance'].default_value = dist
    return ao.outputs['AO']

def bump(mb, height, strength, normal_in=None, dist=0.0004):
    b = mb.node('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist
    mb.put(b.inputs['Height'], height)
    if normal_in is not None:
        mb.link(normal_in, b.inputs['Normal'])
    return b.outputs['Normal']

def load_img(name, srgb=True):
    p = os.path.join(HOME, name)
    im = bpy.data.images.get(name) or bpy.data.images.load(p)
    im.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    return im

def old_image(mat):
    for nd in mat.node_tree.nodes:
        if nd.bl_idname == 'ShaderNodeTexImage' and nd.image:
            return nd.image
    return None

# ------------------------------------------------------------------ material recipes
BEV = 0.0011   # world metres (1.1 mm)

# lighting and grade, overridable from a job: S.P.update(key=30)
P = dict(key=32.0, top=4.0, rimR=5.0, rimL=6.0, fill=1.2, glow=14.0, world=0.08,
         view='AgX', exposure=-0.1, floor_rough=(0.16, 0.34), floor_pool=(0.010, 0.004, 0.0015), floor_dark=(0.002, 0.001, 0.0005), floor_spec=0.22, floor_reach=0.4)

def set_view(scene):
    vs = scene.view_settings
    vs.view_transform = P['view']
    vs.exposure = P['exposure']

def plastic(mat, base, rough, wear, grain=120.0, grain_amt=0.25, rough_var=0.12, ao_k=0.45, wear_k=0.85, edge_r=BEV, coat=0.0, spec=0.5):
    mb = MB(mat)
    edge, bn = edge_mask(mb, edge_r)
    ao_f = map_range(mb, ao_mask(mb), 0.15, 1.0, 1.0 - ao_k, 1.0)
    mott = noise(mb, 0.35, 3.0, 0.6)                       # large smudge field
    fine = noise(mb, grain, 2.0, 0.5)                      # moulded stipple
    tint = map_range(mb, mott, 0.30, 0.70, 0.84, 1.08)
    shade = mb.node('ShaderNodeVectorMath', operation='SCALE')
    mb.link(rgb(mb, base), shade.inputs[0])
    mb.put(shade.inputs['Scale'], math_(mb, 'MULTIPLY', tint, ao_f))
    col = mix_rgb(mb, math_(mb, 'MULTIPLY', edge, wear_k), shade.outputs['Vector'], rgb(mb, wear))
    r_noise = map_range(mb, mott, 0.3, 0.7, rough - rough_var, rough + rough_var)
    rough_f = math_(mb, 'SUBTRACT', r_noise, math_(mb, 'MULTIPLY', edge, 0.12))   # worn edges polish up
    nrm = bump(mb, fine, grain_amt, bn, dist=0.0002)
    nrm = bump(mb, mott, 0.12, nrm, dist=0.0006)
    b = mb.principled(Base_Color=col, Roughness=rough_f, Normal=nrm, Coat_Weight=coat, Specular_IOR_Level=spec)
    mb.finish(b.outputs['BSDF'])

def rubber(mat, base=(0.006, 0.005, 0.005)):
    mb = MB(mat)
    edge, bn = edge_mask(mb, BEV)
    fine = noise(mb, 90.0, 3.0, 0.6)
    mott = noise(mb, 0.5, 3.0, 0.6)
    nrm = bump(mb, fine, 0.35, bn, dist=0.0003)
    r = map_range(mb, mott, 0.3, 0.7, 0.8, 0.95)
    col = mix_rgb(mb, math_(mb, 'MULTIPLY', edge, 0.6), (base[0], base[1], base[2], 1), (0.03, 0.027, 0.025, 1))
    b = mb.principled(Base_Color=col, Roughness=r, Normal=nrm, Specular_IOR_Level=0.35)
    mb.finish(b.outputs['BSDF'])

def metal(mat, base, rough, brushed=True, streak=(2.0, 90.0, 2.0), rough_var=0.08, grime=0.5, gold=False):
    mb = MB(mat)
    edge, bn = edge_mask(mb, BEV)
    ao = ao_mask(mb)
    ao_f = map_range(mb, ao, 0.1, 1.0, 1.0 - grime, 1.0)
    mott = noise(mb, 0.6, 3.0, 0.6)
    if brushed:
        st = noise(mb, 22.0, 4.0, 0.65, stretch=streak)
    else:
        st = noise(mb, 60.0, 3.0, 0.5)
    nrm = bump(mb, st, 0.18 if brushed else 0.06, bn, dist=0.0003)
    r = map_range(mb, st, 0.3, 0.7, rough - rough_var, rough + rough_var)
    r = math_(mb, 'MULTIPLY', r, map_range(mb, mott, 0.3, 0.7, 0.9, 1.35))
    mul = mb.node('ShaderNodeVectorMath', operation='SCALE'); mb.link(rgb(mb, base), mul.inputs[0]); mb.put(mul.inputs['Scale'], ao_f)
    col2 = mix_rgb(mb, math_(mb, 'MULTIPLY', edge, 0.5), mul.outputs['Vector'], (min(1.0, base[0] * 1.5), min(1.0, base[1] * 1.5), min(1.0, base[2] * 1.5), 1))
    b = mb.principled(Base_Color=col2, Metallic=1.0, Roughness=r, Normal=nrm)
    mb.finish(b.outputs['BSDF'])

def glass_dark(mat, thin_film=True):
    mb = MB(mat)
    b = mb.principled(Base_Color=(0.002, 0.002, 0.003, 1), Metallic=0.0, Roughness=0.025, Coat_Weight=1.0, Coat_Roughness=0.01, Specular_IOR_Level=0.9)
    if thin_film:
        for k, v in (('Thin Film Thickness', 360.0), ('Thin Film IOR', 1.38)):
            if k in b.inputs:
                b.inputs[k].default_value = v
    mb.finish(b.outputs['BSDF'])

def accent_plastic(mat, base, emission=0.0, rough=0.4):
    mb = MB(mat)
    edge, bn = edge_mask(mb, BEV)
    fine = noise(mb, 100.0, 2.0, 0.5)
    nrm = bump(mb, fine, 0.2, bn, dist=0.0002)
    col = mix_rgb(mb, math_(mb, 'MULTIPLY', edge, 0.5), (base[0], base[1], base[2], 1), (min(1, base[0] * 1.25 + 0.04), min(1, base[1] * 1.25 + 0.03), min(1, base[2] * 1.25 + 0.02), 1))
    kw = dict(Base_Color=col, Roughness=rough, Normal=nrm, Specular_IOR_Level=0.5)
    if emission > 0:
        kw.update(Emission_Color=(base[0], base[1], base[2], 1), Emission_Strength=emission)
    b = mb.principled(**kw)
    mb.finish(b.outputs['BSDF'])

def image_decal(mat, rough=0.5, emission=0.0):
    im = old_image(mat)
    mb = MB(mat)
    tx = mb.node('ShaderNodeTexImage', image=im, interpolation='Cubic', extension='EXTEND')
    b = mb.principled(Base_Color=tx.outputs['Color'], Alpha=tx.outputs['Alpha'], Roughness=rough, Specular_IOR_Level=0.4)
    if emission > 0:
        mb.link(tx.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emission
    mb.finish(b.outputs['BSDF'])

def image_surface(mat, rough=0.45, coat=0.0, bump_h=0.0, srgb=True):
    im = old_image(mat)
    mb = MB(mat)
    edge, bn = edge_mask(mb, BEV)
    tx = mb.node('ShaderNodeTexImage', image=im, interpolation='Cubic')
    fine = noise(mb, 60.0, 3.0, 0.5)
    nrm = bump(mb, fine, 0.1, bn, dist=0.0002)
    if bump_h > 0:
        nrm = bump(mb, tx.outputs['Color'], bump_h, nrm, dist=0.0004)
    b = mb.principled(Base_Color=tx.outputs['Color'], Roughness=rough, Coat_Weight=coat, Normal=nrm)
    mb.finish(b.outputs['BSDF'])

def plasma_screen(mat, ground_img, lit_img, glow=1.1, lit=10.0):
    mb = MB(mat)
    uv = mb.node('ShaderNodeTexCoord').outputs['UV']
    flip = mb.node('ShaderNodeMapping')
    flip.inputs['Location'].default_value = (0.0, 1.0, 0.0); flip.inputs['Scale'].default_value = (1.0, -1.0, 1.0)
    mb.link(uv, flip.inputs['Vector'])
    g = mb.node('ShaderNodeTexImage', image=ground_img, interpolation='Linear', extension='EXTEND')
    lt = mb.node('ShaderNodeTexImage', image=lit_img, interpolation='Linear', extension='EXTEND')
    mb.link(flip.outputs['Vector'], g.inputs['Vector']); mb.link(flip.outputs['Vector'], lt.inputs['Vector'])
    e1 = mb.node('ShaderNodeEmission'); mb.link(g.outputs['Color'], e1.inputs['Color']); e1.inputs['Strength'].default_value = glow
    e2 = mb.node('ShaderNodeEmission'); mb.link(lt.outputs['Color'], e2.inputs['Color']); e2.inputs['Strength'].default_value = lit
    gl = mb.principled(Base_Color=(0.0, 0.0, 0.0, 1), Roughness=0.06, Coat_Weight=0.4, Coat_Roughness=0.03, Specular_IOR_Level=0.8)
    a1 = mb.node('ShaderNodeAddShader'); mb.link(e1.outputs['Emission'], a1.inputs[0]); mb.link(e2.outputs['Emission'], a1.inputs[1])
    a2 = mb.node('ShaderNodeAddShader'); mb.link(a1.outputs['Shader'], a2.inputs[0]); mb.link(gl.outputs['BSDF'], a2.inputs[1])
    mb.finish(a2.outputs['Shader'])

def build_materials():
    ground = load_img('screen_ground.png'); lit = load_img('screen_lit.png')
    M = bpy.data.materials
    plastic(M['putty'], (0.584, 0.527, 0.418), 0.55, (0.66, 0.60, 0.50), wear_k=0.6)
    plastic(M['puttyShade'], (0.456, 0.402, 0.309), 0.62, (0.55, 0.49, 0.39), wear_k=0.6)
    plastic(M['dark'], (0.011, 0.009, 0.007), 0.74, (0.10, 0.085, 0.07), grain_amt=0.3, spec=0.3)
    plastic(M['graphite'], (0.024, 0.019, 0.014), 0.48, (0.13, 0.11, 0.09))
    plastic(M['key'], (0.017, 0.013, 0.010), 0.5, (0.11, 0.095, 0.08), grain=200.0, grain_amt=0.3, rough_var=0.14, wear_k=0.7)
    rubber(M['rubber'])
    metal(M['metal'], (0.397, 0.392, 0.371), 0.34)
    metal(M['steel'], (0.109, 0.102, 0.091), 0.42, rough_var=0.1)
    metal(M['screw'], (0.159, 0.15, 0.133), 0.5, brushed=False, grime=0.6)
    metal(M['gold'], (0.578, 0.361, 0.068), 0.26, brushed=False, grime=0.3)
    metal(M['platter'], (0.35, 0.34, 0.32), 0.14, brushed=True, streak=(40.0, 40.0, 40.0), rough_var=0.05)
    accent_plastic(M['accent'], (0.947, 0.223, 0.068), 0.0, 0.42)
    accent_plastic(M['accentHot'], (1.0, 0.133, 0.0), emission=5.0, rough=0.4)
    glass_dark(M['glassDark'])
    plastic(M['chip'], (0.007, 0.006, 0.007), 0.42, (0.05, 0.045, 0.05), grain=150.0, grain_amt=0.15)
    plastic(M['lcd'], (0.27, 0.287, 0.305), 0.2, (0.5, 0.52, 0.55), coat=0.5)
    plastic(M['sheet'], (0.624, 0.61, 0.571), 0.8, (0.7, 0.68, 0.64))
    accent_plastic(M['flex'], (0.694, 0.356, 0.042), 0.0, 0.35)
    image_surface(M['pcbA'], rough=0.33, coat=0.35, bump_h=0.2)
    image_surface(M['pcbB'], rough=0.33, coat=0.35, bump_h=0.2)
    image_surface(M['strap'], rough=0.85, bump_h=0.5)
    image_surface(M['label'], rough=0.42)
    for n in ('decal_badge', 'decal_battery', 'decal_fc', 'decal_hinge'):
        image_decal(M[n], rough=0.45)
    for n in ('decal_legends', 'decal_wordmark'):
        image_decal(M[n], rough=0.5)
    plasma_screen(M['screen'], ground, lit)

# ------------------------------------------------------------------ lights, floor, world
def build_stage(scene):
    K.clear_lights()
    for o in list(bpy.data.objects):
        if o.name in ('Floor',):
            bpy.data.objects.remove(o, do_unlink=True)
    # world: dark warm
    w = bpy.data.worlds[0] if bpy.data.worlds else bpy.data.worlds.new('World')
    scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.020, 0.009, 0.004, 1); bg.inputs['Strength'].default_value = P['world']
    # floor with radial falloff and a warm pool near the machine
    fl = K.make_floor(scene)
    fl.location = (0, 0, -0.0003)
    mat = bpy.data.materials.get('floor') or bpy.data.materials.new('floor')
    mat.use_nodes = True
    mb = MB(mat)
    tc = objcoord(mb)
    ln = mb.node('ShaderNodeVectorMath', operation='LENGTH'); mb.link(tc, ln.inputs[0])
    fall = map_range(mb, ln.outputs['Value'], 0.12, 1.5, 1.0, 0.0)          # floor object coords: plane size 6 => +-3 units
    pool = map_range(mb, ln.outputs['Value'], 0.05, 0.9, 1.0, 0.0)
    col = mix_rgb(mb, pool, rgb(mb, P['floor_dark']), rgb(mb, P['floor_pool']))
    mul = mb.node('ShaderNodeVectorMath', operation='SCALE'); mb.link(col, mul.inputs[0]); mb.put(mul.inputs['Scale'], math_(mb, 'MULTIPLY', fall, 1.0))
    fine = noise(mb, 4.0, 4.0, 0.6)
    spec = map_range(mb, ln.outputs['Value'], 0.10, P['floor_reach'], P['floor_spec'], 0.0)   # reflections fade with distance from the machine
    b = mb.principled(Base_Color=mul.outputs['Vector'], Roughness=map_range(mb, fine, 0.3, 0.7, P['floor_rough'][0], P['floor_rough'][1]), Specular_IOR_Level=spec)
    mb.finish(b.outputs['BSDF'])
    fl.data.materials.clear(); fl.data.materials.append(mat)
    fl.scale = (1, 1, 1)
    c = Vector((0, 0, 0.08))
    K.add_area(scene, 'Key', Vector((-0.80, -0.55, 0.85)), c, 0.9, 0.6, P['key'], (1.0, 0.93, 0.84))
    K.add_area(scene, 'Top', Vector((0.05, -0.1, 1.35)), c, 1.1, 1.1, P['top'], (1.0, 0.95, 0.9))
    K.add_area(scene, 'RimR', Vector((0.75, 0.30, 0.38)), c, 0.14, 0.9, P['rimR'], (1.0, 0.52, 0.22))
    K.add_area(scene, 'RimL', Vector((-0.65, 0.55, 0.32)), c, 0.14, 0.9, P['rimL'], (0.82, 0.88, 1.0))
    K.add_area(scene, 'Fill', Vector((0.45, -0.75, 0.22)), c, 0.7, 0.45, P['fill'], (1.0, 0.85, 0.7))
    machine_only(scene, ('Key', 'RimR', 'RimL', 'Fill'))

def plasma_light(scene, power=None):
    power = P['glow'] if power is None else power
    scr = bpy.data.objects['screen']
    ld = bpy.data.lights.get('PlasmaGlow') or bpy.data.lights.new('PlasmaGlow', 'AREA')
    ld.shape = 'RECTANGLE'; ld.size = 0.15; ld.size_y = 0.11; ld.energy = power; ld.color = (1.0, 0.42, 0.10); ld.spread = math.radians(120)
    ob = bpy.data.objects.get('PlasmaGlow') or bpy.data.objects.new('PlasmaGlow', ld)
    if ob.name not in scene.collection.objects:
        scene.collection.objects.link(ob)
    ob.parent = scr
    ob.matrix_parent_inverse.identity()
    ob.location = (0, -0.004 / 0.01, 0)  # local cm: 4 mm in front of the panel (local -y)
    ob.scale = (100.0, 100.0, 100.0)   # undo the 0.01 root scale so size values stay metres
    ob.rotation_euler = Euler((-math.pi / 2, 0, 0))
    ob.visible_camera = False
    return ob

def machine_only(scene, light_names):
    """Light linking: the named lights illuminate the machine meshes only (not the floor)."""
    coll = bpy.data.collections.get('LL_machine') or bpy.data.collections.new('LL_machine')
    have = set(o.name for o in coll.objects)
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name != 'Floor' and o.name not in have:
            coll.objects.link(o)
    for n in light_names:
        ob = bpy.data.objects.get(n)
        if ob is not None:
            ob.light_linking.receiver_collection = coll

# ------------------------------------------------------------------ chapter cameras (mirror CAMS in page.js)
CAMS = {
    'hero':   dict(open=106, explode=0, yaw=30, cam=(-34, 38, 62), target=(-1, 6, 1),   fov=30, shift=0.225, shiftY=0.0,   fstop=7.1),
    'screen': dict(open=100, explode=0, yaw=0,  cam=(0, 15, 46),   target=(0, 12, 0),   fov=30, shift=-0.2,  shiftY=0.0,   fstop=9.0),
    'keys':   dict(open=100, explode=0, yaw=-38, cam=(8, 36, 46),  target=(2, 4, -1),   fov=30, shift=0.3,   shiftY=0.0,   fstop=5.0),
    'tear0':  dict(open=100, explode=0, yaw=28, cam=(-30, 52, 74), target=(0, 10, 0),   fov=30, shift=0.2,   shiftY=0.0,   fstop=9.0),
    'tear1':  dict(open=100, explode=1, yaw=24, cam=(-24, 54, 92), target=(0, 15, 3),   fov=30, shift=0.2,   shiftY=0.0,   fstop=11.0),
    'rugged': dict(open=104, explode=0, yaw=34, cam=(-44, 24, 68), target=(-12, 3, 2),  fov=30, shift=-0.31,  shiftY=-0.09, fstop=7.1),
    'spec':   dict(open=100, explode=0, yaw=52, cam=(-34, 60, 56), target=(0, 4, 0),    fov=30, shift=0.22,  shiftY=0.0,   fstop=9.0),
}

def apply_state(scene, st, aspect=16 / 9):
    """st: dict with open, explode, yaw, cam, target, fov, shift, shiftY, fstop"""
    K.set_pose(st['open'], st['explode'])
    kiln = bpy.data.objects['kiln']
    kiln.rotation_mode = 'XYZ'
    kiln.rotation_euler = Euler((0, 0, math.radians(st['yaw'])))
    cam, tgt = K.ensure_camera(scene)
    cam.location = K.three_to_world(st['cam'])
    tgt.location = K.three_to_world(st['target'])
    cd = cam.data
    cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24.0; cd.sensor_width = 36.0
    cd.angle = math.radians(st['fov'])
    cd.shift_x = -st['shift']
    cd.shift_y = -st['shiftY'] / aspect
    cd.dof.use_dof = st.get('fstop', 0) > 0
    cd.dof.focus_object = tgt
    cd.dof.aperture_fstop = st.get('fstop', 8.0) or 8.0
    cd.clip_start = 0.02; cd.clip_end = 20.0
    bpy.context.view_layer.update()
