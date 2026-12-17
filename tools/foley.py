"""Kitewake. Render the effects, local emitters and artificial room responses.
Only numpy and the Python standard library. No audio inputs.
"""
from pathlib import Path
import json, wave
import numpy as np
if __package__:
    from .desert_score import sandstorm
else:
    from desert_score import sandstorm

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / "bank"
OUT = ROOT / "output"
BANK.mkdir(exist_ok=True)
OUT.mkdir(exist_ok=True)
R = 44100
tau = 2*np.pi
rng = np.random.default_rng(42650)
U = rng.uniform

def clock(duration):
    return np.arange(round(duration*R))/R

def env(t, attack, decay, start=0):
    a = np.maximum(0, t-start)
    return -np.expm1(-a/attack) * np.exp(-a/decay)

def tone(t, f, depth=0, fall=.03, phase=0):
    return np.sin(tau*(f*t+depth*fall*(1-np.exp(-t/fall)))+phase)

def noise(t, low, high, power=0):
    # Smooth band edges keep even very short clicks from ringing.
    n = len(t)
    f = np.maximum(1,np.fft.rfftfreq(n,1/R))
    spec = (f/1000)**power / np.sqrt((1+(low/f)**6)*(1+(f/high)**8))
    a = np.fft.irfft(np.fft.rfft(rng.standard_normal(n))*spec,n)
    return a / np.std(a)

def modes(t, base, ratios, gains, life, strike=.0006, drift=.008):
    # Different impact positions couple to different transverse / bending modes.
    ans = np.zeros_like(t)
    position = U(.16,.39)
    for k,(r,g) in enumerate(zip(ratios,gains)):
        coupling = .64+.36*abs(np.sin((k+1)*np.pi*position))
        f = base*r*U(1-drift,1+drift)
        ans += g*coupling*env(t,strike,life/(1+.32*k))*tone(t,f,f*.025,.004)
    return ans

def string(t, f, damp=.985):
    # Fractional-period plucked string. A filtered, lossy delay closes the loop.
    period = R/f
    n = int(period)
    fraction = period-n
    strand = rng.normal(size=n)
    strand -= strand.mean()
    out = np.empty(len(t))
    for i in range(0,len(t),n):
        out[i:i+n] = strand[:len(out[i:i+n])]
        strand = (1-fraction)*strand + fraction*np.roll(strand,1)
        strand = damp*(.22*np.roll(strand,-1)+.56*strand+.22*np.roll(strand,1))
    return out

def offset(x, delay):
    at = round(delay*R)
    y = np.zeros_like(x)
    if at<len(x):
        y[at:] = x[:len(x)-at]
    return y

def grains(t, n, width, start, band, decay, fall):
    # Debris, grass blades and droplets have independent short resonances.
    s = np.zeros(len(t))
    for a in np.sort(U(0,width,n)):
        i = round((a+start)*R)
        d = U(.4,1.7)*decay
        b = s[i:i+round(d*6*R)]
        q = t[:len(b)]
        f = U(*band)
        b += U(.3,1)*np.exp(-a/width)*tone(q, f, f*fall, d)*env(q,.0004,d)
    return s

