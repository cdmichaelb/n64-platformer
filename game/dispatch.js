// Seconds from the previous buffer's end to scheduling the reply. Playback
// adds a 55 ms lead for ducking, plus up to one mixer tick.
const pipBeats = {
  hauntFall:.33, hauntAgain:.32, hauntIdle:.38, orbitBoost:.19, orbitFall:.32, orbitAgain:.32, orbitIdle:.38,
  cakeBoost:.19, cakeQuad:.18, cakeFall:.32, cakeAgain:.31, cakeIdle:.38,
  junglePair:.2, jungleQuad:.22, jungleFall:.34, jungleAgain:.32, jungleIdle:.38,
  cinderCrack:.2, cinderBreak:.23, cinderPair:.21, cinderFall:.32, cinderAgain:.35, cinderIdle:.39,
  frostIce:.18, frostSnow:.21, frostPair:.21, frostTriple:.2, frostFall:.33, frostAgain:.35, frostIdle:.39,
  neonBoost:.18, neonPair:.20, neonTriple:.18, neonCrash:.32, neonAgain:.31, neonIdle:.38,
  dash:.18, spring:.20, bloom:.21, chain:.19, reverse:.22, finishBay:.21,
  pond:.30, sea:.32, again:.34, recovery:.31, idle:.39, clean:.33, haul:.35,
};
// React to the actual setup. Let Gale consider an awkward question
// before delivering the punchline, while Pip jumps on a surprising reveal.
const beats = new Map([
  ["You made the connection! I owe someone a fiver.", .15],
  ["Follow the lights. Most of them are friendly.", .19],
  ["Our third-best mushroom. Usually.", .18],
  ["I said mind the pond. Did I say that out loud?", .18],
  ["I knew you'd make it. Eventually.", .38],
  ["What happened to the first two?", .45],
  ["You bet against me?", .40],
  ["Wait. You drove here?", .39],
  ["Then where did my feet go?", .42],
  ["Go on. I'm all ears.", .19],
  ["It calls me Bob.", .37],
  ["Want me to trip?", .17],
  ["Has anyone told the volcano?", .39],
  ["Tell me there's a bus.", .44],
  ["You're literally watching me.", .32],
  ["Keep talking. It's working.", .36],
  ["What was that puddle?", .41],
  ["I'm wearing it.", .35],
  ["You sent me up here for a drink?", .42],
  ["I'm trying to stop.", .39],
  ["What cost me a point?", .41],
  ["I'm working on a tunnel.", .32],
  ["Please tell me it's warm.", .37],
  ["Great. I'm a whole day early.", .42],
  ["Did you back up my dignity?", .43],
  ["That's a cooling fan.", .39],
  ["We're above the traffic.", .24],
  ["I liked that guy.", .32],
  ["Yeah. More floor.", .22],
  ["I'm on top of a mountain!", .38],
  ["How big is the squirrel?", .41],
  ["Just a little piece, please.", .44],
]);

const voyage=['ridge','lantern','reef','clock','dragon','picnic'];
const openings=['bay','hollow','neon','frost','cinder','desert','jungle','cake','haunt','orbit',...voyage];
const ambientCues=[
  ['cave','reverse','idle'], ['cave','reverse','idle'],
  ['neonTunnel','neonBack','neonIdle'], ['frostCave','frostBack','frostIdle'],
  ['cinderCave','cinderBack','cinderIdle'], ['desertStorm','desertBack','desertIdle'],
  ['jungleTemple','jungleBack','jungleIdle'], ['cakeCocoa','cakeBack','cakeIdle'],
  ['hauntTimber','hauntBack','hauntIdle'], ['orbitMoon','orbitBack','orbitIdle'],
  ...voyage.map(course=>[course+'Zone','voyageBack','voyageIdle']),
];

// Idle and backtracking are sustained conditions. The two lift groups
// below also have lines about Pip's first star or jellyfish.
const oncePerRun=new Set([
  ...openings, ...ambientCues.flatMap(([,back,idle])=>[back,idle]),
  'orbitLift','reefLift','recovery',
]);

// Gale Mode uses short solo calls. Footsteps keep the channel clear,
// and a big play can displace a coin or landing in the same breath.
const playPriority={ring:0,land:1,return:1,crack:1,impact:1,
  jump:2,sail:2,dash:2,spring:2,bloom:2,boost:2,warning:2,
  flag:3,kite:3,start:3,splash:4,hit:4,win:5};

// Minimum silence after a line, by event priority. Keep the bell available
// at every frequency. Revisiting a topic needs both a cooldown since its
// last call and some quiet since the end of the most recent exchange.
const pacing={
  low:    {rest:[14,11,9,7,.4], reply:26, comeback:48, live:3.5, revisit:90, quiet:30},
  normal: {rest:[4.55,3.55,1.75,.95,.4], reply:11.5, comeback:24, live:.075, revisit:60, quiet:20},
  high:   {rest:[2,1.5,.9,.55,.4], reply:6, comeback:14, live:.035, revisit:30, quiet:4},
};

