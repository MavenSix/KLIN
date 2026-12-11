import bpy, time
t=time.time()
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'
prefs.refresh_devices()
for d in prefs.devices:
    print("DEVICE", d.name, d.type, d.use)
print("probe seconds", round(time.time()-t,2))