def shoe(surface, land):
    t = clock(.64 if land else .4)
    p = U(.87,1.15)
    roll = U(.027,.06) * (.75 if land else 1)
    def contact(power):
        # Heel decelerates, sole flattens, toe pushes off.
        return power*env(t,.003,.019 if land else .016) + .68*env(t,.008,.033,roll)
    body = tone(t,(67 if land else 93)*p, 94,.016)*env(t,.0018,.053 if land else .033)
    upper = noise(t,105,335)*contact(1.4)
    s = body*(1.15 if land else .54) + upper*.27
    if surface == 'grass':
        s += .115*noise(t,370,2100,-.38)*contact(1.05)
        s += .14*noise(t,2300,8500,-.48)*env(t,.015,.039)
        s += .145*grains(t,144,.149,.006,(1400,7700),.002,-.23)
        s += .14*noise(t,800,6100,-.66)*env(t,.013,.043,roll+.009)
    elif surface == 'moss':
        # A deeper, damp bed of moss. Close wet fibres move after the impact.
        s *= .86
        s += .105*noise(t,270,1280,-.42)*contact(.7)
        s += .082*noise(t,1080,6800,-.72)*env(t,.011,.051,roll*.75)
        s += .102*grains(t,89,.132,.007,(660,3880),.0028,-.49)
        s += .071*grains(t,22,.071,roll,(350,1700),.004,-.62)
    elif surface == 'cap':
        # The taut surface gives, then recoils above short muted gill resonances.
        s *= .72
        s += .52*tone(t,179*p,135,.015)*env(t,.002,.044)
        s += modes(t,225*p,[1,1.53,2.23,3.98],[.3,.17,.08,.06],.04)
        s += .128*noise(t,915,3590,-.44)*contact(.96)
        s += .26*offset(tone(t,338*p,-183,.03)*env(t,.002,.028),roll)
        s += .098*grains(t,21,.043,roll,(600,1400),.003,-.58)
    elif surface == 'sand':
        s *= .67
        s += .24*noise(t,510,5300,-.35)*env(t,.007,.045,roll*.4)
        s += .14*grains(t,172,.144,roll,(1800,8100),.0016,-.12)
    elif surface == 'sandstone':
        s += modes(t,248*p,[1,1.67,2.32,3.75,5.91],[.49,.29,.21,.14,.084],.042)
        s += .21*noise(t,380,2600,-.58)*contact(.91)
        s += .14*grains(t,36,.096,roll,(1280,5600),.0028,-.21)
    elif surface == 'basalt':
        # Dense cooled lava, bright chipped edges over a dull contact.
        s += modes(t,207*p,[1,1.84,3.31,4.99,8.52],[.44,.27,.21,.14,.09],.051)
        s += .197*noise(t,330,3550,-.52)*contact(.94)
        s += .123*grains(t,26,.083,roll,(1600,6200),.0037,-.13)
    elif surface == 'crust':
        s *= .79
        s += modes(t,142*p,[1,1.56,2.41,4.1,7.72],[.47,.27,.19,.16,.11],.069)
        s += .22*noise(t,555,4750,-.53)*contact(.85)
        s += .165*grains(t,84,.108,.004,(590,5520),.003,-.36)
        s += .102*noise(t,1500,7100,-.52)*env(t,.006,.046,roll)
    elif surface == 'snow':
        # A muffled heel, then two bands of grain fracture as the crust
        # packs down. The softer scatter follows the pivot of the toe.
        s *= .66
        s += .33*noise(t,110,620,-.63)*contact(1.1)
        s += .21*noise(t,550,2900,-.41)*env(t,.008,.061)
        s += .095*noise(t,2050,7600,-.28)*env(t,.015,.052,roll)
        s += .167*grains(t,132,.119,.002,(520,3020),.0023,-.58)
        s += .104*grains(t,186,.144,roll,(1650,7300),.0016,-.32)
        s += .12*tone(t,504*p,244,.038)*env(t,.01,.033,roll)
    elif surface == 'ice':
        # Flexural modes of the sheet, heel chatter and the skate's edge.
        s *= 1 if land else .44
        s += (1 if land else .54)*modes(t,279*p,[1,1.73,2.93,5.18,9.01,13.8],
                   [.41,.23,.175,.12,.088,.068],.123 if land else .075)
        s += .18*noise(t,945,7800,-.53)*contact(.92)
        s += .174*noise(t,490,3720,-.36)*env(t,.008,.04,roll)
        s += .084*grains(t,33,.112,.015,(2240,7850),.0035,.14)
    elif surface == 'alloy':
        # The heel drives a steel plate and the toe excites its upper modes.
        plate = modes(t,184*p,[1,1.61,2.79,4.77,7.82,12.08,18.91],
                      [.51,.27,.25,.21,.14,.14,.085],.112 if land else .071)
        s += plate + .26*offset(plate,roll)
        s += .16*noise(t,610,4600,-.56)*contact(1.12)
        s += .11*grains(t,12,.042,.004,(1980,6300),.004,-.05)
    elif surface == 'grid':
        # Glass tiles with a short ringing edge over an elastic gasket.
        s += .29*tone(t,140*p,95,.024)*contact(.87)
        s += modes(t,455*p,[1,2.56,4.82,7.1,9.6],[.21,.21,.125,.07,.075],.077)
        s += .16*noise(t,890,6400,-.72)*contact(.85)
        s += .074*noise(t,1100,3100)*env(t,.011,.041,roll)
    elif surface == 'wood':
        # A hollow plank with a second joist and a faint nail rattle.
        b = modes(t,126*p,[1,1.72,2.39,4.75,7.6,12.2],[.53,.39,.31,.23,.18,.11],.047)
        s += b + offset(b,roll)*.29 + .183*noise(t,500,5600,-.5)*contact(1.2)
        s += .095*tone(t,695*p,161,.04)*env(t,.018,.033,roll)+.098*noise(t,230,1750,-.74)*env(t,.009,.034,roll)
        s += .17*grains(t,9,.039,.003,(2600,4000),.003,-.07)
    else:
        s += modes(t,281*p,[1,1.83,3.6,6.15,10.1],[.46,.38,.31,.29,.13],.034)
        s += .21*noise(t,530,3650,-.45)*contact(1.14)
        s += .26*grains(t,37,.082,roll,(1200,7100),.002,.03)
        s += .089*noise(t,720,5800,-.83)*env(t,.011,.043,roll)
    if land:
        s += .24*offset(upper,.073)+.18*noise(t,320,2100,-.55)*env(t,.009,.047,.049)
        s += .065*noise(t,2400,7100)*env(t,.011,.031,.092)
    return s

def air(t, duration, reverse=False):
    a = np.clip(t/duration,0,1)
    x = 1-a if reverse else a
    m = np.sin(np.pi*a)**1.6
    return m*(noise(t,78,385)*(1-x)*.85 + noise(t,325,1160)*.41 +
              noise(t,1200,7500,-.58)*x*.35)

