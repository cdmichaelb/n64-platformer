"""Render the later island scores with python tools/island_scores.py.

Pass one or more stage keys to render just those pairs, e.g.
python tools/island_scores.py ridge lantern. Each loop lasts 60 seconds.
"""
import argparse

import numpy as np

if __package__:
    from . import score
    from .island_instruments import Track, percussion, voice
else:
    import score
    from island_instruments import Track, percussion, voice


# The first two notes are for the bass player. Keep the inner chord
# tones close so moving between them makes a singable counterline.
CHORDS = {
    'C':    'C2 G2 G3 C4 E4 G4',
    'D':    'D2 A2 F#3 A3 D4 F#4',
    'Dsus': 'D2 A2 G3 A3 D4 E4',
    'Dm':   'D2 A2 F3 A3 D4 F4',
    'D/F#': 'F#2 A2 F#3 A3 D4 E4',
    'E':    'E2 B2 G#3 B3 E4 G#4',
    'Em':   'E2 B2 G3 B3 D4 E4',
    'F':    'F2 C3 F3 A3 C4 F4',
    'F#m':  'F#2 C#3 F#3 A3 C#4 E4',
    'F#7':  'F#2 C#3 F#3 A#3 C#4 E4',
    'G':    'G1 D2 G3 B3 D4 G4',
    'Gm':   'G1 D2 G3 Bb3 D4 G4',
    'A':    'A1 E2 E3 A3 C#4 E4',
    'Am':   'A1 E2 E3 A3 C4 E4',
    'A7':   'A1 E2 G3 A3 C#4 E4',
    'Bb':   'Bb1 F2 F3 Bb3 D4 F4',
    'Bm':   'B1 F#2 F#3 B3 D4 F#4',
    'B7':   'B1 F#2 F#3 A3 B3 D#4',
    'D6':   'D2 A2 F#3 A3 B3 D4',
    'G6':   'G1 D2 G3 B3 D4 E4',
    'A9':   'A1 E2 G3 B3 C#4 E4',
    'E7':   'E2 B2 G#3 B3 D4 E4',
}


def tune(track, start, row, unit, *players):
    """One token per subdivision. A dot rests, an underscore holds."""
    notes = row.split()
    for i,token in enumerate(notes):
        if token in ('.','_'):
            continue
        end = i+1
        while end<len(notes) and notes[end]=='_':
            end += 1
        size = (end-i)*unit
        accent = 1.064 if i==0 else .88 if size<=.5 else 1
        for instrument,volume,pan,octave in players:
            track.play(start+i*unit,instrument,score.note(token)+octave*12,
                       size-.068,volume*accent,pan)


def chord(track, at, instrument, keys, length, gain, pan):
    for i,key in enumerate(keys):
        track.play(at+.009*i,instrument,key,length,gain,pan)


# Turn the Sails. A two-step with a quick fiddle answer to the accordion.
RIDGE = ('D A Bm G D G Em A '
         'D A Bm G F#m Bm G A '
         'G D/F# Em A G D/F# Em A '
         'D A Bm G D G Em A')
WHEEL = [
    'F#4 A4 D5 _ A4 . F#4 E4', 'C#4 E4 A4 _ . . E4 A4',
    'B4 . D5 C#5 B4 A4 F#4 _', 'G4 _ B4 _ . . A4 B4',
]
SAILS = [
    *WHEEL,
    'D5 _ F#5 E5 D5 A4 B4 D5', 'G5 _ D5 B4 _ . B4 A4',
    'G4 B4 E5 _ D5 B4 A4 G4', 'A4 _ _ . . A3 C#4 E4',
    *WHEEL,
    'C#5 A4 F#4 _ A4 C#5 E5 _', 'D5 _ B4 F#4 _ B4 D5 F#5',
    'G5 _ F#5 E5 D5 B4 G4 _', 'A4 _ _ . . . D5 C#5',
    'B4 _ _ D5 _ _ B4 G4', 'A4 _ _ F#4 _ . A4 D5',
    'E5 _ _ G5 _ _ E5 B4', 'C#5 _ _ _ . . E5 C#5',
    'D5 B4 G4 _ B4 D5 G5 _', 'F#5 _ E5 D5 _ A4 F#4 _',
    'G4 A4 B4 D5 E5 G5 F#5 E5', 'C#5 _ A4 _ . A3 C#4 E4',
    *WHEEL,
    'D5 _ F#5 E5 D5 A4 B4 D5', 'G5 _ F#5 D5 _ B4 A4 G4',
    'E4 G4 B4 D5 E5 _ D5 B4', 'C#5 _ A4 _ . A3 C#4 E4',
]


