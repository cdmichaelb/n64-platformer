"""Fire on the Rim, a B minor chase for Cinderfall Caldera.

Thirty-six measures of 4/4 at 144 BPM. Positions are in sixteenths.
Run python tools/cinder_score.py to render the two synchronized stems.
"""
from functools import lru_cache

import numpy as np

if __package__:
    from . import score
else:
    import score


RATE, TAU = score.RATE, score.TAU
U = score.uniform
STEP = 60 / 144 / 4
SEED = 518239

# Root, alternating bass and four inner voices. The floor drops from B
# to G against a rising horn line, then C natural tips the roll toward F#.
CHORDS = {
    'Bm':   'B1 F#2 F#3 B3 D4 F#4',
    'G':    'G1 D2 G3 B3 D4 G4',
    'Em':   'E2 B2 G3 B3 E4 G4',
    'F#':   'F#1 C#2 F#3 A#3 C#4 E4',
    'A':    'A1 E2 E3 A3 C#4 E4',
    'B/A':  'A1 F#2 F#3 B3 D4 F#4',
    'D':    'D2 A2 F#3 A3 D4 F#4',
    'D/F#': 'F#1 A2 F#3 A3 D4 F#4',
    'G/B':  'B1 F#2 G3 B3 D4 G4',
    'C':    'C2 G2 G3 C4 E4 G4',
}
CHANGES = (
    'Bm G Em F# Bm B/A G F# '
    'Bm G/B Em F# Bm A C F# '
    'G D/F# Em Bm G A D F# '
    'Bm G/B C F# '
    'Bm G Em F# Bm A G F#'
).split()
assert round(16 * len(CHANGES) * STEP * RATE) == score.LENGTH

# Each cell is one eighth. Underscores sustain the preceding note.
CALL = [
    'B3 _ D4 F#4 _ . E4 D4', 'B3 _ . B3 C#4 D4 _ .',
    'E4 _ G4 B4 _ A4 G4 E4', 'F#4 _ _ . . . A#3 .',
    'B3 _ D4 F#4 _ . E4 D4', 'A4 _ . F#4 _ E4 D4 .',
    'B3 D4 G4 _ A4 B4 _ .', 'A#4 _ F#4 _ . . F#3 A#3',
]
TUNE = [
    *CALL, *CALL[:3], 'F#4 _ _ . C#4 D4 E4 F#4',
    'B4 _ A4 F#4 _ E4 D4 .', 'C#4 E4 A4 _ B4 _ A4 G4',
    'G4 _ E4 C4 _ . E4 G4', 'F#4 _ _ . . . F#4 A4',
    # A longer legato phrase over the ravine.
    'B4 _ _ A4 B4 _ D5 _', 'A4 _ _ . F#4 _ E4 D4',
    'E4 _ G4 _ B4 C#5 D5 _', 'C#5 _ B4 _ . . F#4 A4',
    'B4 _ D5 _ E5 _ D5 B4', 'C#5 _ E5 _ A4 _ B4 C#5',
    'D5 _ A4 _ F#4 _ A4 _', 'A#4 _ _ . . . . .',
    # Bass drum and tuned stones exchange the theme in the crater.
    'B3 _ . F#4 . D4 . .', 'B3 _ . G4 . D4 . .',
    'C4 _ . G4 . E4 . G4', 'F#4 _ _ . . . F#3 A#3',
    *CALL[:3], 'F#4 _ C#4 D4 E4 F#4 G4 A#4',
    'B4 _ A4 F#4 _ . E4 D4', 'E4 _ . A4 _ B4 A4 E4',
    'G4 _ B4 D5 _ B4 A4 G4', 'F#4 _ _ . . . F#3 A#3',
]
# Glassy basalt bars answer the brass in its rests.
ANSWERS = {
    1:'G5 D5 B4 G4', 3:'F#5 C#5 A#4 F#4', 5:'E5 F#5 A5',
    7:'A#4 C#5 E5 F#5', 9:'B4 D5 G5 B5', 11:'F#5 E5 C#5 A#4',
    13:'A5 E5 C#5', 15:'A#4 C#5 F#5 A#5',
    17:'F#5 D5 A4', 19:'B4 D5 F#5 A5', 23:'F#5 E5 C#5 A#4',
    24:'B4 F#4 D4 B3', 25:'D5 B4 G4 D4', 26:'G5 E5 C5 G4',
    29:'D5 G5 B5', 31:'C#5 E5 F#5', 33:'E5 A5 C#6',
    35:'C#5 A#4 F#4',
}
# Reharmonize the refrain with a second horn. Leave room at the pickups.
COUNTER = [
    'F#3 _ B3 D4 _ . C#4 B3', 'G3 _ . G3 A3 B3 _ .',
    'B3 _ E4 G4 _ F#4 E4 B3', 'C#4 _ A#3 B3 C#4 D4 E4 F#4',
    'F#4 _ E4 D4 _ . C#4 B3', 'C#4 _ . E4 _ G4 E4 C#4',
    'D4 _ G4 B4 _ G4 F#4 D4', 'C#4 _ _ . . . . .',
]