def flight(kind):
    t = clock(.89)
    p = U(.91,1.08)
    gust = air(t,.27*p)
    flap = noise(t,180,1750,-.5)*env(t,.002,.028)
    if kind == "dash":
        a = air(t,.205*p,True)
        s = a*.57+offset(gust,.07)*.32
        s += .52*tone(t,61*p,169,.044)*env(t,.006,.069)
        s += .43*flap + .31*offset(flap,.057) + .16*offset(flap,.124)
        s += .28*noise(t,580,9400,-.58)*env(t,.006,.057,.016)
        return s
    if kind == "spring":
        # Steel flex + rope tension + an elastic upward chirp.
        phase = tau*(415*t - 320*.12*(1-np.exp(-t/.12)) + .16*np.sin(tau*15*t))*p
        return (.6*np.sin(phase+.6*np.sin(phase*2.37))*env(t,.004,.122)
            + .8*flap + .32*gust + .47*string(t,145*p)*env(t,.001,.17)
            + modes(t,437*p,[1,2.7,5.8],[.21,.19,.12],.19))
    double = kind == 'sail'
    f = (792 if double else 441)*p
    phase = tau*(f*t - f*.69*.116*(1-np.exp(-t/.116)))
    cloth = sum(offset(flap,d*p)*k for d,k in [(0,.65),(.028,.4),(.086,.27)])
    s = .48*cloth + .225*gust + .46*env(t,.002,.037)*tone(t,89*p,53,.021)
    s += .53*np.sin(phase + .37*np.sin(2.03*phase)*np.exp(-t/.09))*env(t,.01,.106)
    if double:
        s += .18*offset(air(t,.19*p, True),.15)
        s += .68*offset(cloth,.078) + .42*offset(string(t,880*p),.052)*env(t,.002,.13,.052)
    return s

def bell(t,f,life,bright):
    # Bronze bell with a beating pair of primaries, inharmonic upper modes and mallet.
    phase = tau*f*t
    bell = np.sin(phase+bright*.58*np.exp(-t/.058)*np.sin(phase*2.39))
    s = (bell+.22*np.sin(phase*1.003))*env(t,.0027,life)
    s += modes(t,f,[.5,1.5,2.012,2.71,4.1,5.44,6.59],
        [.21,.10,.27,.21*bright,.115,.09*bright,.04],life*.69,.001,.002)
    s += .16*noise(t,510,5300,-.4)*env(t,.0008,.011)
    return s

def cue(kind):
    t = clock({'ring':.67,'kite':1.94,'start':1.35,'flag':1.7,'win':4.35,
               'return':1.3,'click':.29,'open':.54}.get(kind,1))
    p = U(.996,1.004)
    bright = U(.73,1.25)
    if kind=='ring':
        note = bell(t,880*p,U(.102,.132),.38*bright)*(-np.expm1(-t/.008))
        # Very brief rim overtones separate the ring attack from the flautist.
        phase = tau*880*p*t
        note += bright*(.209*np.sin(phase*2.016)+.182*np.sin(phase*3.17)+
                        .107*np.sin(phase*4.29))*env(t,.0013,.032)
        return note + offset(bell(t,1318.51*p,.075,.47*bright),U(.047,.076))*U(.2,.36)
    if kind in ('click','open'):
        f = (376 if kind=='click' else 512)*p
        s = modes(t,f,[1,1.97,3.05,4.42],[1,.65,.28,.17],.061)
        s += noise(t,150,2200)*env(t,.001,.008)*.4
        return s if kind=='click' else s+.78*offset(bell(t,739.99,.076,bright),.073)
    notes = {
        "kite":[(0,74),(.066,78),(.135,81),(.208,86),(.341,90)],
        "flag":[(0,69),(.11,74),(.23,78),(.246,81)],
        "start":[(0,62),(.086,69),(.155,76),(.242,78)],
        "return":[(0,69),(.05,71),(.115,74)],
        "win":[(0,50),(0,66),(.117,69),(.234,74),(.468,71),(.7,73),(.935,50),(.935,62),(.95,74),(.96,78),(.98,81),(1.17,86)]
    }[kind]
    s = .21*air(t,.54)
    for delay,n in notes:
        f = 440*p*2**((n-69)/12)
        life = (.49 if delay<.9 else .78) if kind=='win' else .26
        b = bell(t,f,life,bright)*(.63 if n>81 else 1)
        b += .42*string(t,f*.5,.995)*env(t,.0017,.21)
        s += offset(b,delay)
    if kind=='win':
        s = offset(s,.15)*.79 + .94*finish_bell(t,293.665*p)
        s += offset(air(t,.82),.52)*.25 + offset(grains(t,83,.65,.1,(1900,5400),.04,-.015),.92)*.12
    return s


def water(t, amount):
    s = np.zeros_like(t)
    for _ in range(amount):
        a = rng.exponential(.16)
        i = round(a*R)
        b = s[i:i+int(.19*R)]
        q = t[:len(b)]
        f = np.exp(U(np.log(310),np.log(5400)))
        b += tone(q,f,-f*U(.21,.64),.012)*env(q,.0018,.015)*U(.05,.38)*np.exp(-a*3.3)
    return s

