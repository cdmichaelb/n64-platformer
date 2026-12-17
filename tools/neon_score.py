"""Afterburner Alley. Offline stereo score for Neon Overdrive.

34 measures of 4/4 at 136 BPM, including a two-bar turnaround. Both
layers share the same 60-second transport. Run python tools/neon_score.py.
"""
from functools import lru_cache

import numpy as np

if __package__:
    from . import score
else:
    import score


RATE, N, tau = score.RATE, score.LENGTH, score.TAU
BPM = 136
STEP = 60 / (BPM * 4)  # sixteenths
SEED = 473024
rand = score.uniform

# Bass then upper voicing. Inversions keep the pad's voice leading compact.
CHORD = {
    "Bm": "B1 F#3 A3 B3 D4",
    "G":  "G1 G3 B3 D4 F#4",
    "D":  "D2 F#3 A3 D4 E4",
    "A":  "A1 E3 A3 B3 C#4",
    "Em": "E2 G3 B3 D4 F#4",
    "F#m":"F#1 F#3 A3 C#4 E4",
    "A/C#":"C#2 E3 A3 C#4 E4",
    "D/F#":"F#1 F#3 A3 D4 E4",
    "Asus":"A1 E3 A3 B3 D4",
}
CHANGES = (
    "Bm G D A Bm G Em Asus "
    "G A Bm D G A F#m Bm "
    "Em D/F# G A Bm A/C# D A "
    "Bm G D A G A F#m Bm "
    "G Asus"
).split()
assert round(16 * len(CHANGES) * STEP * RATE) == N

# An off-beat 3+3+4 figure followed by a clipped lower answer.
# The number after each pitch is its length in sixteenths. A dot is a rest.
HOOK = [
    "F#4:3 A4:3 B4:4 .:1 F#4:1 .:1 E4:2 D4:1",
    ".:1 D4:3 .:1 A4:2 B4:3 .:1 D5:3 C#5:2",
    "B4:3 A4:3 F#4:4 .:1 E4:1 .:1 D4:2 E4:1",
    "C#4:7 .:3 B3:2 C#4:2 E4:2",
    "F#4:3 A4:3 B4:4 .:1 F#4:1 .:1 E4:2 D4:1",
    ".:1 D4:3 .:1 A4:2 B4:3 .:1 D5:3 F#5:2",
    "E5:3 D5:3 B4:4 .:1 G4:1 .:1 A4:2 B4:1",
    "A4:6 .:2 E4:2 .:2 F#4:2 A4:2",
]
CHORUS = [
    "B4:5 .:1 D5:3 .:1 E5:2 D5:2 B4:2",
    "C#5:3 .:1 A4:2 .:1 B4:5 A4:2 E4:2",
    "F#4:3 B4:3 D5:4 .:1 B4:1 .:1 A4:2 B4:1",
    "F#5:6 E5:2 D5:4 .:2 A4:2",
    "B4:5 .:1 D5:3 .:1 E5:2 D5:2 B4:2",
    "C#5:3 .:1 A4:2 .:1 E5:5 C#5:2 A4:2",
    "F#4:3 A4:3 C#5:4 .:1 A4:1 .:1 C#5:2 E5:1",
    "D5:8 B4:4 .:4",
]
BREAK = [
    "B4:6 .:2 G4:3 A4:3 B4:2",
    "A4:7 .:1 F#4:4 .:4",
    "B4:6 .:2 D5:3 E5:3 F#5:2",
    "E5:7 .:1 C#5:4 .:4",
    "D5:3 B4:3 F#4:4 .:2 B4:2 D5:2",
    "C#5:3 A4:3 E4:4 .:2 A4:2 C#5:2",
    "D5:3 E5:3 F#5:4 .:2 E5:2 D5:2",
    "C#5:3 A4:3 E4:4 .:6",
]
TURN = [
    "B4:3 D5:3 F#5:4 E5:2 D5:2 B4:2",
    "A4:6 .:2 F#4:2 E4:2 D4:2 E4:2",
]
TUNE = HOOK + CHORUS + BREAK + HOOK[:4] + CHORUS[4:] + TURN