@lru_cache(maxsize=768)
def instrument(name, midi, length, variant):
    duration = STEP*length
    release = {'brass':.14, 'string':.24, 'stone':.52, 'reed':.15,
               'tine':.48, 'bass':.053, 'spiccato':.082}[name]
    f = 440*2**((midi-69+U(-.025,.025))/12)
    t = score.time(duration+release)
    p = TAU*f*t
    if name == 'bass':
        # Short bridge pickup, growling upper string and clean octave below.
        q = p + .58*(1-np.exp(-t*51))
        y = np.sin(q) + .58*np.sin(2*q) + .27*np.sin(3*q)*np.exp(-t*4.2)
        y += (.32*np.sin(4*q)+.18*np.sin(5.005*q))*np.exp(-t*7)
        y += .064*score.band(t,1180,1740)*np.exp(-t*105)
        return np.tanh(1.54*y)*np.exp(-t*1.1)*score.swell(t,.004,duration,release)
    if name in ('stone','tine'):
        # The bars have an inharmonic attack. An air column under each one
        # reinforces its fundamental, while the top modes die out quickly.
        stone = name=='stone'
        modes = ((1,1,4.2),(1.996,.26,10),(3.97,.54,22),(7.73,.19,37),
                 (10.19,.109,57)) if stone else (
                 (1,.73,3.1),(1.007,.49,3.7),(2.018,.3,6),
                 (2.81,.19,9),(4.213,.16,16),(6.91,.115,24))
        y = np.zeros_like(t)
        for ratio,amp,decay in modes:
            if ratio*f < RATE*.446:
                y += amp*np.sin(ratio*p+.21*np.exp(-t*80)*np.sin(p))*np.exp(-t*decay)
        y += .19*score.band(t,2160,2890)*np.exp(-t*104)
        return y*score.swell(t,.0019,duration,release)
    breath = score.band(t,2010,3200)
    wobble = np.sin(TAU*U(4.5,5.6)*t)*np.clip((t-.04)*4,0,1)
    if name in ('brass','reed'):
        pitch = -.052*np.exp(-t*68)+.005*wobble+.019*breath
        q = p+TAU*f*np.cumsum(pitch)/RATE
        if name=='brass':
            # Lip tension tightens into the note. The pressure wave
            # progressively steepens toward the flare of the bell.
            air = np.minimum(1,t*30)*(.97+.47*np.exp(-t*8))
            wave = q+.66*air*np.sin(q)
            y = np.sin(wave+.23*np.sin(wave))+.42*np.sin(2.001*q)
            y += air*(.37*np.sin(3*q)+.206*np.sin(4*q)+.135*np.sin(5*q)+.118*np.sin(7*q))
            y += (.084*np.sin(6*q)+.081*np.sin(8*q)+.066*np.sin(9*q))*air**3
            y += .35*np.sin(.994*q+.39*np.sin(q*.994))+.11*np.sin(3.012*q)
            y += .084*breath*np.exp(-t*31)
        else:
            # Bright reed reply between peaks of brass.
            y = np.sin(q+.17*np.sin(2*q))+.21*np.sin(2*q)+.28*np.sin(3*q)
            y += .084*np.sin(5*q)+(.042+.1*np.exp(-t*41))*breath
        return y*(1+.064*wobble)*score.swell(t,.024,duration,release)
    # A small desk of staggered bows with a dry rosin transient.
    y = np.zeros_like(t)
    for ratio in (.994,.998,1.005):
        q = p*ratio + U(0,TAU) + .0016*f*np.sin(TAU*U(4.7,5.8)*t)
        y += np.sin(q)+.54*np.sin(2*q)+.41*np.sin(3*q)+.29*np.sin(4*q)
        y += .18*np.sin(5*q)+.095*np.sin(6*q)+.097*np.sin(8*q)
    short = name=='spiccato'
    y = .49*y + (.094 if short else .043)*breath
    if short:
        y *= np.exp(-t*6)
    return y*score.swell(t,.013 if short else .14,duration,release)