def finish_bell(t, f):
    # Cast bronze. Hum, strike, minor third, fifth, nominal and upper rim modes
    # split slightly with the orientation of the clapper and the foundry seam.
    b = np.zeros_like(t)
    for r, level, life in [(.5,.34,1.22),(1,1,.93),(1.19,.16,.46),(1.5,.31,.76),
                           (2.004,.69,.72),(2.66,.29,.41),(3.017,.22,.48),
                           (3.92,.23,.32),(4.91,.19,.23),(6.2,.106,.18),(7.78,.064,.16)]:
        freq = f*r
        split = U(.65,2.38)
        b += level*(tone(t,freq,freq*.009,.009) + .55*tone(t,freq+split))*env(t,.0014,life)
    b += .45*noise(t,520,6700,-.7)*env(t,.0015,.013)
    b += .25*offset(b,.104)+.16*offset(b,.189)+.09*offset(b,.276)
    return b

def splash():
    t = clock(1.8)
    s = .28*noise(t,85,305)*env(t,.006,.067) + .29*noise(t,380,1800)*env(t,.027,.123)
    s += .32*noise(t,1070,8900,-.43)*env(t,.054,.21,.025)
    s += .85*tone(t,97,195,.018)*env(t,.002,.024)
    s += .96*water(t,168)+.64*offset(water(t,58),.146)+.36*offset(water(t,88),.37)
    # A crown of spray falls back in progressively smaller splashes.
    for i in range(32):
        at=U(.11,.64)
        s += U(.18,.66)*np.exp(-4*at)*offset(noise(t,710,6100,-.46)*env(t,.002,.023),at)
    return s

def gull():
    t = clock(2.75)
    s = np.zeros_like(t)
    for i in range(rng.integers(1,4)):
        duration = U(.23,.56)
        x = t/duration
        pitch = U(660,903)*np.interp(x,[0,.17,.31,.66,1],[.74,1.02,1.09,1,.59])
        phase = tau*np.cumsum(pitch+15*np.sin(tau*31*t))/R
        s += offset((np.sin(phase+.46*np.sin(phase*2.04))+.25*np.sin(phase*2)+
                    .095*noise(t,880,3800))*np.sin(np.pi*np.minimum(1,x))**1.47, i*.61)
    return s

def lift_spore(ground):
    t = clock(.94 if ground else 1.19)
    p = U(.93,1.07)
    # The struck mushroom cap bends and returns to tension. The floating
    # spore opens in a lighter rising sweep with a spray of pitched particles.
    low, high = (104,391) if ground else (338,886)
    sweep = (low-high)*.11*(-np.expm1(-t/.11))
    ph = tau*p*(high*t+sweep+.088*np.sin(93*t)*np.exp(-11*t))
    life = .122 if ground else .085
    s = .51*np.sin(ph+.72*np.sin(ph*1.59)*np.exp(-24*t))*env(t,.002,life)
    s += .66*tone(t,87*p,147,.015)*env(t,.002,.043)
    s += .23*noise(t,181,2577,-.55)*env(t,.007,.051)
    s += .154*air(t,.33)
    s += grains(t,68,.162,.012,(1042,7100),.004,-.39)*.09
    if ground:
        s += modes(t,146*p,[1,1.71,2.2,4.5],[.37,.18,.14,.083],.093)
        s += .165*offset(air(t,.245),.082)
    else:
        for i,f in enumerate([739.99,880,1174.66,1479.98]):
            s += .263*offset(bell(t,f,.123,.39),.047*i+.026)
        s += .086*noise(t,1580,9070,-.46)*env(t,.08,.17)
    return s

def accelerator(kind):
    t = clock(1.07)
    p = U(.955,1.045)
    strike = modes(t,154*p,[1,1.54,3.11,7.48,13.21],[.77,.42,.31,.21,.14],.071)
    strike += .26*noise(t,260,5900,-.58)*env(t,.001,.031)
    if kind=='boost':
        # Turbine winds up under load then flies past in a rush of air.
        rotor = 128*p*(1+1.43*np.tanh(t*8)-.53*np.tanh((t-.4)*8))
        phase = tau*np.cumsum(rotor)/R
        jet = np.sin(phase+.53*np.sin(phase*2.003))+.18*np.sin(phase*3.02)
        s = .72*strike+.78*air(t,.63,True)+.33*jet*env(t,.047,.217)
        s += .39*noise(t,310,1800,-.45)*env(t,.026,.134)
        s += .69*tone(t,63*p,172,.087)*env(t,.009,.117)
        return s+.32*offset(air(t,.5),.21)
    if kind=='launch':
        # Piston release, pneumatic hiss, accelerating coil and recessed echo.
        coil = tone(t,680*p,-549*p,.164,1.08*tone(t,87*p,240,.046))
        s = strike+.51*air(t,.386)+.39*coil*env(t,.016,.124)
        s += .34*noise(t,760,6700,-.45)*env(t,.01,.104)
        s += .7*tone(t,71*p,161,.034)*env(t,.003,.079)
        return s+.19*offset(s,.086)
    if kind=='gate':
        # F sharp, retuned for consecutive links at runtime.
        a = 369.994
        carrier = tone(t,a,-a*.55,.024,(.16+1.27*np.exp(-t/.036))*tone(t,2*a*p))
        s = .48*carrier*env(t,.009,.226)+.32*tone(t,2*a)*env(t,.024,.162)
        s += .32*tone(t,a*.5,47,.035)*env(t,.008,.184)
        s += .235*air(t,.293)+.15*grains(t,33,.145,.028,(1700,4300),.011,.037)
        return s+.21*offset(s,.134)
    # Field collapse and data breaking up in packets.
    phase = tau*np.cumsum(53+435*p*np.exp(-t/.132))/R
    signal = np.sin(phase+1.29*np.sin(phase*1.54))
    gate = .32+.68*(np.sin(phase*.074)>-.24)
    s = gate*(.44*signal+.26*noise(t,220,2870,-.6))*env(t,.009,.201)
    s += .27*grains(t,127,.421,.015,(950,5400),.008,.32)
    s += .78*tone(t,58,83,.062)*env(t,.005,.112)
    return s+.19*offset(s,.118)

