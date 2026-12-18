"""Instrument models for the five duets in island_scores.py."""
from functools import lru_cache

import numpy as np

if __package__:
    from . import score
else:
    import score


TAU = score.TAU
ROOM = {'accordion':.31, 'fiddle':.34, 'bamboo':.46, 'zither':.36,
        'glass':.48, 'choir':.57, 'harpsichord':.25, 'chime':.44, 'horn':.48}
TAIL = {'accordion':.11, 'fiddle':.12, 'bamboo':.127, 'zither':.48,
        'glass':.81, 'choir':.48, 'harpsichord':.31, 'chime':1.1, 'horn':.22}


@lru_cache(maxsize=640)
def voice(name, key, duration, take):
    tail = TAIL[name]
    t = score.time(duration+tail)
    f = 440*2**((key-69+score.uniform(-.023,.023))/12)
    p = TAU*f*t

    if name=='accordion':
        # Two banks of reeds. The higher reed takes a little longer to
        # start up, and the pressure in the bellows follows the phrase.
        y = np.zeros_like(t)
        for n,amp in enumerate((1,.58,.21,.23,.115,.076,.067),1):
            pair = .63*np.sin(n*p*1.008)*np.clip((t-.007)*44,0,1)
            y += amp*(np.sin(n*p)+pair)
        pressure = 1+.08*np.sin(TAU*3.9*t)-.14*np.exp(-17*t)
        return np.tanh(y*.89)*pressure*score.swell(t,.015,duration,tail)

    if name=='fiddle':
        wobble = np.sin(TAU*score.uniform(5.3,6.1)*t)*np.clip((t-.09)*7,0,1)
        q = p+TAU*f*np.cumsum(.008*wobble-.021*np.exp(-52*t))/score.RATE
        # Emphasize partials nearest the bridge resonance.
        y = np.zeros_like(t)
        for n in range(1,13):
            amp = 1+.89*np.exp(-((f*n-2380)/770)**2)
            y += amp*np.sin(q*n)/n**1.29
        y += (.026+.095*np.exp(-55*t))*score.band(t,2080,2770)
        return y*score.swell(t,.026,duration,tail)

    if name=='bamboo':
        # Breath precedes the note. The air jet bends up with the player's
        # head and relaxes a little as the note dies away.
        air = score.band(t,2300,3800)
        wobble = np.sin(TAU*score.uniform(4.6,5.1)*t)*np.clip(5*t-.46,0,1)
        bend = -.122*np.exp(-46*t)+.012*wobble-.04*np.clip((t-duration)*12,0,1)
        q = p+TAU*f*np.cumsum(bend+.048*air)/score.RATE
        y = np.sin(q)+.195*np.sin(2*q)+.167*np.sin(3*q+.4)+.074*np.sin(5*q)
        y = y*(1+.1*wobble)*np.clip((t-.009)*56,0,1)
        y += air*(.058+.231*np.exp(-43*t))
        return y*score.swell(t,.012,duration,tail)

    if name in ('zither','harpsichord'):
        zither = name=='zither'
        y = np.zeros_like(t)
        pos = score.uniform(.15,.21) if zither else score.uniform(.113,.149)
        # Pressing down behind the movable bridge raises the zither string.
        if zither and duration>.28:
            p += TAU*f*np.cumsum(.023*np.exp(-((t-.23)/.074)**2))/score.RATE
        for n in range(1,17):
            if n*f>score.RATE*.45:
                break
            q = n*p*(1+.000094*n*n)
            amp = np.sin(n*np.pi*pos)/n**(1.29 if zither else 1.24)
            string = np.cos(q)
            if not zither:
                string += .51*np.cos(q*1.003+.19*n)
            y += amp*string*np.exp(-t*(3.4+n*(.95 if zither else .65)))
        y += .097*score.band(t,3050,4150)*np.exp(-t*121)
        y += .139*np.sin(TAU*(307 if zither else 523)*t)*np.exp(-t*42)
        return np.tanh(y*2.4)*score.swell(t,.0016,duration,tail)

    if name in ('glass','chime'):
        # A thin glass rim vibrates in close pairs. A struck metal tube
        # has a much stronger inharmonic attack and longer low partials.
        modes = ([(1,.76,2.3),(1.005,.34,3.1),(2.69,.19,6.8),(4.96,.12,11)] if name=='glass'
                 else [(.5,.19,2.7),(1,.64,2.4),(1.003,.31,2.9),(2.05,.22,5),
                       (2.74,.18,7),(3.93,.26,9),(5.61,.14,14),(8.34,.12,21)])
        y = np.zeros_like(t)
        for ratio,amp,decay in modes:
            if f*ratio<score.RATE*.45:
                y += amp*np.sin(p*ratio)*np.exp(-t*decay)
        y += .09*score.band(t,1770,2320)*np.exp(-t*84)
        return y*score.swell(t,.003,duration,tail)

    if name=='choir':
        # Three independent voices. Shape each vowel by the harmonics
        # nearest its two resonances, fading from an oo to a gentle ah.
        open_vowel = np.clip((t-.066)*2,0,1)
        y = np.zeros_like(t)
        for ratio in (.994,1,1.008):
            q = ratio*p+.38*np.sin(TAU*score.uniform(4.4,5.2)*t)+score.uniform(0,TAU)
            for n in range(1,9):
                freq = n*f
                oo = .88*np.exp(-((freq-390)/204)**2)+.37*np.exp(-((freq-940)/226)**2)
                ah = 1.1*np.exp(-((freq-740)/234)**2)+.46*np.exp(-((freq-1220)/270)**2)
                weight = .45/n+(oo+(ah-oo)*open_vowel)/n**.7
                y += weight*np.sin(q*n)
        return .43*y*score.swell(t,min(.112,duration*.49),duration,tail)

    if name=='horn':
        # A small section in unison. The brass opens into a brighter
        # tone after the first soft consonant of the attack.
        y = np.zeros_like(t)
        for ratio in (.994,.999,1.005):
            q = ratio*p-.68*(1-np.exp(-56*t))+score.uniform(-.41,.41)
            bright = .54+.46*(1-np.exp(-14*t))
            y += np.sin(q)+bright*(.51*np.sin(2*q)+.24*np.sin(3*q)+.153*np.sin(4*q))
            y += .092*np.sin(5*q)+.068*np.sin(6*q)
        return np.tanh(y*.47)*score.swell(t,.04,duration,tail)
    raise KeyError(name)