@lru_cache(maxsize=72)
def percussion(name, variant):
    p = U(.964,1.036)
    if name in ('thunder','hide','frame'):
        # Large drumhead and coupled wooden shell. Unequal damping on
        # the circular membrane modes lets each roll thin out quickly.
        f = {'thunder':69,'hide':115,'frame':202}[name]*p
        t = score.time(.8)
        q = TAU*(f*t + .92*(1-np.exp(-t/.018))+.34*(1-np.exp(-t/.004)))
        y = np.zeros_like(t)
        for ratio,a,d in [(1,.88,7),(1.59,.49,11),(2.14,.36,18),(2.29,.18,23),(3.61,.16,44)]:
            y += a*np.sin(q*ratio)*np.exp(-t*d*(f/90)**.55)
        y += .42*score.band(t,1520,2150)*np.exp(-t*73)
        y += .34*score.band(t,3440,2680)*np.exp(-t*143)
        y += .25*np.sin(4.88*q)*np.exp(-t*37)
        y += .18*score.band(t,460,541)*np.exp(-t*34)
        y = np.tanh(y*1.31)
    elif name=='gong':
        # An asymmetric bronze gong. The fundamental drops as the metal
        # relaxes, then separate beating modes bloom behind the impact.
        t = score.time(2.37)
        q = TAU*(123.471*t+.76*(1-np.exp(-t/.084)))
        y = .26*score.band(t,1780,2910)*np.exp(-t*18)
        y += .63*score.band(t,132,210)*np.exp(-t*4.7)
        for r,a in [(1,.67),(1.006,.45),(1.482,.39),(2.01,.43),(2.372,.18),
                    (3.051,.164),(3.989,.27),(5.337,.155),(7.281,.089)]:
            rise = 1-np.exp(-t*U(7,17)/r)
            y += a*rise*np.sin(q*r+.38*np.sin(.91*q))*np.exp(-t*(1.95+.15*r))
    elif name=='anvil':
        t = score.time(.56)
        y = .31*score.band(t,4010,4900)*np.exp(-t*100)
        for freq,gain in ((1027,.34),(1789,.42),(2715,.37),(4210,.28),(6361,.16)):
            y += gain*np.sin(TAU*freq*p*t)*np.exp(-t*U(13,29))
    elif name=='vent':
        # A rising steam plume peppered with short, rapidly detuning pops.
        t = score.time(1.68)
        x = t/t[-1]
        y = (.52*score.band(t,175,295)*(1-x)+.27*score.band(t,740,940)
             + .39*score.band(t,3950,5000)*x)
        y *= x**2
        for start in U(0,1.52,74):
            k = round(start*RATE)
            z = t[:round(RATE*.135)]
            phase = TAU*U(210,1330)*(z+.021*(1-np.exp(-z/.028)))
            y[k:k+len(z)] += .22*np.sin(phase)*np.exp(-z*43)*np.minimum(1,z*600)
    else:
        return score.drum(name,variant)
    return y*np.minimum(1,t*1400)*np.minimum(1,(t[-1]-t)*43)