def winter(kind):
    t = clock(1.17)
    p = U(.934,1.066)
    if kind=='drift':
        # Large soft impact followed by a collapsing pile of powder.
        s = .95*tone(t,57*p,92,.036)*env(t,.005,.115)
        s += .72*noise(t,54,416,-.43)*env(t,.006,.124)
        s += .38*noise(t,386,3300,-.72)*env(t,.017,.105)
        s += .163*grains(t,290,.28,.021,(475,5800),.0042,-.48)
        s += .21*offset(air(t,.46,True),.128)
        return s+.115*noise(t,510,8600,-.33)*env(t,.053,.132,.156)
    if kind=='ski':
        # Compressed timber kicks into a soft rush of powder.
        s = modes(t,145*p,[1,1.81,2.83,5.1,9.7],[.66,.41,.32,.22,.14],.079)
        s += .58*tone(t,78*p,142,.028)*env(t,.002,.061)
        s += .41*tone(t,504*p,-344*p,.107,.62*tone(t,73*p))*env(t,.013,.115)
        s += .36*air(t,.386)+.128*grains(t,142,.185,.017,(980,6600),.0023,-.41)
        return s+.18*offset(bell(t,1174.66,.136,.51),.08)
    # Lift cue. A rising bloom of glass over a crystal spray, pitched in
    # three steps by the mixer when riding a row of snowflakes.
    f = 369.994*U(.998,1.002)
    s = .59*bell(t,f,.229,.45)+.31*offset(bell(t,2*f,.19,.59),U(.037,.049))
    s += .32*tone(t,2*f,-f,.037)*env(t,.009,.103)
    s += .21*air(t,.267)+.095*grains(t,60,.187,.038,(2020,8400),.008,.24)
    return s+.15*offset(s,.121)

def volcanic(kind):
    t = clock(.58 if kind=='crack' else 1.24)
    p = U(.92,1.09)
    if kind=='crack':
        # Several fast fractures with separate onsets and resonant lengths.
        fissure = noise(t,360,7800,-.21)
        s = .49*fissure*env(t,.0004,.019)
        s += .32*noise(t,124,605,-.33)*env(t,.002,.071)
        for at,weight in [(.026,.23),(.041,.34),(.089,.37),(.154,.13)]:
            s += weight*fissure*env(t,.0006,.011,at*p)
        for start in [0,U(.03,.056),U(.08,.12)]:
            chip = .41*modes(t,U(305,591),[1,1.81,3.14,5.57],[.5,.45,.33,.27],.037)
            s += offset(chip,start)*np.exp(-start*6)
        return s+.22*grains(t,86,.185,.006,(720,5900),.002,-.08)
    if kind=='crumble':
        # Slabs separate first, gravel follows, then a low rolling tail.
        s = .62*noise(t,60,370,-.41)*env(t,.022,.162)
        s += .37*noise(t,310,2690,-.46)*env(t,.019,.157)
        scree = noise(t,520,5440,-.4)
        for at in U(0,.51,36):
            s += U(.12,.65)*scree*env(t,.0008,U(.004,.017),at)*np.exp(-at*2)
        for start in sorted(U(0,.32,9)):
            rock = .57*modes(t,U(87,271),[1,1.68,3.79,6.31],[.75,.59,.31,.17],U(.042,.076))
            s += offset(rock,start)*np.exp(-start*2)
        return s+.205*grains(t,215,.578,.024,(250,4120),.006,-.1)
    if kind=='melt':
        s = .9*tone(t,54*p,151,.053)*env(t,.004,.139)
        s += .45*noise(t,60,465)*env(t,.013,.128)
        s += .275*noise(t,810,7100,-.36)*env(t,.03,.18,.052)
        s += .34*grains(t,159,.434,.031,(195,2040),.008,.51)
        return s+.17*offset(air(t,.47),.19)
    if kind=='vent':
        s = .8*tone(t,67*p,182,.037)*env(t,.003,.102)
        s += .54*noise(t,144,1190,-.54)*env(t,.012,.093)
        s += .36*noise(t,935,7170,-.64)*env(t,.02,.116,.013)
        s += .39*tone(t,634*p,-478*p,.18,.26*tone(t,47*p))*env(t,.009,.13)
        return s+.22*offset(air(t,.42),.045)
    # The thermal spirals upwards with a pitched fifth above the breath.
    f = 369.994*U(.998,1.002)
    phase = tau*f*(t-.032*(1-np.exp(-t/.057)))
    s = .5*np.sin(phase+.45*np.sin(2.001*phase))*env(t,.01,.184)
    s += .215*np.sin(phase*1.5)*env(t,.04,.148)
    s += .32*air(t,.29)+.16*grains(t,39,.186,.02,(1440,4930),.009,.25)
    return s+.24*offset(s,.137)

