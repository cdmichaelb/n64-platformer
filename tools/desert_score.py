"""Race the Mirage, Sunscar Sands. Render with python tools/desert_score.py.

32 bars of 4/4 at 128 BPM. The two 60-second stems share a downbeat.
The separate wind loop is packaged with the ambience by foley.py.
"""
from functools import lru_cache

import numpy as np

if __package__:
    from . import score
else:
    import score


def sandstorm(rng):
    """Twelve seconds of wind lifting sand, mono at the effects bank rate."""
    rate = 44100
    t = np.arange(12*rate) / rate
    hz = np.fft.rfftfreq(len(t), 1/rate)

    def wind(center, width):
        spectrum = np.fft.rfft(rng.normal(size=len(t)))
        spectrum *= np.exp(-1.386*((hz-center)/width)**2)
        spectrum[0] = 0
        band = np.fft.irfft(spectrum)
        return band / np.std(band)

    # All modulation periods divide the loop. A narrow whistling resonance
    # rises with wind speed, and the grit follows after each gust.
    angle = score.TAU*t/12
    a, b, c = rng.uniform(0, score.TAU, 3)
    gust = .54+.26*np.sin(2*angle+a)+.13*np.cos(5*angle+b)+.07*np.cos(13*angle+c)
    s = .32*wind(151,158) + (.17+.39*gust)*wind(432,457)
    s += .22*((1-gust)*wind(540,32) + gust*wind(677,45))
    grit = .34*wind(3210,3820) + .18*wind(6240,4940)*wind(46,51)
    s += np.roll(gust, round(.22*rate))**2 * grit
    return s


# The E pedal and the semitone above it frame the opening call. The flute
# rides up through A minor into C major, then finds G sharp again at the turn.
VOICES = {
    'E':   'E2 B2 E3 G#3 B3 E4',
    'E7':  'E2 B2 D3 G#3 B3 E4',
    'F/E': 'E2 B2 F3 A3 C4 F4',
    'Dm':  'D2 A2 F3 A3 D4 F4',
    'F':   'F2 C3 F3 A3 C4 E4',
    'Am':  'A1 E2 E3 A3 C4 E4',
    'C':   'C2 G2 G3 C4 E4 G4',
    'G':   'G1 D2 D3 G3 B3 D4',
    'Bdim':'B1 F2 D3 F3 A3 D4',
}
CHANGES = (
    'E F/E Dm E E Am F E7 '
    'E F/E Dm E7 Am G F E7 '
    'Am C F G Am Dm Bdim E7 '
    'E F/E Dm E Am G F E7'
).split()
assert len(CHANGES)*4*score.BEAT == 60

# Eight pulses to a bar. A slash steals the first sixteenth for an ornament.
HOOK = [
    'E4 _ F4 G#4 _ B4 A4 G#4', 'A4 _ F4 E4 _ . . .',
    'D4 _ F4 A4 _ D5 C5 A4', 'G#4 _ E4 _ . . B3 D4',
    'E4 _ F4 G#4 _ B4 D5 B4', 'C5 _ B4 A4 _ E4 . .',
    'F4 A4 C5 _ B4 A4 G#4 F4', 'E4 _ _ . . . B3 D4',
]
TUNE = [
    *HOOK,
    *HOOK[:3], 'G#4 _ E4 _ D4 E4 F4 G#4',
    'A4 _ C5 E5 _ D5 C5 B4', 'B4 _ G4 D4 _ . G4 A4',
    'C5 A4 F4 _ A4 _ G#4 F4', 'E4 _ _ . . . E4 G#4',
    # Wide legato bridge, then a drum break under the lute.
    'A4 _ _ E5 _ D5 C5 B4', 'C5 _ G4 _ . . C5 E5',
    'F5 _ E5 C5 _ A4 B4 C5', 'B4 _ _ D5 _ . E5 D5',
    'C5 _ B4 A4 _ . E4 A4', 'D5 _ A4 F4 _ . D4 F4',
    'B3 D4 F4 A4 _ D5 C5 A4', 'B4 _ _ . . . D4 B3',
    'E4 _ F4 A4/G#4 _ B4 A4 G#4', *HOOK[1:4],
    'A4 _ C5 E5 _ D5 C5 A4', 'B4 _ G4 D5 _ C5 B4 G4',
    'A4 C5 F5 _ E5 D5 C5 A4', 'G#4 _ E4 _ . . B3 D4',
]
REPLIES = {
    1:'C5 A4 F4 A4', 3:'B4 G#4 F4 E4', 5:'A4 B4 C5', 7:'B4 D5 B4 G#4',
    9:'F4 A4 C5 A4', 13:'G4 B4 D5', 15:'G#4 B4 D5 E5',
    17:'G4 C5 G4', 19:'D5 B4 G4', 21:'A4 F4 D4', 23:'E4 F4 G#4 B4',
    25:'C5 A4 F4 A4', 27:'B4 G#4 F4 E4', 31:'B4 G#4 F4 E4',
}