@lru_cache(maxsize=512)
def synth(name, midi, steps, variant):
    dur = steps*STEP
    tail = {"pad": .45, "pluck": .39, "lead": .088, "bass": .045}.get(name, .124)
    t = score.time(dur+tail)
    hz = 440*2**((midi-69)/12)
    p = tau*hz*t
    if name == "bass":
        # Fast resonant attack on an asymmetric wave over a clean mono sub.
        q = p + .175*(1-np.exp(-t*97))
        cut = np.exp(-t*rand(14, 18))
        y = .9*np.sin(q) + .47*np.sin(2*q) + .26*np.sin(3*q+.36)
        y += .20*np.sin(4*q+.2) + .18*np.sin(6*q-.29)
        y += .37*cut*np.sin(7*q+.83*np.sin(q)) + .15*cut*np.sin(12*q)
        return np.tanh(1.21*y) * score.swell(t, .003, dur, tail) * np.exp(-t*1.35)
    if name == "lead":
        # Three free-running oscillators. The central voice bends into the
        # pitch, then develops a small amount of vibrato on the long notes.
        bend = -.094*np.exp(-t*64)
        bend += .006*np.minimum(1,t*3)*np.sin(tau*rand(5.4, 6.1)*t)
        q = p + np.cumsum(bend)*tau*hz/RATE
        y = np.zeros_like(t)
        for ratio, level in ((1, .72), (.991, .32), (1.006, .36)):
            a = q*ratio + rand(-1.05,1.05)
            y += level*(np.sin(a)+.36*np.sin(2*a-.29)+.32*np.sin(3*a+.56))
            y += level*(.18*np.sin(4*a)+.16*np.sin(5*a+.79)+.098*np.sin(7*a))*(.45+.55*np.exp(-t*6))
        y += .25*np.sin(q*2.003+1.91*np.exp(-t*11)*np.sin(3*q))*np.exp(-t*11)
        y *= .71+.29*np.exp(-t*7)
        return np.tanh(1.25*y)*score.swell(t, .013, dur, tail)
    if name == "pad":
        # Slow detuning and a chorus of phase modulation, split across ears.
        y = np.zeros_like(t)
        for ratio in (.989, .996, 1.004, 1.011):
            a = p*ratio + rand(0,tau) + .81*np.sin(tau*rand(.4,1.4)*t)
            y += np.sin(a+.23*np.sin(2*a))
            y += .54*np.sin(2*a)+.32*np.sin(3*a)+.21*np.sin(4*a)+.082*np.sin(6*a)
        return .35*y * score.swell(t, .11, dur, tail)
    if name == "pluck":
        # A bright, dispersive glass-like transient and a hollow FM tail.
        wobble = .19*np.sin(5*tau*t)
        y = np.sin(p+wobble+.89*np.sin(p*2.003)*np.exp(-t*14))
        y += .37*np.sin(2.01*p)*np.exp(-t*11) + .17*np.sin(5.51*p)*np.exp(-t*38)
        y += .02*score.band(t, 3800, 2600)*np.exp(-t*115)
        return y*score.swell(t, .002, dur, tail)*np.exp(-t*6.7)
    if name == "stab":
        q = p-.91*(1-np.exp(-t*39))
        y = np.zeros_like(t)
        for ratio in (.988, 1.005, 1.01):
            a = q*ratio + rand(-1.5,1.5)
            y += .4*(np.sin(a)+.61*np.sin(2*a)+.31*np.sin(3*a)+.24*np.sin(4*a))
            y += .115*(np.sin(5*a)+.59*np.sin(7*a))*np.exp(-t*14)
        return np.tanh(y) * score.swell(t,.009,dur,tail)*np.exp(-t*2.5)
    if name == "pulse":
        # Pulse width narrows over the lifetime of each fast arpeggio note.
        y = np.zeros_like(t)
        for k in range(1, 9):
            y += np.sin(k*p)*np.sin(k*np.pi*(.21+.23*np.exp(-t*17)))/k
        return y * score.swell(t,.003,dur,tail)*np.exp(-t*8.3)
    raise KeyError(name)


@lru_cache(maxsize=64)
def noise(name, variant):
    detune = rand(.965, 1.035)
    if name == "kick":
        t = score.time(.48)
        p = tau*(50*t + 2.87*(1-np.exp(-t*29)) + .75*(1-np.exp(-t*245)))
        y = np.sin(p)*np.exp(-t*8.8) + .22*np.sin(2*p+.57)*np.exp(-t*24)
        y += .19*score.band(t, 1820, 2600)*np.exp(-t*211)
        y = np.tanh(1.91*y)
    elif name == "clap":
        t = score.time(.43)
        # The body of a deep snare underneath three offset bursts of noise.
        p = tau*(199*detune*t+.71*(1-np.exp(-t*68)))
        y = (.78*np.sin(p)+.34*np.sin(1.67*p))*np.exp(-t*23)
        bursts = sum(np.exp(-np.abs(t-pos)*236) for pos in [.003, .012, rand(.019,.028)])
        y += (.41*score.band(t, 1240, 1580)+.25*score.band(t, 4100, 4250)) * (
            .79*np.exp(-t*13.9)+.76*bursts)
        y = np.tanh(y*1.28)
    elif name in ("hat", "open", "crash"):
        k = dict(hat=55, open=16, crash=3.29)[name]
        t = score.time(6/k)
        y = .44*score.band(t, 9000*detune, 5600) + .19*score.band(t, 5010, 2500)
        for f in (4032, 5381, 6173, 8197, 9323, 11830):
            y += .082*np.sin(tau*f*detune*t + .97*np.sin(tau*f*.23*t))
        y *= np.exp(-k*t)
    elif name == "riser":
        t = score.time(16*STEP)
        a = t/t[-1]
        y = .31*a**2*score.band(t, 3400, 4100) + .27*a**5*score.band(t, 8900, 5400)
        phase = tau*np.cumsum(123*2**(a*2.12))/RATE
        y += .26*a**2*np.sin(phase+2.6*np.sin(phase*2.007))
        y *= 1-.29*np.cos(2*np.pi*t/STEP)
    else:
        raise KeyError(name)
    return y * np.minimum(1,t*1950) * np.minimum(1,(t[-1]-t)*48)