def bed(kind,duration):
    t = clock(duration+1)
    if kind=='magma':
        s = .39*noise(t,47,261,-.45)+.14*noise(t,253,2310,-.67)
        # Gas pockets burst through viscous lava. Small bubbles rise in
        # pitch more rapidly and leave fine crackling behind larger ones.
        for at in U(0,duration+.45,122):
            i=round(R*at)
            q=t[:int(.52*R)]
            f=U(74,322)
            drop=tone(q,f,-f*.45,.027)*env(q,.003,12/f)
            s[i:i+len(q)] += U(.19,.85)*drop
        s += .19*grains(t,1130,duration+1,0,(990,6340),.003,-.28)
    elif kind=='fumarole':
        pressure=.38+.62*(.5+.5*np.sin(tau*t*U(.16,.31)))**3
        s = pressure*(.43*noise(t,134,1010,-.43)+.32*noise(t,1360,5900,-.51))
        s += .21*pressure*np.sin(tau*U(360,516)*np.cumsum(1+.224*pressure)/R)
        s += .28*grains(t,562,duration+1,.002,(620,5300),.0038,.18)
    elif kind=='wind':
        gust = (.58+.23*np.sin(tau*t*.16)+.15*np.sin(tau*t*.37))**2
        s = .27*noise(t,51,387,-.36)+(.31+gust)*noise(t,249,1280,-.46)
        s += .44*gust*noise(t,1200,6200,-.84)
        phase = tau*U(235,316)*np.cumsum(1+.139*gust)/R
        s += .41*gust*np.sin(phase+.59*np.sin(2*phase))
    elif kind=='skate':
        # The edge glides under variable pressure. Speed and braking in
        # the live simulation drive playback rate and contact level.
        load = .79+.17*np.sin(12*t)+.115*np.sin(27.2*t)
        s = load*(.58*noise(t,295,1510,-.68)+.47*noise(t,1390,8100,-.53))
        s += .16*load*noise(t,3410,9700)*noise(t,34,89)
        s += .23*np.sin(tau*754*np.cumsum(1+.31*load)/R)
        s += .17*load*noise(t,1590,1920,-.45)*noise(t,19,56)
        s += .43*grains(t,1360,duration+1,0,(1020,7720),.0016,-.09)
    elif kind=='glacier':
        # Distant cracks propagate through the ice at different speeds.
        s = .112*noise(t,53,416,-.65)
        for at in (1.6,3.4,6.5,8.4):
            q = clock(1.48)
            call = modes(q,U(237,417),[1,1.68,3.41,5.22],[.43,.31,.14,.081],.34)
            call += .33*tone(q,U(98,184),U(322,799),.094)*env(q,.013,.22)
            a = round(R*at)
            s[a:a+len(q)] += call+.26*offset(call,.202)
    elif kind=='traffic':
        s = .31*noise(t,54,351,-.4)+.11*noise(t,335,2300,-.62)
        # Doppler shift and distance falloff of passing electric trains.
        for at in (1.7,4.4,8.2,10.2):
            v = U(21,43)
            x = v*(t-at)
            distance = np.hypot(x,U(7,16))
            phase = tau*U(128,211)*(t-distance/343)
            motor = .34*np.sin(phase+.37*np.sin(phase*2.03))+.15*np.sin(2*phase)
            s += (motor+.39*noise(t,123,1680,-.44))*(11/distance)**1.52
    elif kind=='relay':
        a = tau*73.416*t
        buzz = np.sin(a)+.38*np.sin(a*2.004)+.18*np.sin(a*4.002)
        s = buzz*(.48+.06*np.sin(tau*1.7*t))+.35*noise(t,94,558,-.62)
        s += .081*noise(t,1320,5500,-.76)*(.5+.47*np.cos(a))
    elif kind=='surf':
        wave = (.5+.38*np.sin(tau*t/5)+.11*np.sin(tau*t*.751))**2
        s = .62*noise(t,45,280,-.4)*(.42+wave)
        s += noise(t,175,1360,-.67)*(.29+.67*wave)
        s += .43*noise(t,1150,9200,-.9)*(.05+.94*np.roll(wave,int(.57*R)))
    elif kind=='breeze':
        gust = (.6+.23*np.sin(tau*t*.14)+.15*np.sin(tau*t*.46))
        s = noise(t,81,470,-.65)*gust+.59*noise(t,820,6600,-.9)*gust**2
        s += .21*noise(t,475,526)*gust**3
    elif kind=='crickets':
        s = noise(t,168,1060,-.63)*(.16+.06*np.sin(tau*t*.43))
        s += noise(t,444,4100,-.72)*.075
        # Irregular groups of chirps from several pitches in the canopy.
        for freq in [2261,3017,3710]:
            for start in U(0,duration,7):
                a=t[:round(.11*R)]
                part=tone(a,freq*U(.972,1.028),-88,.013)*np.sin(tau*a*4.55)**2
                for k in range(rng.integers(2,6)):
                    j=round((start+k*.126)*R)
                    s[j:j+len(a)] += part*U(.071,.29)
    elif kind=='pennant':
        s = noise(t,610,6200,-.69)*(.05+.03*np.sin(tau*t*.67))
        for i in range(81):
            s += offset(flapgrain(t),U(0,duration))
    else:
        s = .41*noise(t,93,410,-.7)+.12*noise(t,550,4000,-.65)
        for i in range(27):
            s += U(1.1,2.8)*offset(water(t,2),U(0,duration))
        s += .14*noise(t,169,179)+.13*noise(t,280,309)
    # Equal-power loop splice. Preserve the full natural modulation at the seam.
    a = np.linspace(0,np.pi/2,R)
    s[:R] = np.sin(a)*s[:R] + np.cos(a)*s[-R:]
    return s[:-R]

