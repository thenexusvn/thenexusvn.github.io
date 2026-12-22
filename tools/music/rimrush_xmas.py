"""Rim Rush Christmas menu music -> music/rimrush-giang-sinh.mp3. Run: python3 rimrush_xmas.py [out.mp3]
Swinging boom-bap in F, 94 bpm. The A sections are original. The hooks quote two public-domain carols,
Jingle Bells (J. Pierpont, 1857) and Deck the Halls (Welsh traditional). Every sound is synthesised."""
import os, sys
from synth import *
from compose import write_mp3, chord_of, NOTE, CH

BPM = 94
B = 60 / BPM
SWING = 0.17          # how late the off 16ths land, as a share of a 16th
rng = np.random.default_rng(2512)
CH.update({'9': [0, 4, 7, 10, 14], '7b9': [0, 4, 7, 10, 13], '9sus': [0, 5, 7, 10, 14]})


def tm(beat):
    s = beat * 4
    odd = abs(s - round(s)) < 1e-6 and round(s) % 2 == 1
    return (beat + (SWING / 4 if odd else 0)) * B


def N(name):
    return NOTE[name[:-1]] + 12 * (int(name[-1]) + 1)


def seq(txt):
    """'C5:.5 r:1 ...' -> [(beat, len, midi)]"""
    out, b = [], 0.0
    for w in txt.split():
        n, l = w.split(':')
        if n != 'r':
            out.append((b, float(l), N(n)))
        b += float(l)
    return out, b


# ---------------------------------------------------------------- tunes (one carol quarter note = one eighth here)
JB = seq('A4:.5 A4:.5 A4:1 A4:.5 A4:.5 A4:1 A4:.5 C5:.5 F4:.75 G4:.25 A4:2 '
         'Bb4:.5 Bb4:.5 Bb4:.75 Bb4:.25 Bb4:.5 A4:.5 A4:.5 A4:.25 A4:.25 A4:.5 G4:.5 G4:.5 A4:.5 G4:1 C5:1 '
         'A4:.5 A4:.5 A4:1 A4:.5 A4:.5 A4:1 A4:.5 C5:.5 F4:.75 G4:.25 A4:2 '
         'Bb4:.5 Bb4:.5 Bb4:.75 Bb4:.25 Bb4:.5 A4:.5 A4:.5 A4:.25 A4:.25 C5:.5 C5:.5 Bb4:.5 G4:.5 F4:2')
JB_CH = [('Fmaj9', 2), ('Dm9', 2), ('Bbmaj7', 2), ('Am7', 2), ('Gm9', 2), ('Fmaj7', 2), ('Gm9', 2), ('C9', 2),
         ('Fmaj9', 2), ('Dm9', 2), ('Bbmaj7', 2), ('D7', 2), ('Gm9', 2), ('Fmaj7', 2), ('C9', 2), ('Fmaj9', 2)]
_d1 = 'C5:.75 Bb4:.25 A4:.5 G4:.5 F4:.5 G4:.5 A4:.5 F4:.5 G4:.25 A4:.25 Bb4:.25 G4:.25 A4:.75 G4:.25 F4:.5 E4:.5 F4:1 '
DK = seq(_d1 + _d1 +
         'G4:.75 A4:.25 Bb4:.5 G4:.5 A4:.75 Bb4:.25 C5:.5 G4:.5 A4:.25 B4:.25 C5:.5 D5:.25 E5:.25 F5:.5 E5:.5 D5:.5 C5:1 '
         'C5:.75 Bb4:.25 A4:.5 G4:.5 F4:.5 G4:.5 A4:.5 F4:.5 D5:.25 D5:.25 D5:.25 D5:.25 C5:.75 Bb4:.25 A4:.5 G4:.5 F4:1')
DK_CH = [('Fmaj7', 2), ('Dm7', 2), ('C9', 2), ('C7', 1), ('F6', 1)] + [('Fmaj7', 2), ('Bbmaj7', 2), ('Gm9', 2), ('C7', 1), ('F6', 1)] + \
        [('C9', 2), ('Am7', 2), ('Dm7', 2), ('C7', 2), ('Fmaj7', 2), ('Dm7', 2), ('Bbmaj7', 2), ('C7', 1), ('F6', 1)]
A = seq('C5:.5 D5:.5 C5:.5 A4:1 r:.5 F4:.5 A4:.5 '
        'C5:.5 D5:.5 C5:.5 Eb5:1 r:.5 D5:.5 C5:.5 '
        'Bb4:.5 C5:.5 D5:.5 F5:1 r:.5 D5:.5 Bb4:.5 '
        'Db5:1 F5:.5 Db5:.5 C5:1 Bb4:.5 G4:.5 '
        'C5:.5 D5:.5 C5:.5 F5:1 r:.5 E5:.5 C5:.5 '
        'D5:.5 E5:.5 F5:.5 A5:1 r:.5 G5:.5 F5:.5 '
        'G5:.5 F5:.5 D5:.5 Bb4:1 r:.5 C5:.5 D5:.5 '
        'C5:1.5 r:.5 G4:.5 Bb4:.5 C5:.5 E5:.5')
