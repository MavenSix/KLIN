import bpy, collections, math
H = {}
for ob in bpy.data.objects:
    if ob.type != 'MESH': continue
    for s in ob.material_slots:
        if s.material:
            H.setdefault(s.material.name, []).append(ob)
def chain(o):
    n=[]; 
    while o is not None:
        n.append(o.name); o=o.parent
    return '/'.join(reversed(n))
for mn, obs in sorted(H.items()):
    m = bpy.data.materials[mn]
    tr = [n.bl_idname.replace('ShaderNode','') for n in m.node_tree.nodes] if m.node_tree else []
    inp = m.node_tree.nodes.get('Principled BSDF')
    info = ''
    if inp:
        def g(k):
            try: return inp.inputs[k].default_value
            except Exception: return None
        c = g('Base Color'); 
        info = 'base=%s rough=%s metal=%s emis=%s estr=%s alpha=%s' % (tuple(round(x,3) for x in c) if c is not None else None, round(g('Roughness'),2), round(g('Metallic'),2), tuple(round(x,3) for x in g('Emission Color')) if g('Emission Color') is not None else None, g('Emission Strength'), g('Alpha'))
    try: rm = m.surface_render_method
    except Exception: rm = '?'
    print('MAT', mn, 'users', len(obs), 'render', rm, 'nodes', tr, info)
    # first 2 object chains + bbox size (local cm)
    for o in obs[:2]:
        d = o.dimensions
        print('   ', chain(o), 'dim(m)=(%.4f,%.4f,%.4f)' % (d.x, d.y, d.z), 'verts', len(o.data.vertices))
# layer object world locations at default
for n in ('kiln','base','chassis','bay','mainboard','shield','deck','keyboard','hinge','lid','lid shell','display board','backlight','lcd','glass','bezel'):
    o = bpy.data.objects.get(n)
    print('OBJ', n, o.type if o else None, tuple(round(x,4) for x in o.matrix_world.translation) if o else None, 'rot', tuple(round(math.degrees(a),1) for a in o.rotation_euler) if o else None)
print('SCENE', bpy.context.scene.render.engine, bpy.context.scene.unit_settings.system)