class Track(score.Stem):
    """Separate buses for the kick and the synths it ducks on every beat."""
    def __init__(self):
        super().__init__()
        self.drums = score.Stem()
        self.gain = np.ones(N)

    def hit(self, at, name, gain, pan=0):
        wet = dict(kick=0, clap=.21, riser=.31, crash=.27).get(name, .12)
        y = noise(name, score.rng.integers(4))
        self.drums.event(at*STEP/score.BEAT, y, gain, pan, wet,
                         drift=0 if name == 'kick' else .003)

    def play(self, at, name, midi, steps, gain, pan=0):
        wet, tap = dict(bass=(.018,0), lead=(.34,.226), pad=(.44,0),
                        pluck=(.28,.245), pulse=(.19,.14), stab=(.20,.10))[name]
        y = synth(name, midi, steps, score.rng.integers(3))
        self.event(at*STEP/score.BEAT, y, gain, pan, wet, tap, drift=.002)

    def duck(self, at):
        # Start the compressor 10 ms before the kick to avoid a click.
        t = np.arange(round(-.01*RATE), round(.2*RATE))
        envelope = np.interp(t/RATE, [-.01, 0, .025, .085, .2], [1, .49, .49, .74, 1])
        self.gain[(t+round(at*STEP*RATE)) % N] = envelope

    def mix(self):
        # Dotted-eighth ping-pong delay and a dark stereo hall. Both wrap.
        delay = round(3*STEP*RATE)
        echo = np.roll(self.tap[::-1], delay, axis=1)
        self.dry += echo + .45*np.roll(echo[::-1], delay, axis=1)
        self.dry *= self.gain
        self.dry += self.drums.dry
        self.room += self.drums.room + .26*echo
        t = score.time(1.6)
        for c in (0, 1):
            ir = score.band(t, 2370, 3800)*np.exp(-t*4.9)*np.clip((t-.026)*46, 0, 1)
            ir *= .47 / np.linalg.norm(ir)
            for ms, gain in ((19,.37), (37,.26), (62,-.21), (91,.19)):
                ir[round((ms+rand(-3,3))*.001*RATE)] += gain
            src = self.room[c] + .21*self.room[1-c]
            self.dry[c] += np.fft.irfft(np.fft.rfft(src)*np.fft.rfft(ir,n=N))
        return self.dry


def melody(main, bar):
    at = 16*bar
    for token in TUNE[bar].split():
        name, length = token.split(':')
        steps = int(length)
        if name != '.':
            midi = score.note(name)
            volume = .623 if steps >= 3 else .516
            if 16 <= bar < 20:
                main.play(at, 'pluck', midi, steps, .57, .04)
                main.play(at, 'lead', midi-12, steps-.36, .23, -.35)
            else:
                main.play(at, 'lead', midi, steps-.27, volume, -.14)
                if 8 <= bar < 16 or 28 <= bar < 33:
                    main.play(at, 'pluck', midi-12, steps, .26, .28)
                # On the reprise, answer the hook with a second synth in
                # diatonic thirds. Leave the fast passing notes exposed.
                if 24 <= bar < 33 and steps >= 3:
                    third = 4 if midi % 12 in (2, 7, 9) else 3
                    main.play(at+.07,'lead',midi+third,steps-.53,.196,.72)
        at += steps
    assert at == 16*(bar+1)
    # A distant answering phrase in the gaps in the melody.
    answer = {3:'A4 C#5 B4', 7:'B4 A4 E5', 15:'D5 B4 F#4',
              17:'A4 D5 A4', 19:'C#5 E5 A4', 27:'A4 C#5 B4', 31:'D5 B4 F#4'}
    if bar in answer:
        for i, midi in enumerate(score.chord(answer[bar])):
            main.play(at-(9 if bar in (3,7,27) else 4)+i*1.5, 'pluck', midi+12, 1, .18, .64)