def ridge(main, fast, bar, at, row, root, fifth, ch):
    bridge = 16<=bar<24
    players = [('accordion',.476,-.12,0)] if bar<8 or bridge else [('fiddle',.478,.086,0)]
    if bar>=24:
        players.append(('accordion',.244,-.26,-1))
    tune(main,at,row,.5,*players)
    if bar%4 in (1,3) and not bridge:
        for j,n in enumerate((3,1,2)):
            main.play(at+2+j*.24,'fiddle' if bar<8 else 'accordion',ch[n]+12,.18,.244,.54)
    for i in range(4):
        if i%2==0:
            main.play(at+i,'bass',root if i==0 else fifth,1.14,.792 if i==0 else .641)
            main.hit(at+i,'kick',.829)
        else:
            chord(main,at+i,'accordion',ch[:3],.28,.163,-.46)
            main.hit(at+i,'rim' if bridge else 'snare',.428,.198)
        chord(main,at+i+.493,'guitar',ch if i%2==0 else ch[::-1],.26,.284,.54)
        main.hit(at+i+.441,'shake',.168,-.63)
        fast.hit(at+i+.244,'hat',.154,.47)
        fast.hit(at+i+.743,'shake',.133,.52)
    if bar%2:
        main.play(at+3.5,'bass',root+12,.349,.456)
    if bridge:
        chord(main,at,'pad',ch,3.74,.143,.12)
    for i,n in enumerate((0,2,1,3,2,1,3,1)):
        fast.play(at+i*.5,'guitar',ch[n]+12,.346,.495,-.48)
        if i%2:
            fast.play(at+i*.5,'fiddle',ch[3-n]+12,.229,.224,.52)


# Paper Lantern Parade. The flute and zither trade a D minor pentatonic
# tune above two answering drums and the rattle of a handheld fan.
LANTERN = ('Dm C Dm Am Bb C Dm Dm '
           'Dm C Dm Am Gm Bb C Dm '
           'F C Gm Dm Bb F C Am '
           'Dm C Dm Am Gm C Dm Dm')
PROCESSION = [
    'D4 _ A4 G4 . F4 G4 A4', 'C5 _ _ A4 G4 _ . .',
    'F4 G4 A4 _ D5 C5 A4 F4', 'G4 _ A4 _ . . C4 D4',
]
FESTIVAL = [
    *PROCESSION,
    'F4 _ A4 C5 D5 _ F5 D5', 'C5 _ G4 _ . . G4 A4',
    'D5 A4 F4 G4 A4 _ G4 F4', 'D4 _ _ . . . F4 G4',
    *PROCESSION,
    'G4 A4 C5 _ D5 _ A4 G4', 'F4 _ D4 _ . F4 A4 C5',
    'G5 _ F5 D5 C5 A4 G4 C5', 'D5 _ _ . . . A4 D5',
    'F5 _ _ C5 _ A4 G4 F4', 'G4 _ C5 _ . . A4 G4',
    'D4 G4 A4 C5 D5 _ F5 _', 'D5 _ A4 _ . . F4 G4',
    'A4 _ C5 D5 F5 _ D5 C5', 'A4 _ F4 _ . . C4 F4',
    'G4 C5 D5 _ C5 G4 D4 G4', 'A4 _ _ _ . . C4 D4',
    *PROCESSION,
    'G4 _ D5 C5 A4 G4 F4 D4', 'G4 A4 C5 _ D5 F5 G5 _',
    'F5 D5 C5 A4 C5 A4 G4 F4', 'D4 _ _ . A3 C4 D4 F4',
]