@lru_cache(maxsize=32)
def percussion(name, take):
    if name=='bubble':
        t = score.time(.29)
        f = score.uniform(530,1790)
        q = TAU*f*(t-.0072*(1-np.exp(-t*41)))
        y = np.sin(q)*np.exp(-t*32)
    elif name=='tick':
        t = score.time(.13)
        q = TAU*t*score.uniform(800,855)
        y = np.sin(q)+.73*np.sin(q*2.7)+.51*np.sin(q*3.26)
        y += .81*score.band(t,3100,4200)
        y *= np.exp(-t*97)
    else:
        t = score.time(.91)
        f = score.uniform(78,85) if name=='taiko' else score.uniform(57,61)
        q = TAU*(f*t+1.36*(1-np.exp(-t*52))+.49*(1-np.exp(-t*207)))
        y = np.sin(q)*np.exp(-t*6.9)+.55*np.sin(1.59*q)*np.exp(-t*11)
        y += (.31*np.sin(q*2.14)+.21*np.sin(q*3.61))*np.exp(-t*24)
        y += .32*score.band(t,680,1130)*np.exp(-t*61)
        y += .21*score.band(t,2240,3260)*np.exp(-t*126)
    return np.tanh(y)*np.clip(t*1830,0,1)*np.clip((t[-1]-t)*63,0,1)


class Track(score.Stem):
    def __init__(self, bpm):
        super().__init__()
        self.beat = 60/bpm

    def event(self, at, *args, **kwargs):
        # Leave 8 ms of the outgoing tail before the first downbeat so
        # timing variations never place a drum attack on the loop seam.
        super().event((at*self.beat+.008)/score.BEAT,*args,**kwargs)

    def play(self, beat, name, pitch, beats, gain, pan=0):
        if name not in ROOM:
            return super().play(beat,name,pitch,beats*self.beat/score.BEAT,gain,pan)
        y = voice(name,pitch,round(beats*self.beat,4),score.rng.integers(3))
        self.event(beat,y,gain,pan,ROOM[name])
        if name in ('glass','chime','bamboo','horn'):
            self.event(beat+.75,y,gain*.15,-pan,.4)

    def hit(self, beat, name, gain, pan=0):
        if name in ('taiko','boom','bubble','tick'):
            y = percussion(name,score.rng.integers(6))
            self.event(beat,y,gain,pan,.36 if name=='bubble' else .23)
        else:
            super().hit(beat,name,gain,pan)