def flapgrain(t):
    s = np.zeros_like(t)
    a = t[:R//4]
    s[:len(a)] = noise(a,480,3960,-.64)*env(a,.008,U(.014,.029))*U(.08,.58)
    return s

def impulse(grotto):
    # Stereo image-source taps + increasingly diffuse, air-damped late reflections.
    t = clock(1.86 if grotto else .54)
    taps = [(11,.36),(22,-.27),(36,.23),(51,.19),(74,-.14),(105,.11)] if grotto else [
        (19,.28),(44,-.18),(79,.12),(114,.08)]
    outputs=[]
    for ch in range(2):
        x = np.zeros_like(t)
        for ms, level in taps:
            x[round((ms+U(-2,2))*R/1000)] = level*U(.8,1.14)
        for f,delay,rt60,amp in [(480,.023,1.54,.009),(2450,.014,1.31,.01),(9400,.009,.75,.007)]:
            x += amp*env(t,.011,rt60*(1 if grotto else .24)/6.91,delay)*noise(t,110,f)
        outputs.append(x)
    return np.stack(outputs,axis=1)

def desert_effect(kind):
    t = clock(1.06)
    if kind == 'scarab':
        # A brittle ceramic shell with a little lingering metallic ring.
        s = modes(t,U(480,560),[1,1.49,2.9,4.62,7.7],[.67,.41,.26,.17,.14],.087)
        s += .32*noise(t,320,6300)*env(t,.001,.032)
        return s + .26*grains(t,59,.23,.008,(910,5900),.008,-.24)
    if kind == 'whirlwind':
        gust = noise(t,360,4700,-.54)*env(t,.068,.134)
        return .36*gust + sum(offset(tone(t,f,-f*.54,.045)*env(t,.016,.115),i*.064)
                               for i,f in enumerate((370,554,740)))
    s = noise(t,130,1600,-.29)*env(t,.014,.111)
    s += .59*grains(t,300,.34,.018,(680,5100),.0051,-.28)
    return s + 1.24*tone(t,51,123,.056)*env(t,.002,.085)

def save_wav(path, a):
    with wave.open(str(path),'wb') as f:
        f.setparams((a.ndim,2,R,0,"NONE","NONE"))
        f.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())