class Track(score.Stem):
    def play(self, at, name, key, size, level, pan=0):
        amp = {'brass':.31,'stone':.38,'string':.47,'spiccato':.24,
               'reed':.39,'bass':.049,'tine':.57}[name]
        y = instrument(name,key,size,score.rng.integers(3))
        tap = .146 if name in ('tine','stone','reed') else 0
        self.event(at*STEP/score.BEAT,y,level,pan,amp,tap)

    def hit(self, at, name, level, pan=0):
        wet = {'kick':.031,'thunder':.104,'shake':.09,'anvil':.42,'vent':.21}.get(name,.26)
        y = percussion(name,score.rng.integers(6))
        self.event(at*STEP/score.BEAT,y,level,pan,wet,drift=.001 if name=='kick' else .004)

    def mix(self):
        # Canyon walls send the answering mallets back on a dotted eighth.
        # The dry tap, diffuse tail and early reflections all wrap the loop.
        echo = np.roll(self.tap[::-1],round(3*STEP*RATE),axis=1)
        self.dry += echo+.4*np.roll(echo[::-1],round(3*STEP*RATE),axis=1)
        t = score.time(1.63)
        for i in (0,1):
            ir = score.band(t,1610,3700)*np.exp(-t*5.3)*np.clip((t-.028)*43,0,1)
            ir *= .56/np.linalg.norm(ir)
            for ms,gain in ((29,.29),(53,-.36),(92,.27),(136,.174)):
                ir[round((ms+U(-5,5))*.001*RATE)] += gain
            src = self.room[i]+.23*self.room[1-i]+echo[i]
            self.dry[i] += np.fft.irfft(np.fft.rfft(src)*np.fft.rfft(ir,score.LENGTH))
        return self.dry


def melody(main, eruption, bar):
    at = bar*16
    row = TUNE[bar].split()
    assert len(row) == 8
    for i,token in enumerate(row):
        if token in ('_','.'):
            continue
        pitch = score.note(token)
        n = 1
        while i+n<8 and row[i+n]=='_':
            n += 1
        size = n*2-.28
        pos = at+i*2+(.055 if i%2 else 0)
        weight = (1.07 if i==0 else 1 if i%2 else .96)*(.93 if n==1 else 1)
        if 24<=bar<27:
            main.play(pos,'stone',pitch,n*2,.71*weight,-.19)
            main.play(pos,'tine',pitch+12,n*2,.29*weight,.36)
        elif 16<=bar<24:
            main.play(pos,'reed',pitch,size,.59*weight,.09)
            main.play(pos,'brass',pitch-12,size,.346*weight,-.25)
        else:
            main.play(pos,'brass',pitch,size,.525*weight,-.089)
            main.play(pos,'stone',pitch+12,1.8,.276*weight,.35)
            if 8<=bar<16 or bar>=28:
                main.play(pos,'reed',pitch+12,size,.195*weight,.29)
        if bar in (0,2,4,8,10,12,28,30,32) and i in (0,3):
            main.play(pos+.031,'brass',pitch-12,size,.279,-.32)
        if bar>=28:
            answer = COUNTER[bar-28].split()[i]
            if answer not in ('.','_'):
                main.play(pos+.049,'brass',score.note(answer),size,.288,-.4)
        if n>1 or i==0:
            eruption.play(pos,'tine',pitch+12,2.34,.18*weight,.41)
    if bar in ANSWERS:
        notes = score.chord(ANSWERS[bar])
        start = 7 if bar%4==3 and bar<24 else 12
        for i,key in enumerate(notes):
            pos = at+start+i
            main.play(pos,'stone',key,1.28,.31-i*.024,.69-i*.29)
            main.play(pos,'tine',key-12,1.9,.156,.56-i*.16)


