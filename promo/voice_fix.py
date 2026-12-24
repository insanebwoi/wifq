# Cuts the re-recorded sentences out of voice/fix.mp3 and puts them into each voice track: voice/<id>.wav + a new timing.json.
import array, json, math, re, subprocess
R = 48000; FIX = json.load(open('voice/fix.json')); OLD = json.load(open('voice/before-waliyy/timing.json'))
def load(f): return array.array('f', subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout)
def syl(s):
    n = 0
    for i, c in enumerate(s):
        o = ord(c)
        if 0x0D05 <= o <= 0x0D14: n += 1
        elif 0x0D15 <= o <= 0x0D3A and s[i+1:i+2] != '\u0d4d': n += 1
        elif 0x0D7A <= o <= 0x0D7F: n += .35
    return n + .6 * s.count(',')
x = load('voice/fix.mp3'); e = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'voice/fix.mp3', '-af', 'silencedetect=noise=-36dB:d=0.16', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = [float(a) for a in re.findall(r'silence_start: ([\d.]+)', e)]; en = [float(a) for a in re.findall(r'silence_end: ([\d.]+)', e)]; g = list(zip(st, en)); dur = len(x) / R
tail = g.pop()[0] if g and g[-1][1] > dur - .1 else dur; N = len(FIX); G = len(g); ends = [0] + [a for a, _ in g] + [tail]; starts = [0] + [b for _, b in g]; S = [syl(f[2]) for f in FIX]
rate = (tail - sum(sorted((b - a for a, b in g), reverse=True)[:N-1])) / sum(S); D = {(0, 0): 0}; P = {}
for i in range(1, N + 1):
    want = max(S[i-1] * rate, .35)
    for j in ([G + 1] if i == N else range(i, G + 1)):
        for k in range(i - 1, j):
            if (i - 1, k) not in D: continue
            d = ends[j] - starts[k]; c = D[i-1, k] + (d - want) ** 2 / want - (0 if i == N else 1.2 * min(1, g[j-1][1] - g[j-1][0]))
            if c < D.get((i, j), 1e9): D[i, j] = c; P[i, j] = k
j = G + 1; seg = []
for i in range(N, 0, -1): k = P[i, j]; seg.append((starts[k], ends[j])); j = k
seg = seg[::-1]
for f, (a, b), s in zip(FIX, seg, S): print(f'{a:6.2f}-{b:6.2f} {b-a:5.2f} want {s*rate:5.2f}', '  <<<' if abs((b - a) - s * rate) > .3 * s * rate + .2 else '', f[2][:42])
def rms(v): w = [a * a for a in v[::5] if abs(a) > .01]; return math.sqrt(sum(w) / len(w))
new = {}
for vid, t in OLD.items():
    o = load(f'voice/{vid}.mp3'); lvl = rms(o); out = []; pos = 0; sents = []; q = {i: n for n, (v, i, _) in enumerate(FIX) if v == vid}
    for i, (b, a, e) in enumerate(t['sents']):
        src, a2, e2 = (x, *seg[q[i]]) if i in q else (o, a, e)
        nx = t['sents'][i+1][1] if i + 1 < len(t['sents']) else t['dur']; pre, post = .05, .16; c = src[max(0, int((a2 - pre) * R)):int((e2 + post) * R)]; lead = min(a2, pre)
        if i in q: k = lvl / rms(c); c = array.array('f', [max(-1, min(1, a * k)) for a in c])
        f = int(.012 * R)
        for j in range(f): c[j] *= j / f; c[-1 - j] *= j / f
        sents.append([b, round(pos / R + lead, 3), round(pos / R + lead + e2 - a2, 3)]); gap = array.array('f', bytes(4 * int(max(.02, (nx - e) - pre - post) * R))); out += [c, gap]; pos += len(c) + len(gap)
    y = array.array('f')
    for c in out: y.extend(c)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', f'voice/{vid}.wav'], input=y.tobytes(), check=True)
    new[vid] = {'dur': round(len(y) / R, 3), 'beats': [[min(s[1] for s in sents if s[0] == b), max(s[2] for s in sents if s[0] == b)] for b in range(8)], 'sents': sents}
json.dump(new, open('voice/timing.json', 'w'), indent=1); print('ok')