A_CH = [('Fmaj9', 4), ('D7b9', 4), ('Gm9', 4), ('Bbm6', 2), ('C7', 2), ('Fmaj9', 4), ('Dm9', 4), ('Gm9', 4), ('C9sus', 2), ('C9', 2)]
IN_CH = [('Bbmaj7', 4), ('Am7', 4), ('Gm9', 4), ('C9sus', 4)]
IN = seq('D5:.5 F5:.5 A5:1 F5:.5 D5:.5 A4:1 C5:.5 E5:.5 G5:1 E5:.5 C5:.5 G4:1 '
         'Bb4:.5 D5:.5 F5:1 D5:.5 Bb4:.5 A4:1 G4:.5 C5:.5 D5:.5 F5:.5 G5:2')
for name, (n, L), ch in (('JB', JB, JB_CH), ('DK', DK, DK_CH), ('A', A, A_CH), ('IN', IN, IN_CH)):
    assert L == sum(l for _, l in ch), (name, L, sum(l for _, l in ch))


# ---------------------------------------------------------------- instruments
def bell(m, dur=1.6, vel=1.0):
    """glockenspiel / music box"""
    t = t_arr(dur)
    f = mtof(m)
    x = np.sin(TAU * f * t) * np.exp(-t / .55) + .32 * np.sin(TAU * f * 2.76 * t) * np.exp(-t / .16) + .12 * np.sin(TAU * f * 5.4 * t) * np.exp(-t / .05)
    return x * np.minimum(1, t / .0015) * vel * .4 * np.minimum(1, (dur - t) / .05)


def chime(m, dur=4.0):
    """tubular bell"""
    t = t_arr(dur)
    f = mtof(m)
    x = sum(a * np.sin(TAU * f * r * t) * np.exp(-t / d) for r, a, d in ((.5, .35, 1.8), (1, 1, 1.5), (1.19, .3, .9), (1.5, .3, .9), (2, .5, .8), (2.74, .22, .4), (3.76, .1, .25)))
    return x * np.minimum(1, t / .003) * .25 * np.minimum(1, (dur - t) / .1)


def sleigh(vel=1.0):
    n = int(.2 * SR)
    t = np.arange(n) / SR
    x = highpass(noise(n, rng), 6500) * .35
    for f in (5230, 6110, 7040, 8350, 9420):
        x = x + np.sin(TAU * f * (1 + rng.uniform(-.01, .01)) * t + rng.uniform(0, 6)) * .16
    e = np.minimum(1, t / .004) * np.exp(-t / .045) + .35 * np.exp(-((t - .035) / .012) ** 2)
    return x * e * vel * .5


def voicing(name):
    """keep the keys between about A3 and G4, no root (the bass has it)"""
    r, iv = chord_of(name)
    pcs = sorted({(r + i) % 12 for i in (iv[1:] if len(iv) > 3 else iv)})
    return sorted(min((p + 12 * o for o in range(4, 7)), key=lambda m: abs(m - 62)) for p in pcs)


SECT = [('intro', 4, IN, IN_CH), ('A', 8, A, A_CH), ('JB', 8, JB, JB_CH), ('A2', 8, A, A_CH), ('DK', 8, DK, DK_CH), ('break', 4, IN, IN_CH), ('JB2', 8, JB, JB_CH)]
BARS = sum(s[1] for s in SECT)
END = BARS * 4
mx = Mix(END * B)
kicks = []


def put(bus, beat, x, g=1.0, pan=0.0):
    mx.add(bus, max(0, tm(beat) + rng.uniform(0, .004)), x, g, pan)


