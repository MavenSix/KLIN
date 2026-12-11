# KILN FC-1 in Blender: render setup, pose, camera, lights, floor. Units: metres in the world, centimetres inside the 'kiln' empty (scale 0.01).
import bpy, os, math, sys, json
from mathutils import Vector, Euler, Matrix

H = os.path.expanduser('~/kiln-blender')
CM = 0.01

def log(*a):
    print('[kiln]', *a, flush=True)

def three_to_world(p):
    """three.js centimetre point (x up-axis y, z toward viewer) to Blender metres."""
    return Vector((p[0] * CM, -p[2] * CM, p[1] * CM))

# ---------------------------------------------------------------- render
def setup_render(scene, w=1920, h=1080, samples=128, denoise=True, adaptive=0.015):
    scene.render.engine = 'CYCLES'
    cp = bpy.context.preferences.addons['cycles'].preferences
    cp.compute_device_type = 'METAL'
    cp.refresh_devices()
    for d in cp.devices:
        d.use = (d.type == 'METAL')
    c = scene.cycles
    c.device = 'GPU'
    c.samples = samples
    c.use_adaptive_sampling = True
    c.adaptive_threshold = adaptive
    c.use_denoising = denoise
    try:
        c.denoiser = 'OPENIMAGEDENOISE'
        c.denoising_use_gpu = True
    except Exception as e:
        log('denoiser setup', e)
    c.max_bounces = 10; c.diffuse_bounces = 3; c.glossy_bounces = 6; c.transmission_bounces = 8; c.transparent_max_bounces = 8
    c.sample_clamp_indirect = 8.0; c.sample_clamp_direct = 0.0
    c.caustics_reflective = False; c.caustics_refractive = False
    c.blur_glossy = 0.3
    scene.render.resolution_x = w; scene.render.resolution_y = h; scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_depth = '16'
    scene.render.use_motion_blur = False
    scene.cycles.film_exposure = 1.0
    vs = scene.view_settings
    vs.view_transform = 'AgX'
    looks = [i.identifier for i in vs.bl_rna.properties['look'].enum_items]
    for cand in ('AgX - Punchy', 'Punchy', 'AgX - Medium High Contrast', 'Medium High Contrast'):
        if cand in looks:
            vs.look = cand; break
    vs.exposure = 0.0; vs.gamma = 1.0
    scene.display_settings.display_device = 'sRGB'

# ---------------------------------------------------------------- pose (mirrors setPose in laptop.js)
LAYERS = {'chassis': (0, 0), 'bay': (0.4, 3.4), 'mainboard': (1.7, 6.2), 'shield': (2.1, 8.4), 'deck': (2.3, 10.6), 'keyboard': (2.3, 12.6)}
LID_LAYERS = {'lid shell': (-0.65, 0), 'display board': (0.25, 1.6), 'backlight': (0.55, 3.4), 'lcd': (0.85, 5.2), 'glass': (1.05, 7.0), 'bezel': (1.0, 9.2)}
HINGE = (0.0, 3.3, -9.0)

def smooth(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)

def lerp(a, b, t):
    return a + (b - a) * t

def _obj(name):
    o = bpy.data.objects.get(name)
    if o is None:
        raise KeyError('missing object ' + name)
    o.rotation_mode = 'XYZ'
    return o

def set_pose(open_deg=100.0, explode=0.0):
    e = explode
    for n, (rest, gap) in LAYERS.items():
        _obj(n).location = Vector((0, 0, rest + e * gap))
    for n, (rest, gap) in LID_LAYERS.items():
        _obj(n).location = Vector((0, -(rest + e * gap), 0))
    hinge_y = HINGE[1] - 2.3 + (2.3 + e * LAYERS['keyboard'][1]) + e * 4.2
    open_rot = -(open_deg - 90.0) * math.pi / 180.0
    rot_x = lerp(open_rot, -math.pi / 2, smooth(e))
    hz = lerp(HINGE[2], 9.2, smooth(e))
    hinge, lid = _obj('hinge'), _obj('lid')
    hinge.rotation_euler = Euler((0, 0, 0))
    hinge.location = Vector((0, -hz, hinge_y))
    lid.rotation_euler = Euler((rot_x, 0, 0))
    lid.location = Vector((0, -hz, hinge_y + lerp(0, 1.8, smooth(e))))
    bpy.context.view_layer.update()

def layer_world_center(name):
    """world position (metres) of a layer group origin"""
    o = _obj(name)
    return o.matrix_world.translation.copy()

# ---------------------------------------------------------------- camera and lights
def ensure_camera(scene):
    cam = bpy.data.objects.get('KilnCam')
    if cam is None:
        cd = bpy.data.cameras.new('KilnCam')
        cam = bpy.data.objects.new('KilnCam', cd)
        scene.collection.objects.link(cam)
    scene.camera = cam
    tgt = bpy.data.objects.get('KilnFocus')
    if tgt is None:
        tgt = bpy.data.objects.new('KilnFocus', None)
        tgt.empty_display_type = 'PLAIN_AXES'; tgt.empty_display_size = 0.01
        scene.collection.objects.link(tgt)
    if not [c for c in cam.constraints if c.type == 'TRACK_TO']:
        con = cam.constraints.new('TRACK_TO'); con.target = tgt; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'
    return cam, tgt

def aim_camera(scene, cam_three, target_three, lens=55.0, fstop=4.0, shift=(0.0, 0.0), roll=0.0):
    cam, tgt = ensure_camera(scene)
    cam.location = three_to_world(cam_three)
    tgt.location = three_to_world(target_three)
    cd = cam.data
    cd.lens = lens; cd.sensor_width = 36.0; cd.sensor_fit = 'HORIZONTAL'
    cd.shift_x, cd.shift_y = shift
    cd.dof.use_dof = fstop > 0
    cd.dof.focus_object = tgt
    cd.dof.aperture_fstop = fstop if fstop > 0 else 8.0
    cd.clip_start = 0.01; cd.clip_end = 20.0
    bpy.context.view_layer.update()
    return cam

def add_area(scene, name, loc_w, target_w, sx, sy, power, color=(1, 1, 1), visible_camera=False, shape='RECTANGLE'):
    ld = bpy.data.lights.get(name) or bpy.data.lights.new(name, 'AREA')
    ld.shape = shape; ld.size = sx; ld.size_y = sy
    ld.energy = power; ld.color = color
    ob = bpy.data.objects.get(name)
    if ob is None:
        ob = bpy.data.objects.new(name, ld); scene.collection.objects.link(ob)
    ob.location = loc_w
    d = (Vector(target_w) - Vector(loc_w))
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    ob.visible_camera = visible_camera
    try:
        ld.cycles.is_portal = False
    except Exception:
        pass
    return ob

def make_floor(scene):
    if bpy.data.objects.get('Floor'):
        return bpy.data.objects['Floor']
    bpy.ops.mesh.primitive_plane_add(size=6.0, location=(0, 0, 0))
    f = bpy.context.active_object; f.name = 'Floor'
    return f

def clear_lights():
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT':
            bpy.data.objects.remove(o, do_unlink=True)

def timing_render(scene, path):
    import time
    scene.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    dt = time.time() - t
    log('render seconds %.1f -> %s' % (dt, path))
    return dt