def lantern(main, fast, bar, at, row, root, fifth, ch):
    solo = 16<=bar<20 or bar in (4,5,12,13)
    tune(main,at,row,.5,('zither',.764,.09,0) if solo else ('bamboo',.437,-.11,0))
    if bar>=24:
        tune(main,at,row,.5,('zither',.416,.13,-1))
    if bar%2:
        for i,key in enumerate(ch[:3]):
            main.play(at+2+i*.238,'zither',key+12,.31,.431,.56)
    for i,n in enumerate((0,2,3,1) if bar%2 else (3,2,0,1)):
        main.play(at+i+.471,'zither',ch[n],.59,.502,-.48)
    main.play(at,'bass',root,1.52,.636)
    main.play(at+2.5,'bass',fifth,.66,.544)
    if 16<=bar<24:
        chord(main,at,'pad',ch,3.8,.132,.44)
    # The two drums play different subdivisions of the same four beats.
    pattern = 'D..r..D.r.D...rr' if bar%2==0 else 'D.r...r.D..rD.r.'
    if bar%4==3:
        pattern = pattern[:10]+'rrDrDD'
    for i,token in enumerate(pattern):
        if token=='D':
            main.hit(at+i*.25,'taiko',.846 if i%4==0 else .559,-.19)
        if token=='r':
            main.hit(at+i*.25,'rim',.473,.43)
    for i,n in enumerate((0,2,1,3,2,0,1,3)):
        main.hit(at+i*.5-.04,'shake',.125 if i%2 else .077,.54)
        fast.play(at+i*.5,'zither',ch[n]+12,.29,.539,.41)
        if i in (1,2,5,6):
            fast.play(at+i*.5+.25,'zither',ch[3-n]+12,.18,.343,-.57)
        if i%2:
            fast.hit(at+i*.5,'tom',.427,-.57)
            fast.hit(at+i*.5+.248,'tip',.39,-.5)


# The Pearl Choir. Two long beats per measure, with a falling glass
# arpeggio and a wordless vowel changing shape underneath each phrase.
REEF = ('Em D C G Am Em D B7 '
        'Em D C G Am C D B7 '
        'G Gm D A Bm G Am B7 '
        'Em D C G Am Em D B7')
TIDE = [
    'B4 _ _ E5 _ D5', 'A4 _ _ . F#4 A4',
    'G4 _ B4 C5 _ E5', 'D5 _ _ _ . B4',
]
CURRENT = [
    *TIDE,
    'C5 _ _ A4 G4 E4', 'B4 _ _ . G4 B4',
    'F#4 A4 D5 E5 _ D5', 'D#5 _ _ _ . F#4',
    *TIDE,
    'A4 _ C5 E5 _ G5', 'E5 _ _ . C5 B4',
    'A4 D5 F#5 _ E5 D5', 'D#5 _ _ . F#5 A5',
    'G5 _ _ D5 _ B4', 'Bb4 _ _ _ . G4',
    'A4 _ _ F#4 _ A4', 'C#5 _ _ . E5 C#5',
    'B4 _ F#4 D4 _ F#4', 'G4 _ _ . A4 B4',
    'C5 E5 G5 E5 _ C5', 'B4 _ _ . F#4 B4',
    *TIDE,
    'C5 _ E5 G5 _ E5', 'B4 _ _ . E4 G4',
    'A4 D5 F#5 D5 A4 F#4', 'D#4 _ _ . F#4 A4',
]


