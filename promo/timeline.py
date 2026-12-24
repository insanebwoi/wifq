# Lays each voice track out on the video's clock: a little slower, with room to breathe between sentences and beats. At least 62 seconds.
import json
T = json.load(open('voice/timing.json')); TEMPO, LEAD, INNER, HOLD, WANT, PAD_A, PAD_B = .93, .75, .2, 4.2, 62.0, .05, .16
out = {}
for k, v in T.items():
    S = v['sents']; dur = [(b - a) / TEMPO for _, a, b in S]
    inner = [((S[i+1][1] - S[i][2]) / TEMPO + INNER) if i + 1 < len(S) and S[i+1][0] == S[i][0] else 0 for i in range(len(S))]
    gap = max(1.0, (WANT - LEAD - HOLD - sum(dur) - sum(inner)) / 7)
    t = LEAD; clips = []; beats = [[] for _ in range(8)]
    for i, (b, a, e) in enumerate(S):
        clips.append({'at': round(t - PAD_A / TEMPO, 3) if a > PAD_A else round(t, 3), 'from': round(max(0, a - PAD_A), 3), 'to': round(min(v['dur'], e + PAD_B), 3)})
        beats[b].append([round(t, 3), round(t + dur[i], 3)]); t += dur[i] + inner[i]
        if i + 1 < len(S) and S[i+1][0] != b: t += gap
    out[k] = {'total': round(t + HOLD, 2), 'gap': round(gap, 2), 'tempo': TEMPO, 'clips': clips, 'beats': beats}
    print(k, out[k]['total'], 'gap', out[k]['gap'])
json.dump(out, open('voice/timeline.json', 'w'))