def rhythm(main, eruption, bar):
    at = bar*16
    ridge = 16<=bar<20
    solo = 24<=bar<28
    # The skin drums accent 3+3+2. Kick, sticks and shorter answering
    # strokes push against them, swapping positions between measures.
    kick = [0,6,8,14] if bar%2==0 else [0,3,6,10]
    if ridge or solo:
        kick = [0,10]
    for pos in kick:
        main.hit(at+pos,'kick',.89 if not pos else .68)
    pattern = [(0,'thunder',.79),(6,'hide',.74),(12,'thunder',.69)]
    if bar%2:
        pattern = [(0,'thunder',.83),(6,'thunder',.58),(12,'hide',.77)]
    if not ridge:
        for pos,drum,level in pattern:
            main.hit(at+pos,drum,level*1.18,-.24 if drum=='thunder' else .47)
            if pos in (0,12):
                main.hit(at+pos-.209,'hide',.246,.49 if pos else -.53)
    for pos in ([8] if ridge or solo else [4,12]):
        main.hit(at+pos+.028,'snare',.51 if pos!=4 else .46,.08)
        main.hit(at+pos+.047,'frame',.384,-.42)
    if bar%2:
        main.hit(at+7,'anvil',.25,.55)
        main.hit(at+11,'rim',.37,-.42)
    else:
        main.hit(at+3,'frame',.32,.44)
        main.hit(at+10,'rim',.29,-.54)
    for j in range(8):
        pos = at+2*j
        if not solo:
            main.hit(pos-.104,'shake',.116 if j%2 else .068,.58)
            if not ridge:
                main.hit(pos,'open' if j==7 and bar%2 else 'hat',.104,-.61)
        eruption.hit(pos+.91,'shake',.098 if j%2 else .137,-.48)
        if j%2:
            eruption.hit(pos,'hat',.127,.49)
    if bar in (0,8,24,28):
        main.hit(at,'gong',.55,-.28)
        main.hit(at+.074,'gong',.41,.48)
    if bar in (0,8,16,24,28,32):
        main.hit(at,'splash',.282,-.44)
    if bar in (7,15,23,27,35):
        main.hit(at,'vent',.36,.4)
        eruption.hit(at,'vent',.194,-.4)
    if bar==27:
        # Timpani swell cut short to leave a breath before the reprise.
        for i in range(10):
            main.hit(at+i,'hide' if i%2 else 'thunder',.29+.057*i,-.39 if i%2 else .41)
    elif bar%4==3 or solo:
        strokes = ['frame','hide','frame','hide','thunder','thunder']
        for i,drum in enumerate(strokes):
            main.hit(at+10+i,drum,.237+i*.071,.55-i*.173)
    for i,pos in enumerate([2,5,8,10,13,15] if bar%2 else [0,3,6,9,10,14]):
        if bar==27 and pos>10:
            continue
        eruption.hit(at+pos,['hide','frame','hide','rim','frame','hide'][i],
                     .34 if i%2 else .49,-.57 if i%2 else .46)


def backing(main, eruption, bar):
    at = 16*bar
    root,fifth,*ch = score.chord(CHORDS[CHANGES[bar]])
    nxt = score.note(CHORDS[CHANGES[(bar+1)%len(CHANGES)]].split()[0])
    solo = 24<=bar<28
    # The offbeat octaves keep the bass audible above the low drums.
    line = [(0,root,4.9,.83),(6,root+12,1.42,.48),(8,root,3.16,.74),(12,fifth,1.68,.53)]
    if bar%2:
        line = [(0,root,2.75,.83),(3,root+12,1.79,.45),(6,fifth,1.38,.55),
                (8,root,3.14,.74),(12,root,1.65,.6)]
    if solo:
        line = [(0,root,5.72,.89),(8,root+12,2.78,.57)]
    if bar%4!=3:
        line.append((14,nxt-1 if bar%2 else root+12,1.53,.49))
    for pos,key,size,gain in line:
        main.play(at+pos,'bass',key,size,gain)
    if not solo:
        # Holds bridge the gaps between phrases. Lower strings snap back
        # against the main drums in a staggered pattern on either side.
        for i,key in enumerate(ch):
            if 16<=bar<24 or bar>=28 or i<3:
                main.play(at-.092,'string',key,15.72,.136 if 16<=bar<24 else .091,.7 if i%2 else -.69)
        if not 16<=bar<20:
            for pos in ([2,6,10,14] if bar%2 else [0,6,12]):
                for i in [0,1,2]:
                    main.play(at+pos,'spiccato',ch[i],1.57,.204,-.61+i*.17)
    # Double-time strings trace the chord while the bass rests.
    for i,index in enumerate((0,1,2,1,3,1,2,1)):
        if bar==27 and i>4:
            break
        eruption.play(at+i*2,'spiccato',ch[index]+12,1.41,.297,-.58)
        if not solo:
            eruption.play(at+i*2+1,'stone',ch[3-index]+12,1.12,.206,.62)
    for pos in ([3,11] if bar%2 else [4,10,14]):
        if bar==27 and pos>9:
            break
        for i in range(3):
            eruption.play(at+pos,'brass',ch[i],1.78,.168,.44-i*.18)


def render():
    score.rng.bit_generator.state = np.random.default_rng(SEED).bit_generator.state
    score.drum.cache_clear()
    instrument.cache_clear()
    percussion.cache_clear()
    score.BANK.mkdir(exist_ok=True)
    main,eruption = Track(),Track()
    for bar in range(len(CHANGES)):
        melody(main,eruption,bar)
        rhythm(main,eruption,bar)
        backing(main,eruption,bar)
    score.save(main,'cinder',-16.8)
    score.save(eruption,'eruption',-22)


if __name__=='__main__':
    render()