def reef(main, fast, bar, at, row, root, fifth, ch):
    high_tide = 8<=bar<16 or bar>=24
    tune(main,at,row,.5,('glass',.562,-.19,0))
    if high_tide:
        tune(main,at,row,.5,('choir',.283,.14,-1))
    for i,key in enumerate(ch):
        main.play(at+i*.045,'choir',key,2.72,.153 if high_tide else .192,
                  .68 if i%2 else -.67)
    main.play(at,'bass',root,1.27,.67)
    main.play(at+1.5,'bass',fifth,.833,.448)
    main.hit(at,'kick',.541)
    main.hit(at+1.51,'low',.425,.22)
    if high_tide:
        main.hit(at+1.5,'snare',.29,-.17)
    for i,n in enumerate((3,2,1,2,0,1)):
        pos = at+i*.5
        main.play(pos,'piano',ch[n],.56,.23,.45)
        if i%3==2:
            main.hit(pos+.12,'bubble',.17,.63 if i==2 else -.63)
        fast.play(pos,'glass',ch[3-n]+12,.27,.266,-.52)
        fast.play(pos+.25,'piano',ch[n]+12,.234,.276,.4)
        fast.hit(pos-.046,'shake',.13,.42)
        if i in (1,4):
            fast.hit(pos+.27,'bubble',.29,-.36)


# A Minute to Midnight. Five quarter notes per bar, with the escapement
# alternating in groups of three and two. The bell sounds every 15 seconds.
CLOCK = ('Bm F#7 Bm G Em Bm G F#7 '
         'D A G D Em Bm G F#7 '
         'Bm F#7 Bm G Em Bm F#7 F#7')
GEARS = [
    'B4 F#4 D4 F#4 B4 _ D5 . C#5 B4', 'A#4 _ F#4 . C#5 _ A#4 . F#4 _',
    'D4 F#4 B4 C#5 D5 F#5 E5 _ D5 B4', 'G4 _ B4 . D5 _ G5 _ F#5 E5',
]
CHIME = [
    *GEARS,
    'G4 . B4 D5 E5 _ C#5 B4 G4 E4', 'F#4 _ B4 . D5 _ F#5 _ C#5 D5',
    'G5 _ F#5 D5 B4 G4 E4 _ G4 B4', 'A#4 _ _ . . F#4 A#4 C#5 F#5 C#5',
    'D5 _ _ A4 F#4 _ A4 _ D5 F#5', 'E5 _ C#5 _ A4 _ _ . E4 F#4',
    'G4 _ B4 _ D5 _ G5 F#5 D5 B4', 'A4 _ _ . F#4 _ E4 _ F#4 A4',
    'B4 G4 E4 G4 B4 D5 G5 _ F#5 E5', 'D5 _ F#5 _ B4 _ F#4 . B4 D5',
    'G5 D5 B4 G4 B4 D5 G5 _ B4 D5', 'C#5 _ _ A#4 F#4 _ . F#4 G4 A#4',
    *GEARS,
    'B4 G4 E4 G4 B4 D5 E5 _ G5 E5', 'F#5 _ D5 B4 F#4 _ B4 _ D5 F#5',
    'E5 C#5 A#4 C#5 F#5 _ E5 C#5 A#4 F#4', 'C#5 _ A#4 _ F#4 _ . F#4 G4 A#4',
]


def clock(main, fast, bar, at, row, root, fifth, ch):
    bridge = 8<=bar<16
    tune(main,at,row,.5,('harpsichord',.677,-.093,0))
    if bridge:
        tune(main,at,row,.5,('fiddle',.254,.24,0))
    if bar%6==0:
        main.play(at,'chime',root+24,1.9,.45,.26)
    if bar%2:
        main.play(at+3,'chime',ch[2]+12,.44,.212,.59)
    for beat,key in ((0,root),(2,fifth),(3,root+12),(4,fifth)):
        main.play(at+beat,'bass',key,.812 if beat==0 else .57,.742 if beat==0 else .514)
    for i in range(5):
        main.hit(at+i,'tick',.297 if i in (0,3) else .211,-.56)
        main.hit(at+i+.5,'rim',.273,.57)
        if i in (0,3):
            main.hit(at+i,'kick',.782)
        else:
            chord(main,at+i,'harpsichord',ch[:3],.254,.202,.462)
        if i==2 or i==4:
            main.hit(at+i,'snare',.28,-.155)
        fast.hit(at+i+.25,'tick',.324,.47)
        fast.hit(at+i+.75,'hat',.141,-.6)
    for i,n in enumerate((0,1,2,3,2,1,3,0,2,1)):
        fast.play(at+i*.5+.042,'harpsichord',ch[n]+12,.28,.333,-.396)
        if i%2:
            fast.play(at+i*.5,'chime',ch[3-n]+12,.27,.185,.54)