@lru_cache(maxsize=512)
def voice(name, key, beats, take):
    duration = score.BEAT*beats
    if name in ('bass','pad'):
        return score.voice(name,key,duration,take)
    release = {'lute':.26,'pipe':.093,'bell':.64}[name]
    t = score.time(duration+release)
    f = 440*2**((key-69+score.uniform(-.028,.028))/12)
    p = score.TAU*f*t
    if name == 'lute':
        # A double course of gut strings. The plectrum sweeps the second
        # string a few milliseconds later, exciting the same wooden bowl.
        y = np.zeros_like(t)
        position = score.uniform(.138,.21)
        lag = score.uniform(.0021,.0048)
        for n in range(1,12):
            if f*n > score.RATE*.44:
                break
            q = p*n*(1+.000072*n*n)
            amp = 1.52*np.sin(np.pi*n*position)/n**1.28
            pair = np.cos(q) + .69*np.cos(q*1.004-n*score.TAU*f*lag)*np.clip((t-lag)*1100,0,1)
            y += amp*pair*np.exp(-t*(3.3+n*.99))
        y += .13*score.band(t,2260,3410)*np.exp(-t*61)
        y += (.13*np.sin(score.TAU*283*t)+.1*np.sin(score.TAU*457*t))*np.exp(-t*39)
        return np.tanh(y)*score.swell(t,.0017,duration,release)
    if name == 'pipe':
        # Airy reed flute. Tongue the start of each note, then gradually
        # open the tone and let vibrato take hold only on the longer notes.
        air = score.band(t,2530,3200)
        vibrato = np.sin(score.TAU*score.uniform(4.6,5.4)*t)*np.clip((t-.08)*6,0,1)
        pitch = .0056*vibrato-.045*np.exp(-t*54)+.026*air
        q = p+score.TAU*f*np.cumsum(pitch)/score.RATE
        y = np.sin(q+.16*np.sin(2*q))+.19*np.sin(2*q)+.17*np.sin(3*q)
        y += .085*np.sin(5*q)+.041*np.sin(7*q)
        y += air*(.043+.15*np.exp(-t*33))
        return y*(1+.075*vibrato)*score.swell(t,.018,duration,release)
    # Small hammered brass cups with two close fundamentals.
    y = np.zeros_like(t)
    for ratio,amp,decay in [(1,.8,3.8),(1.007,.33,5),(2.02,.23,7),(2.69,.19,12),(4.73,.14,20)]:
        y += amp*np.sin(p*ratio)*np.exp(-t*decay)
    return y*score.swell(t,.002,duration,release)


@lru_cache(maxsize=36)
def stroke(name,take):
    if name not in ('dum','tek','slap'):
        return score.drum(name,take)
    # Palm in the centre, finger at the rim, or a flat muted slap. The
    # higher finger strikes favour transverse modes over the drum's bass.
    f,life,edge = {'dum':(97,.126,.26),'tek':(245,.068,.81),'slap':(166,.046,.93)}[name]
    t = score.time(.79)
    q = score.TAU*(f*t*score.uniform(.967,1.033) + .78*(1-np.exp(-t*106)))
    y = np.sin(q)*np.exp(-t/life)
    for r,amp,k in [(1.59,.89,1.37),(2.14,.61,1.87),(2.3,.38,2),(3.62,.31,3.8)]:
        y += edge*amp*np.sin(q*r)*np.exp(-t*k/life)
    y += edge*score.band(t,2960,4210)*np.exp(-t*(46 if name=='slap' else 108))
    y += .32*score.band(t,813,1210)*np.exp(-t*57)
    return np.tanh(y*1.22)*np.clip(t*2400,0,1)*np.clip((t[-1]-t)*35,0,1)


class Track(score.Stem):
    def play(self, beat, name, pitch, beats, gain, pan=0):
        y = voice(name,pitch,beats,score.rng.integers(3))
        wet = {'lute':.27,'pipe':.42,'bell':.39,'bass':.052,'pad':.46}[name]
        tap = {'lute':.094,'pipe':.14,'bell':.17}.get(name,0)
        self.event(beat,y,gain,pan,wet,tap)

    def hit(self, beat, name, gain, pan=0):
        y = stroke(name,score.rng.integers(6))
        wet = {'kick':.04,'dum':.15,'shake':.11}.get(name,.26)
        self.event(beat,y,gain,pan,wet,drift=.002 if name=='kick' else .005)


