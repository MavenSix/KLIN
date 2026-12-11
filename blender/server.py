# Persistent render server. Start once: Blender -b kiln_raw.blend -P server.py
# Drop job scripts into ~/kiln-blender/jobs/*.py. Each runs in order, then is renamed *.done. Kernels, BVH and images stay hot.
import bpy, sys, os, time, glob, traceback, importlib
HOME = os.path.expanduser('~/kiln-blender')
sys.path.insert(0, HOME)
JOBS = os.path.join(HOME, 'jobs'); os.makedirs(JOBS, exist_ok=True)
import kiln_lib as K, kiln_scene as S
print('[srv] ready', flush=True)
G = {'bpy': bpy, 'K': K, 'S': S, 'os': os, 'time': time, 'importlib': importlib, 'HOME': HOME}
while True:
    for f in sorted(glob.glob(os.path.join(JOBS, '*.py'))):
        t = time.time(); print('[srv] job', os.path.basename(f), flush=True)
        try:
            importlib.reload(K); importlib.reload(S); G['K'] = K; G['S'] = S
            exec(compile(open(f).read(), f, 'exec'), G)
        except Exception:
            traceback.print_exc(); sys.stdout.flush(); sys.stderr.flush()
        os.rename(f, f + '.done')
        print('[srv] done %s %.1fs' % (os.path.basename(f), time.time() - t), flush=True)
    time.sleep(0.25)