def backing(main, turbo, bar):
    start = bar*16
    bass, *chord = score.chord(CHORD[CHANGES[bar]])
    bridge = 16 <= bar < 20
    cutoff = 10 if bar in (15,23) else 16
    for i, midi in enumerate(chord):
        main.play(start, 'pad', midi, cutoff-.7, .19 if bridge else .136, [-.9,.79,-.66,.93][i])
    if bridge:
        main.play(start, 'bass', bass, 5.9, .66)
        main.play(start+6, 'bass', bass+12, 1.8, .36)
        main.play(start+10, 'bass', bass, 3.8, .61)
    else:
        for pos, octave, dur, gain in [
            (0,0,1.63,.66), (2,0,1.72,.76), (5,12,.62,.5), (6,0,1.83,.73),
            (8,0,1.6,.61), (10,0,1.76,.76), (13,12,.65,.49), (14,0,1.65,.71)
        ]:
            if pos < cutoff:
                if bar in (9, 11, 13, 25, 27, 29, 31) and pos == 14:
                    main.play(start+pos, 'bass', bass, .8, gain)
                    main.play(start+pos+1, 'bass', bass+12, .69, .5)
                else:
                    main.play(start+pos, 'bass', bass+octave, dur, gain)
    pattern = [0,2,3,1,3,2,1,2] if bar%2 else [0,1,3,2,0,2,1,3]
    for i, idx in enumerate(pattern):
        pos = 2*i
        if pos < cutoff:
            main.play(start+pos, 'pluck', chord[idx]+12, 1.38, .182 if bridge else .126,
                      .56 if i%3 else -.6)
    # The speed layer opens the chord on the offbeats, with a pulse-width
    # arpeggio alternating left and right to accent the spaces in the groove.
    for pos in ([2,10] if bridge else [2,5,8,11,14]):
        if pos < cutoff:
            for i, midi in enumerate(chord):
                turbo.play(start+pos,'stab',midi,1.3 if pos%2 else 1.03,.167,[-.81,.87,-.44,.44][i])
    for pos, idx in enumerate([0,1,2,3,1,2,3,2,0,2,1,3,2,1,3,1]):
        if pos >= cutoff or (bridge and pos%2 == 0):
            continue
        octave = 24 if bar in (7, 11, 15, 23, 27, 31) and pos >= 8 else 12
        turbo.play(start+pos,'pulse',chord[idx]+octave,.76,.221 if pos%3 == 0 else .163,
                   .84*np.sin(pos*tau/8))


def rhythm(main, turbo, bar):
    start = bar*16
    bridge = 16 <= bar < 20
    kicks = [0, 6] if bridge else [0,4,8,12]
    if bar in (15,23):
        kicks = [0,4,8]
    if bar in (7,27,33):
        kicks += [14]
    for pos in kicks:
        main.hit(start+pos,'kick',1.055)
        main.duck(start+pos)
        turbo.duck(start+pos)
    for pos in ([8] if bridge else [4,12]):
        main.hit(start+pos,'clap',.617,-.04)
    if bar in (0, 8, 16, 24, 28):
        main.hit(start, 'crash',.35, .36)
        main.hit(start+.05, 'crash',.31, -.66)
    if bar in (7, 15, 23, 33):
        main.hit(start, 'riser',.34,-.38)
        turbo.hit(start, 'riser',.27,.56)
    if bar % 4 == 3:
        roll = [10,11,13,14,14.5,15,15.5] if bar == 23 else [11,14,15]
        for pos in roll:
            main.hit(start+pos,'clap',.23+(pos-11)*.06,.28*np.sin(pos))
    for i in range(4):
        at = start+i*4
        if bar in (15,23) and i >= 3:
            continue
        main.hit(at+2, 'hat' if bridge else 'open', .207, -.28)
        if not bridge:
            main.hit(at+3,'hat',.135,.44)
            turbo.hit(at+1,'hat',.158,.6)
            turbo.hit(at+3,'hat',.129,-.61)
            turbo.hit(at,'open',.116,.25)
        if i%2:
            turbo.hit(at+3, 'clap',.164,-.49)


def render():
    score.rng.bit_generator.state = np.random.default_rng(SEED).bit_generator.state
    synth.cache_clear()
    noise.cache_clear()
    score.BANK.mkdir(exist_ok=True)
    main, turbo = Track(), Track()
    for bar in range(len(CHANGES)):
        melody(main,bar)
        backing(main,turbo,bar)
        rhythm(main,turbo,bar)
    score.save(main,'neon',-16.8)
    score.save(turbo,'turbo',-22)


if __name__ == '__main__':
    render()