def lead(main, wind, bar):
    at = 4*bar
    row = TUNE[bar].split()
    assert len(row)==8
    for j,token in enumerate(row):
        if token in ('.','_'):
            continue
        pos = at+j*.5
        end = j+1
        while end<8 and row[end]=='_':
            end += 1
        length = (end-j)*.5-.082
        if '/' in token:
            grace,token = token.split('/')
            main.play(pos,'pipe',score.note(grace),.19,.31,-.08)
            length -= .25
            pos += .25
        key = score.note(token)
        weight = 1.07 if j==0 else .93 if length<.5 else 1
        # Trade the same call between plectrum and flute, with a short
        # burst of tremolo on the sustained notes of the lute solo.
        if bar in (0,1,4,5,20,21,22,23):
            main.play(pos,'lute',key,length,.93*weight,-.092)
            if length>.8:
                for n in range(1,round(length*4)):
                    main.play(pos+n*.25,'lute',key,.2,.43-.04*n,.06)
            main.play(pos,'bell',key,.34,.21*weight,.27)
        else:
            main.play(pos,'pipe',key,length,.476*weight,-.065)
            if 8<=bar<16 or bar>=24:
                main.play(pos,'lute',key-12,length,.46*weight,.19)
        if j==0 or length>.6:
            wind.play(pos,'bell',key+12,.32,.22*weight,.43)
    if bar in REPLIES:
        notes = score.chord(REPLIES[bar])
        start = 2 if bar%4==3 or 16<=bar<24 else 3
        for j,key in enumerate(notes):
            pos = at+start+j*.25
            main.play(pos,'lute',key,.45,.43,.54)
            main.play(pos,'bell',key+12,.27,.18,.31)


def rhythm(main,wind,bar):
    start = 4*bar
    # Answer the low open palm with a pair of high, delayed fingertips.
    pattern = 'D..t..D.t..tS.t.' if bar%2==0 else 'D.t.S..tD.D.t..t'
    if 16<=bar<20:
        pattern = 'D....t..D..tS...'
    if bar%4==3:
        pattern = pattern[:10] + 'tSttDD'
    for n,letter in enumerate(pattern):
        if letter=='.':
            continue
        name,level,pan = {'D':('dum',.85,-.16),'t':('tek',.42,.38),'S':('slap',.62,-.37)}[letter]
        pos = start+n*.25+(.023 if n%2 else 0)
        main.hit(pos,name,level,pan)
        if letter=='S':
            main.hit(pos-.084,'tek',.25,.58)
    for j in (0,2) if 16<=bar<20 else (0,1.5,2,3.5):
        main.hit(start+j,'kick',.67 if j%1==0 else .45)
    for j in range(8):
        main.hit(start+j*.5-.043,'shake',.146 if j%2 else .072,.6)
        wind.hit(start+j*.5+.217,'shake',.128 if j%2 else .083,-.64)
    for n in [1,4,7,9,11,14]:
        wind.hit(start+n*.25,'tek' if n%2 else 'dum',.38 if n%2 else .51,-.49 if n%2 else .51)
    if bar%8==0:
        main.hit(start,'splash',.266,-.49)
    if bar%8==7:
        # Reversed cymbal sweeps lift the end of each phrase into the next.
        rise = score.drum('splash',bar//8)[::-1]
        main.event(start+4-len(rise)/(score.RATE*score.BEAT),rise,.25,.47,.31)


def backing(main,wind,bar):
    at = bar*4
    root,fifth,*ch = score.chord(VOICES[CHANGES[bar]])
    bridge = 16<=bar<20
    line = [(0,root,1.23,.76),(1.5,fifth,.4,.54),(2,root,.71,.69),(3,root+12,.4,.49)]
    if bridge:
        line = [(0,root,1.67,.76),(2,fifth,1.47,.57)]
    elif bar%2:
        line += [(3.5,fifth,.38,.49)]
    for j,key,length,gain in line:
        main.play(at+j,'bass',key,length,gain)
    if not bridge:
        for j in (0,1.5,3) if bar%2==0 else (.5,2,2.75,3.5):
            for k,key in enumerate(ch[:3]):
                main.play(at+j+k*.027,'lute',key,.39,.255,-.61)
    if 8<=bar<20 or bar>=24:
        for i,key in enumerate(ch):
            main.play(at,'pad',key,3.89,.144 if bridge else .095,.66 if i%2 else -.66)
    # A second lute climbs through the arpeggio as the runner accelerates.
    for n,k in enumerate((0,2,1,3,2,1,3,2)):
        wind.play(at+n*.5,'lute',ch[k]+12,.41,.46,.54)
        if n in (1,3,6):
            wind.play(at+n*.5+.25,'lute',ch[3-k]+12,.19,.29,-.47)
    for n in (1,2.5,3.5):
        for key in ch[1:]:
            wind.play(at+n,'lute',key,.36,.275,-.43)


def render():
    score.rng.bit_generator.state = np.random.default_rng(826221).bit_generator.state
    for fn in (score.voice,score.drum,voice,stroke):
        fn.cache_clear()
    score.BANK.mkdir(exist_ok=True)
    main,wind = Track(),Track()
    for bar in range(len(CHANGES)):
        lead(main,wind,bar)
        rhythm(main,wind,bar)
        backing(main,wind,bar)
    score.save(main,'desert',-16.8)
    score.save(wind,'sirocco',-22)


if __name__=='__main__':
    render()