def render():
    rng.bit_generator.state = np.random.default_rng(42650).bit_generator.state
    clips = {}
    def add(name, n, gen, level=.75, loop=False):
        batch = []
        for i in range(n):
            a = gen()
            a -= np.mean(a,axis=0)
            if not loop:
                a[-900:] *= np.linspace(1,0,900)
                a[:16] *= np.linspace(0,1,16)
            # Mild drive for impact density, preserving crest factor.
            a = np.tanh(a*(1.25/np.max(abs(a))))*(level/np.tanh(1.25))
            batch.append(a)
        clips[name] = batch
    for mat in ('grass','wood','stone'):
        for land in [False,True]:
            add(('land' if land else 'step')+'-'+mat,6 if land else 9,lambda:shoe(mat,land))
    for name in ('jump','dash','sail','spring'):
        add(name,6,lambda:flight(name))
    for name in ('click','open','ring','kite','flag','start','return','win'):
        add(name,7 if name=='ring' else 3,lambda:cue(name))
    add('splash',5,splash)
    add('gull',5,gull)
    for name,duration in [('surf',12),('breeze',14),('pennant',5),('drips',10)]:
        add(name,2,lambda:bed(name,duration),loop=True)
    # Do not apply a shaping function or DC removal to impulse responses.
    clips['ir-bay'] = [impulse(False)]
    clips['ir-cave'] = [impulse(True)]
    # Append the Hollow after the original bank to keep all Bay takes stable.
    for mat in ('moss','cap'):
        for land in [False,True]:
            add(('land' if land else 'step')+'-'+mat,6 if land else 9,lambda:shoe(mat,land))
    add('bloom',6,lambda:lift_spore(False))
    add('boing',6,lambda:lift_spore(True))
    add('crickets',2,lambda:bed('crickets',11),loop=True)
    for mat in ('alloy','grid'):
        for land in [False,True]:
            add(('land' if land else 'step')+'-'+mat,6 if land else 9,lambda:shoe(mat,land))
    for name in ('boost','launch','gate','crash'):
        add(name,6,lambda:accelerator(name))
    for name,duration in [('traffic',11),('relay',4)]:
        add(name,2,lambda:bed(name,duration),loop=True)
    for mat in ('snow','ice'):
        for land in [False,True]:
            add(('land' if land else 'step')+'-'+mat,6 if land else 9,lambda:shoe(mat,land))
    for name in ('ski','flake','drift'):
        add(name,6,lambda:winter(name))
    for name,duration in [('wind',11),('skate',3),('glacier',10)]:
        add(name,2,lambda:bed(name,duration),loop=True)
    for mat in ('basalt','crust'):
        for land in [False,True]:
            add(('land' if land else 'step')+'-'+mat,6 if land else 9,lambda:shoe(mat,land))
    for name in ('crack','crumble','melt','vent','thermal'):
        add(name,6,lambda:volcanic(name))
    for name,duration in [('magma',10),('fumarole',6)]:
        add(name,2,lambda:bed(name,duration),loop=True)
    for mat in ('sand','sandstone'):
        for land in [False,True]:
            add(('land' if land else 'step')+'-'+mat,6 if land else 9,lambda:shoe(mat,land))
    for name in ('scarab','whirlwind','quicksand'):
        add(name,6,lambda:desert_effect(name))
    add('sandstorm',2,lambda:sandstorm(rng),loop=True)
    manifest={}
    with (BANK/'bay.pcm').open('wb') as f:
        for name,batch in clips.items():
            manifest[name]=[]
            for a in batch:
                manifest[name].append([f.tell()//2,len(a),a.ndim])
                f.write((np.clip(a,-1,1)*32767).round().astype('<i2').tobytes())
    (BANK/'bay.json').write_text(json.dumps(dict(rate=R,clips=manifest),indent=1))
    print(sum(map(len,clips.values())), 'samples, bytes', (BANK/'bay.pcm').stat().st_size)
    def reel(name,events):
        y=np.zeros(int(R*(sum(d for _,d,_ in events)+1)))
        i=0
        for j,(event,duration,gain) in enumerate(events):
            variants=clips[event]
            a=variants[j%len(variants)]
            b=y[i:i+len(a)]
            b+=a[:len(b)]*gain
            i+=round(R*duration)
        save_wav(OUT/(name+'.wav'),y*.92/max(abs(y)))
    reel('surfaces',[(action+'-'+surface,d,g) for surface in ('grass','wood','stone')
        for action,d,g in [('step',.26,.55)]*5+[('land',.91,.85)]])
    reel('moves',[(fx,d,.7) for fx,d in [('jump',.49),('sail',.58),('dash',.65),('spring',.69),
        ('splash',1.48),('return',1.0),('ring',.19),('ring',.19),('ring',.6),('kite',1.55),('flag',1.55),('win',3.34)]])
    reel('hollow-effects',[(action+'-'+surface,d,g) for surface in ('moss','cap')
        for action,d,g in [('step',.23,.5)]*5+[('land',.73,.72)]]+
        [('boing',1.04,.72),('bloom',.83,.7),('bloom',1.27,.7),('crickets',4.1,.21)])
    reel('neon-effects',[(act+'-'+mat,d,g) for mat in ('alloy','grid')
        for act,d,g in [('step',.215,.48)]*4+[('land',.72,.73)]]+
        [('boost',1.14,.77),('launch',1,.7),('gate',1,.6),('crash',1.1,.65),
         ('relay',.9,.18),('traffic',4.3,.5)])
    reel('frost-effects',[(act+'-'+mat,d,g) for mat in ('snow','ice')
        for act,d,g in [('step',.24,.5)]*4+[('land',.78,.78)]]+
        [('skate',1.8,.22),('ski',1.1,.77),('flake',1.12,.62),('drift',1.35,.75),
         ('wind',.6,.23),('glacier',3.85,.36)])
    reel('cinder-effects',[(act+'-'+mat,d,g) for mat in ('basalt','crust')
        for act,d,g in [('step',.23,.52)]*4+[('land',.75,.77)]]+
        [('crack',.8,.58),('crumble',1.26,.75),('vent',1.04,.68),('thermal',1.1,.7),
         ('melt',1.23,.78),('magma',1.81,.46),('fumarole',2.45,.19)])
    reel('desert-effects',[(act+'-'+mat,d,g) for mat in ('sand','sandstone')
        for act,d,g in [('step',.23,.52)]*4+[('land',.75,.77)]]+
        [('scarab',.8,.63),('whirlwind',1.1,.54),('quicksand',1.24,.63),('sandstorm',4,.4)])
    reel('coast',[(fx,d,g) for fx,d,g in [('surf',.7,.22),('breeze',.33,.09),('gull',2.5,.12),('pennant',3,.11),('drips',6,.29)]])

if __name__=='__main__':
    render()