# Wings Above the Crown. A horn call in 12/8, with long bowed phrases
# answering the fanfare and a triplet gallop under the final ascent.
DRAGON = ('D G Bm A D/F# G Em A '
          'Bm G D A Bm G Em F#7 '
          'G D/F# G A Bm G Em A '
          'D G Bm A D/F# G Dsus A')
FANFARE = [
    'D4 _ A4 D5 _ _ _ _ F#5 E5 _ D5', 'B4 _ _ _ A4 G4 D5 _ _ . . B4',
    'F#4 _ B4 D5 _ _ F#5 _ E5 D5 _ B4', 'C#5 _ _ _ _ _ A4 _ _ . E4 F#4',
]
CROWN = [
    *FANFARE,
    'A4 _ _ D5 _ F#5 A5 _ _ F#5 _ E5', 'G5 _ _ _ F#5 E5 D5 _ _ . B4 G4',
    'E4 _ G4 B4 _ D5 E5 F#5 G5 F#5 E5 D5', 'E5 _ _ C#5 _ _ A4 _ _ . F#4 A4',
    'B4 _ _ D5 _ _ F#5 _ _ E5 D5 B4', 'G4 _ _ B4 _ _ D5 _ _ . G4 B4',
    'A4 _ D5 F#5 _ E5 D5 _ B4 A4 _ F#4', 'E4 _ _ _ _ A4 C#5 _ _ . . E5',
    'F#5 _ _ D5 _ _ B4 _ _ D5 E5 F#5', 'G5 _ _ D5 _ _ B4 _ G4 A4 _ B4',
    'E5 _ _ D5 _ B4 E5 F#5 G5 A5 G5 E5', 'F#5 _ _ _ _ C#5 A#4 _ _ . B4 C#5',
    'D5 _ _ _ _ _ B4 _ _ A4 _ G4', 'A4 _ _ _ _ _ . . . F#4 A4 D5',
    'G5 _ _ _ _ _ F#5 _ E5 D5 _ B4', 'C#5 _ _ _ _ _ . . . A4 C#5 E5',
    'D5 _ _ F#5 _ _ A5 _ _ F#5 E5 D5', 'G5 _ _ _ _ E5 D5 _ _ B4 _ A4',
    'G4 _ B4 E5 _ F#5 G5 F#5 E5 D5 B4 G4', 'A4 _ _ _ _ _ . . . A3 D4 E4',
    *FANFARE,
    'A4 _ D5 F#5 _ _ A5 _ _ F#5 E5 D5', 'B4 _ G4 D5 _ _ G5 _ _ F#5 E5 D5',
    'A4 _ D5 E5 _ G5 A5 _ _ G5 F#5 E5', 'C#5 _ _ _ E5 C#5 A4 _ _ . A3 C#4',
]