b0 = 0
for name, bars, (mel, _), chs in SECT:
    full = name not in ('intro', 'break')
    big = name in ('JB2', 'DK')
    # chords and bass
    b = b0
    for cn, L in chs:
        v = voicing(cn)
        root = chord_of(cn)[0]
        lo = 28 + (root - 4) % 12          # E1..Eb2
        hits = [(0, L * .95, .75)] if not full else ([(0, .7, .8), (.75, .4, .5), (1.5, .45, .65)] if L >= 2 else [(0, .8, .75)])
        if full and L == 4:
            hits += [(2.5, .5, .6), (3.5, .4, .45)]
        for h, d, vel in hits:
            for i, m in enumerate(v):
                put('keys', b + h, epiano(m, d * B, vel, .7), .55, (i - 1.5) * .22)
        for i, m in enumerate(v):
            mx.add('pad', tm(b), None, .5 if full else .75, stereo=strings(m + (12 if big else 0), L * B * .97, 1900, rng))
        if full:
            pat = {4: [(0, 1.4, 0), (1.5, .45, 0), (2, .9, 7), (3, .45, 0), (3.5, .45, 12)], 2: [(0, .9, 0), (1.25, .2, 0), (1.5, .45, 7)], 1: [(0, .9, 0)]}[L]
            fifth = 6 if cn.endswith('b5') else 7
            for h, d, iv in pat:
                put('bass', b + h, subbass(lo + (fifth if iv == 7 else iv), d * B, 380, .75), .9)
        else:
            put('bass', b, subbass(lo, L * B * .9, 240, .6), .5)
        b += L
    # tune
    for h, d, m in mel:
        p = b0 + h
        if name in ('intro', 'break'):
            put('bell', p, bell(m + 12, 2.0), .75, .15)
        elif name == 'A':
            put('lead', p, epiano(m, d * B * .95, .95, 1.25), .8, -.05)
            put('bell', p, bell(m + 12, 1.2), .3, .3)
        elif name == 'A2':
            put('lead', p, piano(m, d * B, .9), .75, -.1)
            put('lead', p, piano(m + 12, d * B, .7), .35, .1)
            put('bell', p, bell(m + 12, 1.2), .28, .35)
        else:
            put('bell', p, bell(m + 12, 1.5), .85, .1)
            put('lead', p, epiano(m, d * B * .9, .85, 1.0), .55, -.15)
            if name == 'JB2':
                put('brass', p, brass(m, d * B * .8, 500, 2400), .5, .2)
                put('brass', p, brass(m - 12, d * B * .8, 400, 1700), .4, -.25)
    # answers between phrases: falling bell runs
    if name in ('A', 'A2'):
        for bar in (1, 3, 5):
            v = voicing([c for c, L in chs][min(bar, len(chs) - 1)])
            for i, m in enumerate(sorted(v, reverse=True)[:3]):
                put('bell', b0 + bar * 4 + 2.5 + i * .25, bell(m + 24, .9), .16, -.5 + i * .3)
    # drums
    for bar in range(bars):
        q = b0 + bar * 4
        last = bar == bars - 1
        for s in range(8):
            put('perc', q + s / 2, sleigh(1.0 if s % 2 == 0 else .6), .5 if full else .42, .35)
        if not full:
            continue
        for h in ((0, .75, 2.5) if bar % 2 == 0 else (0, 1.75, 2.5, 3.75)):
            if last and h > 2.6:
                continue
            put('drums', q + h, kick(1.0, .3), .95)
            kicks.append(tm(q + h))
        for h in (1, 3):
            put('drums', q + h, snare(185, .15, .8, rng), .6)
            put('drums', q + h, clap(rng), .35, .1)
        for s in range(16):
            if s % 2 == 0 or rng.random() < .3:
                put('drums', q + s / 4, hat(False, rng, 8500), (.3 if s % 4 == 2 else .2) * (1 if s % 2 == 0 else .55), -.25)
        if last:
            for i, h in enumerate((3.25, 3.5, 3.75)):
                put('drums', q + h, snare(200 + i * 15, .1, .8, rng), .25 + i * .12)
    if full:
        mx.add('chime', tm(b0), chime(N('F4')), .5, -.3)
        mx.add('chime', tm(b0), chime(N('C5')), .35, .3)
    b0 += bars * 4
# last chord rings out, then the player loops back to the soft intro
for i, m in enumerate(voicing('Fmaj9') + [N('F5'), N('C6')]):
    put('bell', END - 1 + i * .125, bell(m + 12, 3.0), .3, -.5 + i * .18)

# ---------------------------------------------------------------- mix
LV = {'keys': .55, 'pad': .3, 'bass': .66, 'bell': .62, 'lead': .66, 'brass': 1.0, 'perc': .75, 'drums': .4, 'chime': 1.1}
WET = {'keys': .15, 'pad': .3, 'bell': .32, 'lead': .2, 'brass': .22, 'perc': .15, 'drums': .06, 'chime': .5}
duck = sidechain_env(mx.n, kicks, .3, .14)
dry = np.zeros((2, mx.n))
send = np.zeros((2, mx.n))
for k, st in mx.buses.items():
    if k in ('keys', 'pad', 'bass'):
        st = st * duck
    if k in ('keys', 'lead', 'pad'):
        st = np.vstack([highpass(c, 170) for c in st])
    if k in ('bell', 'lead'):
        st = delay(st, .75 * B, .25, .13)
    st = st * LV[k]
    if '-v' in sys.argv:
        print(k, 'rms %.1f dB  peak %.2f' % (20 * np.log10(np.sqrt(np.mean(st ** 2)) + 1e-9), np.abs(st).max()))
    dry += st
    send += st * WET.get(k, 0)
out = dry + reverb(np.vstack([highpass(c, 250) for c in send]), make_ir(2.2, 6500)) * 1.6
n = int((END * B + 1.6) * SR)
out = out[:, :n]
f = int(1.3 * SR)
out[:, -f:] *= np.linspace(1, 0, f) ** 1.5
out /= np.sqrt(np.mean(out ** 2))
out = np.tanh(out * 10 ** (-15.5 / 20) * 1.15) / 1.15
out *= min(1, .89 / np.abs(out).max())
args = [a for a in sys.argv[1:] if a[0] != '-']
path = args[0] if args else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../music/rimrush-giang-sinh.mp3')
write_mp3(out, path, 128)
print(path, '%.1fs' % (n / SR), 'rms %.1f dB, peak %.2f' % (20 * np.log10(np.sqrt(np.mean(out ** 2))), np.abs(out).max()))
