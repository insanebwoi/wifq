# Finds where each sentence and beat of a voice track starts and ends: pauses in the sound matched to the script by syllable count.
import json, re, subprocess, sys
V = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import('./scripts.mjs').then(m=>console.log(JSON.stringify(m.VIDEOS)))"]))
def syl(s):
    n = 0
    for i, c in enumerate(s):
        o = ord(c)
        if 0x0D05 <= o <= 0x0D14: n += 1
        elif 0x0D15 <= o <= 0x0D3A and s[i+1:i+2] != '\u0d4d': n += 1
        elif 0x0D7A <= o <= 0x0D7F: n += .35
    return n + .6 * s.count(',')
out = {}
for v in V:
    f = f"voice/{v['id']}.mp3"
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'silencedetect=noise=-36dB:d=0.16', '-f', 'null', '-'], capture_output=True, text=True).stderr
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', e)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', e)]
    gaps = list(zip(st, en))
    if gaps[-1][1] > dur - .1: tail = gaps.pop()[0]
    else: tail = dur
    sents = [(b, s) for b, x in enumerate(v['beats']) for s in re.findall(r'[^.?]+[.?]', x['say'])]
    # best assignment of sentence ends to pauses
    N = len(sents); total = sum(syl(s) for _, s in sents); G = len(gaps)
    talk = tail - sum(sorted((b - a for a, b in gaps), reverse=True)[:N-1]); rate = talk / total
    INF = 1e9; D = [[INF] * (G + 1) for _ in range(N + 1)]; P = {}
    # state: after sentence i ends at gap j (0 = start of file)
    D[0][0] = 0
    ends = [0] + [a for a, _ in gaps] + [tail]; starts = [0] + [b for _, b in gaps]
    for i in range(1, N):
        x = max(syl(sents[i-1][1]) * rate, .35); same = sents[i-1][0] == sents[i][0]
        for j in range(i, G + 1):
            for k in range(i - 1, j):
                if D[i-1][k] >= INF: continue
                d = ends[j] - starts[k]
                if d <= 0: continue
                c = D[i-1][k] + (d - x) ** 2 / x - .6 * (gaps[j-1][1] - gaps[j-1][0])
                if c < D[i][j]: D[i][j] = c; P[i, j] = k
    x = syl(sents[-1][1]) * rate
    j = min(range(N - 1, G + 1), key=lambda j: D[N-1][j] + (tail - starts[j] - x) ** 2 / x); cut = [j]
    for i in range(N - 1, 1, -1): cut.append(P[i, cut[-1]])
    cut = cut[::-1]; seg = []
    for i in range(N):
        a = starts[cut[i-1]] if i else 0; b = ends[cut[i]] if i < N - 1 else tail
        seg.append([sents[i][0], round(a, 3), round(b, 3)])
        x = syl(sents[i][1]) * rate
        if abs((b - a) - x) > .55 * max(x, .8): print('check', v['id'], i, f'{b-a:.2f} vs {x:.2f}', sents[i][1][:40])
    beats = [[min(s[1] for s in seg if s[0] == b), max(s[2] for s in seg if s[0] == b)] for b in range(8)]
    out[v['id']] = {'dur': dur, 'beats': beats, 'sents': seg}
    if '-v' in sys.argv: print(v['id'], ' '.join(f'{a:.2f}-{b:.2f}' for a, b in beats), '| rate', round(rate, 3))
json.dump(out, open('voice/timing.json', 'w'), indent=1)