def dragon(main, fast, bar, at, row, root, fifth, ch):
    quiet = 16<=bar<20
    if quiet:
        tune(main,at,row,1/3,('choir',.39,.05,0),('glass',.218,-.38,0))
    else:
        tune(main,at,row,1/3,('horn',.531,-.08,0))
        if bar>=24:
            tune(main,at,row,1/3,('fiddle',.238,.31,-1))
    for i,key in enumerate(ch):
        main.play(at,'pad',key,3.91,.147 if quiet else .117,.72 if i%2 else -.72)
    if bar>=20:
        chord(main,at,'choir',ch[:3],3.74,.103,.04)
    for i,key in enumerate((root,fifth,root,root+12)):
        if not quiet or i%2==0:
            main.play(at+i,'bass',key,1.71 if quiet else .69,.606 if i%2==0 else .419)
        if i%2==0:
            main.hit(at+i,'boom',.773 if i==0 else .542,-.096)
        elif not quiet:
            main.hit(at+i,'snare',.436)
            main.hit(at+i+2/3,'tom',.446,.39)
        if not quiet:
            main.play(at+i+2/3,'fiddle',ch[i],.213,.22,-.39)
        fast.hit(at+i+1/3,'low',.293,-.46)
        fast.hit(at+i+2/3,'tom',.395,.54)
    for i,n in enumerate((0,1,2,3,2,1,0,2,3,1,3,2)):
        fast.play(at+i/3,'guitar',ch[n]+12,.267,.314,.57)
        if i%3==0:
            fast.play(at+i/3,'horn',ch[n],.418,.236,-.52)
            fast.hit(at+i/3-.052,'shake',.174,-.41)
    if bar%4==3 and not quiet:
        for j in range(6):
            main.hit(at+3+j/6,'snare',.138+.053*j,-.31+.127*j)


# A Crumb for Two. A little swing quartet, with a wooden mallet melody
# and a much bigger bass taking two long strides for every four beats.
PICNIC = ('D6 Bm Em A9 F#m B7 Em A7 '
          'D6 Bm Em A9 F#m B7 Em D6 '
          'G6 Gm D/F# Bm E7 E7 A9 A7 '
          'D6 Bm Em A9 G6 Gm D6 A7')
SKIP = [
    'A4 . . . . F#4 A4 . B4 D5 _ .', 'F#5 _ _ . . D5 B4 _ _ . . .',
    'G4 . . . . E4 G4 . A4 B4 _ .', 'C#5 _ _ . . B4 A4 _ . . . .',
]
SCURRY = [
    *SKIP,
    'F#4 . A4 C#5 _ _ E5 _ . . . C#5', 'D#5 _ _ . . F#5 B4 . . A4 . .',
    'G4 . B4 D5 _ . E5 . D5 B4 . G4', 'A4 _ _ _ _ . . . . E4 . F#4',
    *SKIP,
    'C#5 . . . . A4 C#5 . D5 E5 _ .', 'F#5 _ _ . . A5 F#5 . . D#5 . .',
    'E5 _ . D5 . B4 G4 _ . . . E4', 'F#4 _ _ _ _ . . . . A4 . D5',
    'B4 _ _ _ _ D5 E5 _ _ D5 . .', 'Bb4 _ _ _ _ D5 G5 _ _ . . .',
    'F#5 _ _ _ _ E5 D5 _ _ A4 . .', 'B4 _ _ _ _ A4 F#4 _ _ . . .',
    'G#4 . . . . B4 D5 . E5 B4 _ .', 'G#4 . . . . B4 D5 . E5 G#5 _ .',
    'A5 _ _ E5 _ . C#5 . B4 A4 . G4', 'E4 _ _ _ _ . . . . C#4 . E4',
    *SKIP,
    'B4 . . . . D5 E5 . G5 B5 _ .', 'Bb5 _ _ . . G5 D5 _ . Bb4 . .',
    'A4 . B4 D5 _ . F#5 . E5 D5 . A4', 'C#5 _ . B4 . . A4 _ . G4 . E4',
]


def wood(track, at, key, gain, pan):
    # A carved wooden bar with a hollow resonator. A soft mallet excites
    # the two higher bending modes, which die well before the fundamental.
    t = score.time(.64)
    f = 440*2**((key-69)/12)
    p = score.TAU*f*t
    y = np.sin(p)*np.exp(-t*(6.2+.004*f))
    y += .33*np.sin(p*4.01)*np.exp(-t*28)
    if 9.9*f<score.RATE*.45:
        y += .17*np.sin(p*9.9)*np.exp(-t*59)
    y += .19*np.sin(2*p)*np.exp(-t*17)
    y += .12*score.band(t,1850,3700)*np.exp(-t*114)
    track.event(at,y*score.swell(t,.002,.49,.15),gain,pan,.32)