// Gameplay offers a topic. Only one short-lived reaction can be waiting, so
// remarks never queue up behind a long line or outlive a failed jump.
export class Dispatch {
  active = null;
  lastEnd = -Infinity;
  lastIntro = -Infinity;
  lastReply = -Infinity;
  lastComeback = -Infinity;
  pipTurns = 0;
  frequency = 'normal';

  setFrequency(value) {
    this.frequency = value==='off' || Object.hasOwn(pacing,value) ? value : 'normal';
    this.pending=this.reply=this.idleSince=this.turnFrom=null;
  }
  get pace() { return pacing[this.frequency]; }

  constructor(random=Math.random) {
    this.random = random;
    this.reset();
  }
  reset() {
    this.pending = this.reply = null;
    this.unanswered = 0;
    this.lastPlayed = new Map();
    this.idleSince = null;
    this.turnFrom = null;
    this.inZone = false;
    this.fallLines = this.fallsHere = 0;
    this.broadcast = false;
    this.calls = 0;
  }
  onAir(run) {
    const live=run.cheats.active('gale');
    if(live!==this.broadcast){
      // A Chaos switch can happen between two speakers.
      this.pending=this.reply=this.turnFrom=this.idleSince=null;
      this.broadcast=live;
    }
    return live;
  }
  coverPlay(type,now){
    const action=type.startsWith('land-')?'land':type;
    const priority=playPriority[action];
    if(priority==null || (this.pending?.priority>priority && this.pending.expires>=now))return;
    const expires=now+(priority===5?4:priority>=3?1.9:.85);
    const due=Math.max(now+.02,this.lastEnd+(action==='win'?.075:this.pace.live));
    if(due<=expires)this.pending={cue:action,priority,expires,due};
  }
  replyTime(clip, fallback) {
    const beat = beats.get(clip.text) ?? fallback;
    return this.lastEnd + beat + (this.random()-.5)*.05;
  }
  // The exact take owns its punchlines. Let the pair introduce themselves
  // once, then leave whole calls unanswered and spread retorts across a run.
  planReply(cue, clip, roll=this.random()) {
    if (!this.pace) return;
    this.unanswered++;
    if (this.lastEnd-this.lastReply < this.pace.reply) return;
    const intro = openings.includes(cue);
    if (this.lastReply !== -Infinity && this.frequency!=='high') {
      if (intro ? roll > .3 : this.unanswered < 2 || (this.unanswered === 2 && roll > .45)) return;
    }
    const beat = pipBeats[cue] ?? (clip.text.endsWith('?') ? .21 : .26);
    this.reply = {cue:'pip', offset:clip.offset, choices:clip.replies, due:this.replyTime(clip,beat)};
  }
  planComeback(clip, roll=this.random()) {
    // Only Pip can invite a final word. Give him the last word next time
    // and keep long exchanges apart, including across quick retries.
    if (!this.pace) return;
    this.pipTurns++;
    if (this.lastEnd-this.lastComeback < this.pace.comeback || (this.pipTurns === 1 && this.lastComeback !== -Infinity)) return;
    if (roll >= .38 && this.pipTurns < 3) return;
    const beat = clip.text.endsWith('?') ? .24 : .32;
    this.reply = {cue:'comeback', offset:clip.offset, choices:clip.comebacks, due:this.replyTime(clip,beat)};
  }
  takeReply(run, now) {
    if(this.onAir(run))return;
    const reply = this.reply;
    if (!reply || this.active || now < reply.due) return;
    this.reply = null;
    const {player:p, stage} = run;
    // A late answer or one over the bell would lose the joke. Keep the
    // approaching double lift clear so that both pitch cues can be heard.
    if (now-reply.due > .45 || run.wait > 0 || (!p.won && p.x > stage.finish-19) ||
        (stage.id === 6 && stage.spores.some(s=>s.x>p.x && s.x<p.x+15)) ||
        (stage.id === 5 && ((p.x > 382 && p.x < 414) || (p.x > 585 && p.x < 617) ||
                          (p.x > 650 && p.x < 682))) ||
        (stage.id === 2 && p.x > 253 && p.x < 284) ||
        (stage.id === 4 && ((p.x > 233 && p.x < 264) || (p.x > 452 && p.x < 483) ||
                          (p.x > 503 && p.x < 541))) ||
        (stage.id === 3 && ((p.x > 238 && p.x < 270) || (p.x > 392 && p.x < 429)))) return;
    this.pending = null;
    if (reply.cue === 'pip') {
      this.lastReply = now;
      this.unanswered = 0;
    } else {
      this.lastComeback = now;
      this.pipTurns = 0;
    }
    return reply;
  }
  offer(cue, now, delay=.22, priority=0) {
    // Only a new event can bring a topic back. Leave room for new material
    // and never replay a remark just because its cooldown elapsed.
    const last=this.lastPlayed.get(cue);
    if (last!==undefined) {
      if (oncePerRun.has(cue) || now-last<this.pace.revisit) return;
      if (now-this.lastEnd<this.pace.quiet) return;
    }
    const waiting=this.pending;
    if (waiting && waiting.expires>=now) {
      if (waiting.priority>priority) return;
      const preferNew=last===undefined && this.lastPlayed.has(waiting.cue);
      if (waiting.priority===priority && !preferNew) return;
    }
    // A finish can wait for speech to end. A routine observation has just
    // a fraction of a second to make sense. Most events pass in silence.
    const rest = this.pace.rest[priority];
    const due = Math.max(now+delay, this.lastEnd+rest);
    const expires = now+delay+[.38,.55,.65,1.15,4][priority];
    if (due <= expires) {
      this.pending = {cue, due, expires, priority};
      if (priority >= 2) this.reply = null;
    }
  }
  event(type, run, now) {
    if(!this.pace)return;
    if(this.onAir(run))return this.coverPlay(type,now);
    const {stage, falls, hits, kites, rings, spentSpores, player} = run;
    const splashes = falls - hits;
    const hollow = stage.id === 2, city = stage.id === 3, winter = stage.id === 4, lava = stage.id === 5;
    const course=openings[stage.id-1];
    if(run.hazard==='cupcake' && stage.hazard!=='cupcake'){
      if(type==='impact')return this.offer('live-icing',now,.22);
      // These introductions can warn about coconuts or gears.
      if(type==='start' && (stage.id===7 || stage.id===14))return;
    }
    if (type === 'win') {
      this.reply = null;
      const all = kites === 3 && rings === stage.rings.length;
      const cue = stage.id>=3 ? course+(all?'Perfect':'Win') :
                  all && !falls ? 'clean' : all && splashes ? 'haul' : (hollow ? 'finishHollow' : 'finishBay');
      this.offer(cue, now, 1.92, 4);
    } else if (type === 'start') {
      if (now-this.lastIntro > 12) this.offer(course, now, .46, 1);
    } else if (type === 'splash' || type === 'hit') {
      this.pending = this.reply = null;
      this.turnFrom = this.idleSince = null;
      if (type === 'hit') return;
      this.fallsHere++;
      if (this.fallLines >= 3 || falls > 5) return;
      const first = stage.id>=4 ? course+'Fall' : ['sea','pond','neonCrash'][stage.id-1];
      const later = stage.id>=11?'voyageAgain':stage.id>=3 ? course+'Again' : !hollow && splashes === 2 ? 'tide' : 'again';
      this.offer(splashes === 1 ? first : later, now, .32, 3);
    } else if (type === 'flag') {
      if (stage.id>=5) {
        if (player.x < stage.flags.at(-1)) this.offer(stage.id>=11?'voyageFlag':course+'Flag', now, .32);
      } else if (winter) {
        if (player.x < stage.flags.at(-1)) this.offer('frostFlag', now, .34);
      } else if (city) {
        // Leave clear audio space before the first strip and the triple link.
        if (player.x > stage.flags[0] && player.x < stage.flags.at(-1))
          this.offer('neonFlag', now, .33);
      } else if (this.fallsHere >= 2) this.offer('recovery', now, .38, 2);
      else if (player.x < stage.finish-22) this.offer('flag', now, .38);
      this.fallsHere = 0;
    } else if (player.x < stage.finish-22 || (type==='bloom' && spentSpores.size>=5)) {
      if(stage.id>=11){
        if(type==='impact')this.offer(course+'Impact',now,.32);
        if(type==='kite')this.offer(course+'Kite',now,.31,1);
        if(type==='boost')this.offer('voyageBoost',now,.25,1);
        if(type==='spring')this.offer('voyageSpring',now,.24);
        if(type==='bloom' && !stage.spores.some(g=>g.x>player.x+1 && g.x<player.x+10)){
          const n=spentSpores.size;
          this.offer(course+(n===1?'Lift':n<4?'Chain':'Long'),now,.29,n>1?3:2);
        }
        return;
      }
      if (stage.id>=3) {
        if (stage.id>=6) {
          if (type==='boost') this.offer(course+'Boost', now, .25, 1);
          if (course==='haunt' && type==='impact') this.offer('hauntPumpkin', now, .3);
          if (course==='orbit' && type==='impact') this.offer('orbitSaucer', now, .3);
          if (course==='cake' && type==='impact') this.offer('cakeCupcake', now, .3);
          if (course==='jungle' && type==='impact') this.offer('jungleNut', now, .35);
          if (type==='spring') this.offer(course+'Spring', now, .24);
          if (type==='kite') this.offer(course+'Kite', now, .32, 1);
        } else if (lava) {
          // Only joke about a collapse if Pip actually escaped it.
          if (type==='crack') this.offer('cinderCrack', now, .14, 1);
          if (type==='crumble' && (player.vy>0 || !run.isBroken(player.floor)))
            this.offer('cinderBreak', now, .25);
          if (type==='land-basalt' && player.x>40) this.offer('cinderSolid', now, .26);
          if (type==='spring') this.offer('cinderSpring', now, .22, 1);
          if (type==='kite') this.offer('cinderKite', now, .32, 1);
        } else if (winter) {
          if (type === 'land-ice') this.offer('frostIce', now, .19, 1);
          if (type === 'land-snow') this.offer('frostSnow', now, .32);
          if (type === 'spring') this.offer('frostSpring', now, .24);
          if (type === 'kite') this.offer('frostKite', now, .32, 1);
        } else {
          if (type === 'boost') this.offer('neonBoost', now, .29, 2);
          if (type === 'spring') this.offer('neonPad', now, .25);
          if (type === 'kite') this.offer('neonKite', now, .33, 1);
        }
        if (type === 'bloom' && !stage.spores.some(g=>g.x>player.x+1 && g.x<player.x+10)) {
          const links = spentSpores.size;
          this.offer(course+['Lift','Pair','Triple','Quad','Five','Six'][links-1], now, .29, links>1?3:2);
        }
        return;
      }
      switch (type) {
        case 'bloom':
          // Leave the first half of a close pair open for the connection.
          if (spentSpores.size > 1) this.offer('chain', now, .27, 3);
          else if (!stage.spores.some(p=>p.x>player.x+1 && p.x<player.x+10))
            this.offer('bloom', now, .24, 2);
          break;
        case 'spring': this.offer(hollow ? 'mushroom' : 'spring', now, .24, 1); break;
        case 'land-wood':
          // Keep the run-up on the last log clear for the two-spore jump.
          if (hollow && player.x < stage.flags[2]) this.offer('branch', now, .18);
          break;
        case 'dash': this.offer('dash', now); break;
        case 'kite': this.offer('kite', now, .34, 1); break;
      }
    }
  }
  next(run, now) {
    if(!this.pace)return;
    if(this.onAir(run)){
      const line=this.pending;
      if(!line || this.active || now<line.due)return;
      this.pending=null;
      if(now>line.expires)return;
      ++this.calls;
      // The booth can complain over a flag, but always call a fall or finish.
      if(line.priority<4){
        if(this.calls>=10 && this.calls%3===1)return 'live-spent';
        if(this.calls<10 && this.calls%4===0)return 'live-winded';
      }
      return 'live-'+line.cue;
    }
    const {stage, player:p, wait} = run;
    if (!p.won && wait <= 0) {
      const [zoneCue,back,idle] = ambientCues[stage.id-1];
      const inside = stage.id>=11 ? p.grounded && p.floor.mat!==stage.spans[0].mat :
        stage.id===10 ? p.grounded && p.floor.mat==='moon' :
        stage.id===9 ? p.grounded && p.floor.mat==='timber' :
        stage.id===8 ? p.grounded && p.floor.mat==='chocolate' :
        stage.id===7 ? p.grounded && p.floor.mat==='temple' :
        (stage.stormAmount ?? stage.caveAmount)(p.x) > .78;
      if (inside && !this.inZone) this.offer(zoneCue, now, .25, 1);
      this.inZone = inside;
      if (p.vx < -1) {
        this.turnFrom ??= p.x;
        if (this.turnFrom-p.x > 4.5) this.offer(back, now);
      } else this.turnFrom = null;
      if (p.grounded && Math.abs(p.vx)<.1) {
        this.idleSince ??= now;
        if (now-this.idleSince>10) this.offer(idle, now);
      } else {
        this.idleSince = null;
        if (this.pending?.cue===idle) this.pending=null;
      }
    }
    const line = this.pending;
    if (!line || this.active || now < line.due) return;
    this.pending = null;
    if (now > line.expires) return;
    const {cue} = line;
    if (openings.includes(cue)) this.lastIntro = now;
    const repeat = cue==='again' || cue.endsWith('Again');
    if (repeat || cue.endsWith('Fall') || ['sea','pond','tide','neonCrash'].includes(cue)) this.fallLines++;
    if (!repeat) this.lastPlayed.set(cue,now);
    return cue;
  }
}
