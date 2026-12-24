# python3 audio.py 1 → the finished video: voice laid on the clock, very quiet taps, no music.
import json, math, os, random, struct, subprocess, sys, wave
os.chdir(os.path.dirname(os.path.abspath(__file__))); T = json.load(open('voice/timeline.json')); n = int(sys.argv[1]); k = sorted(T)[n-1]; v = T[k]; R = 48000
E = json.load(open(f'voice/{k}.events.json')); buf = [0.0] * int((v['total'] + 1) * R); rnd = random.Random(7)
def tone(f0, f1, d, a, h=0.0):
    ph = 0; out = []
    for i in range(int(d * R)):
        x = i / (d * R); ph += 2 * math.pi * (f0 + (f1 - f0) * x) / R; out.append(a * min(1, i / 60) * math.exp(-5.5 * x) * (math.sin(ph) + h * math.sin(2 * ph)))
    return out
def air(d, a, lo, hi): # filtered noise that swells and fades
    y = z = 0; out = []
    for i in range(int(d * R)):
        x = i / (d * R); c = lo + (hi - lo) * math.sin(math.pi * x); y += c * (rnd.uniform(-1, 1) - y); z += .02 * (y - z); out.append(a * (y - z) * math.sin(math.pi * x) ** 1.5)
    return out
S = {'tap': tone(1250, 700, .07, .11, .3), 'tick': tone(620, 880, .09, .07), 'page': air(.32, .16, .04, .16), 'move': air(.55, .2, .02, .1), 'drop': tone(420, 190, .34, .13, .2), 'pop': tone(300, 640, .11, .12, .1), 'crack': air(.12, .5, .3, .6),
     'rise': [x * min(1, i / (.5 * R)) for i, x in enumerate(tone(260, 560, .9, .16, .1))], 'end': [0.0] * int(1.6 * R)}
for i, f in enumerate((392, 523.25, 659.25, 783.99)): # a small warm chime for the logo
    for j, x in enumerate(tone(f, f, 1.2, .075, .25)):
        S['end'][j + int(i * .09 * R)] += x
last = {}
for t, w in E:
    if w not in S or t < last.get(w, -9) + .12: continue
    last[w] = t; o = int(t * R)
    for i, x in enumerate(S[w]):
        if 0 <= o + i < len(buf): buf[o + i] += x
fx = f'out/tmp/{k}.wav'
with wave.open(fx, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(R); f.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, x)) * 32000)) for x in buf))
C = v['clips']; g = f'[1:a]asplit={len(C)}' + ''.join(f'[i{i}]' for i in range(len(C))) + ';'
for i, c in enumerate(C):
    d = c['to'] - c['from']; g += f"[i{i}]atrim={c['from']}:{c['to']},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={d-.09:.3f}:d=0.09,atempo={v['tempo']},aresample={R},adelay={int(c['at']*1000)}:all=1[c{i}];"
g += ''.join(f'[c{i}]' for i in range(len(C))) + f"amix={len(C)}:normalize=0:duration=longest,highpass=f=70,loudnorm=I=-15:TP=-1.5:LRA=11,aresample={R},apad[v];[2:a]apad[f];[v][f]amix=2:normalize=0,alimiter=limit=0.85:level=0,aformat=channel_layouts=stereo[a]"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'out/tmp/{k}.mp4', '-i', f'voice/{k}.wav', '-i', fx, '-filter_complex', g, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', str(v['total']), '-movflags', '+faststart', f'out/wifq-{k}.mp4'], check=True)
print('made', k)