def picnic(main, fast, bar, at, row, root, fifth, ch):
    bridge = 16<=bar<24
    if bridge or 8<=bar<16:
        tune(main,at,row,1/3,('flute',.39,-.12,0))
    if not bridge:
        for i,token in enumerate(row.split()):
            if token not in ('.','_'):
                wood(main,at+i/3,score.note(token),.82 if bar<8 or bar>=24 else .42,.1)
    if bar>=24:
        tune(main,at,row,1/3,('guitar',.56,-.21,-1))
    for i,key in enumerate((root,fifth)):
        start = at+2*i
        main.play(start,'bass',key,1.21,.747 if i==0 else .577)
        main.hit(start,'kick',.694 if i==0 else .574)
        main.hit(start+1,'rim',.287,-.31)
        chord(main,start+1,'guitar',ch if i==0 else ch[::-1],.32,.355,.46)
        if bridge:
            chord(main,start,'piano',ch,1.38,.128,-.48)
        else:
            main.play(start+2/3,'guitar',ch[i+1],.256,.362,-.45)
        if i==1 and bar%2:
            main.play(start+5/3,'bass',root+12,.26,.483)
        fast.hit(start+1,'snare',.324,.16)
        fast.hit(start+5/3,'tip',.278,-.47)
    # The little feet on the speed track dart between bass notes.
    for i,n in enumerate((0,2,1,3,2,1,3,2)):
        pos = at+i//2+(2/3 if i%2 else 0)
        main.hit(pos-.048,'shake',.149 if i%2 else .077,-.56)
        fast.play(pos,'guitar',ch[n]+12,.246,.424,-.45)
        if i%2:
            wood(fast,pos-1/3,ch[3-n]+12,.345,.54)
    if bar%4==3:
        for i,drum in enumerate(('tip','low','tom')):
            main.hit(at+3+i/3,drum,.317+.053*i,.44-.31*i)


# stage, second stem, quarter-note tempo, beats per bar, pulse grid,
# harmony, melody, arrangement
SCORES = {
    'ridge':   ('sails',128,4,.5,RIDGE,SAILS,ridge),
    'lantern': ('festival',128,4,.5,LANTERN,FESTIVAL,lantern),
    'reef':    ('current',96,3,.5,REEF,CURRENT,reef),
    'clock':   ('chime',120,5,.5,CLOCK,CHIME,clock),
    'dragon':  ('crown',128,4,1/3,DRAGON,CROWN,dragon),
    'picnic':  ('scurry',128,4,1/3,PICNIC,SCURRY,picnic),
}


def render(stage):
    layer,bpm,meter,unit,changes,melody,arrange = SCORES[stage]
    assert len(changes.split())==len(melody) and len(melody)*meter==bpm
    seed = int.from_bytes(stage.encode('ascii'),'big')
    score.rng.bit_generator.state = np.random.default_rng(seed).bit_generator.state
    for fn in (score.voice,score.drum,percussion,voice):
        fn.cache_clear()
    main,fast = Track(bpm),Track(bpm)
    for bar,(name,row) in enumerate(zip(changes.split(),melody)):
        assert len(row.split())*unit==meter,(stage,bar,row)
        at = bar*meter
        root,fifth,*ch = score.chord(CHORDS[name])
        arrange(main,fast,bar,at,row,root,fifth,ch)
        if bar%8==0:
            main.hit(at,'splash',.183 if stage=='reef' else .268,-.43)
    score.BANK.mkdir(exist_ok=True)
    score.save(main,stage,-16.8)
    score.save(fast,layer,-22)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stages',nargs='*',metavar='STAGE')
    stages = parser.parse_args().stages or SCORES
    for stage in stages:
        if stage not in SCORES:
            parser.error('Choose from '+', '.join(SCORES))
        render(stage)
