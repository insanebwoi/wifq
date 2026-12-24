# python3 look.py 1 → out/tmp/look-01.jpg: two or three moments of every beat, side by side
import json, subprocess, sys, glob, os
os.chdir(os.path.dirname(os.path.abspath(__file__))); T = json.load(open('voice/timeline.json')); n = int(sys.argv[1]); k = sorted(T)[n-1]; v = T[k]; ts = []
if len(sys.argv) > 2: ts = [float(x) for x in sys.argv[2].split(',')]
else:
    for i, b in enumerate(v['beats']):
        a = b[0][0]; z = b[-1][1]; d = z - a; ts += [a + d * .3, a + d * .62, z + .1] if i not in (0, 7) else [a + d * .5, z + (.1 if i == 0 else 1.5)]
for f in glob.glob(f'out/tmp/{n:02d}-*.jpg'): os.remove(f)
subprocess.run(['node', 'render.mjs', 'stills', str(n), ','.join(f'{t:.2f}' for t in ts)], check=True)
fs = sorted(glob.glob(f'out/tmp/{n:02d}-*.jpg')); w = 11 if len(fs) > 12 else len(fs); a = []
for f in fs: a += ['-i', f]
h = -(-len(fs) // w); lay = '|'.join(f'{(i % w) * 284}_{(i // w) * 500}' for i in range(len(fs)))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a, '-filter_complex', ''.join(f'[{i}:v]scale=276:-1[s{i}];' for i in range(len(fs))) + ''.join(f'[s{i}]' for i in range(len(fs))) + f'xstack=inputs={len(fs)}:layout={lay}:fill=gray[o]', '-map', '[o]', '-frames:v', '1', f'out/tmp/look-{n:02d}.jpg'], check=True)
