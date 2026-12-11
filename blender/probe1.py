import bpy, platform
print("blender", bpy.app.version_string)
print("engine", bpy.context.scene.render.engine)
print("objects", [o.name for o in bpy.data.objects])
print("file", repr(bpy.data.filepath))
print("units", bpy.context.scene.unit_settings.system, bpy.context.scene.unit_settings.scale_length)
