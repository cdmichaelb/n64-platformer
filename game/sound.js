import {samples,speech,voyage,secrets,victory,decodeMusic} from './bank.js';
import manifest from '../bank/bay.json';
import {bay} from './stage.js';
import {Dispatch} from './dispatch.js';
import script from '../bank/dispatch.json';
import voyageScript from '../bank/voyage.json';
import secretScript from '../bank/secrets.json';
import {playDisco} from './disco.js';

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const level = {
  step: .206, land: .34, jump: .36, dash: .35, sail: .35, spring: .46,
  ring: .157, kite: .41, flag: .356, start: .31, win: .64, splash: .47,
  return: .34, click: .26, open: .27, gull: .202, bloom:.309, boost:.39, crack:.345, crumble:.418,
  warning:.36, impact:.32, hit:.5,
};
// Ground strikes are short. A direct hit has a heavier accent, but every
// hazard shares the same warning so the cue stays familiar between stages.
const hazardEffects={
  coconut:     {impact:'land-wood',rate:1.52,hit:'crack'},
  'spore drop':{impact:'splash',   rate:1.86,hit:'splash'},
  'pulse bomb':{impact:'launch',   rate:.78, hit:'crash'},
  snowball:    {impact:'land-snow',rate:1.18,hit:'drift'},
  scarab:      {impact:'scarab',   rate:1.09,hit:'quicksand'},
  cupcake:     {impact:'land-cap', rate:1.39,hit:'splash'},
  pumpkin:     {impact:'land-wood',rate:1.04,hit:'crumble'},
  saucer:      {impact:'land-alloy',rate:1.24,hit:'crash'},
  'hay bale':  {impact:'land-grass',rate:.83,hit:'drift'},
  teapot:      {impact:'scarab',  rate:1.34,hit:'crack'},
  urchin:      {impact:'splash',  rate:1.76,hit:'quicksand'},
  gear:        {impact:'land-alloy',rate:.84,hit:'launch'},
  'dragon egg':{impact:'land-basalt',rate:.79,hit:'crumble'},
  acorn:       {impact:'land-wood',rate:.71,hit:'crack'},
  meteor:      {impact:'crumble',  rate:1.32,hit:'melt'},
};
const surface=(mat,sample)=>({['step-'+mat]:'step-'+sample,['land-'+mat]:'land-'+sample});
const courseEffects={
  2:{spring:'boing'},
  3:{spring:'launch',bloom:'gate',splash:'crash'},
  4:{spring:'ski',bloom:'flake',splash:'drift'},
  5:{spring:'vent',bloom:'thermal',splash:'melt'},
  6:{bloom:'whirlwind',splash:'quicksand'},
  7:surface('temple','stone'),
  8:{...surface('sponge','cap'),...surface('chocolate','crust'),spring:'boing',bloom:'flake'},
  9:{...surface('slate','stone'),...surface('timber','wood'),spring:'ski',bloom:'thermal',splash:'drift'},
  10:{...surface('moon','sand'),spring:'launch',bloom:'gate',splash:'crash'},
  11:{...surface('turf','grass'),...surface('plank','wood'),spring:'boing'},
  12:{...surface('tile','sandstone'),...surface('cedar','wood'),spring:'ski',bloom:'thermal'},
  13:{...surface('coral','basalt'),...surface('shell','ice'),spring:'boing',bloom:'whirlwind'},
  14:{...surface('brass','alloy'),...surface('copper','grid'),spring:'launch',bloom:'gate',splash:'crash'},
  15:{...surface('marble','stone'),...surface('jade','ice'),spring:'vent',bloom:'flake',splash:'melt'},
  16:{...surface('sandwich','crust'),...surface('melon','moss'),...surface('lid','alloy'),
    spring:'boing',splash:'drift'},
};
// Distance and length of the swell on single courses. Two-act islands
// use the final stretch of each act, measured against its own bell.
const finales=[
  [117,27],[274,52],[307,57],[405,85],[491,104],
  [721,132],[903,170],[1128,212],
];
const movingBeds=new Set(['magma','traffic','surf','breeze','crickets','confetti','fizz',
  'leaves','reactor','shuttle','sails','paper','bubbles','undertow','gears','steam','wings']);
const usesCourseAudio=mode=>!['intro','title','ending','summary'].includes(mode);
const focus = {boost:[.77,.28],bloom:[.76,.21],win: [0, 2.63], kite: [.67, .39], flag: [.63, .36],
  splash: [.51, .43], start: [.58, .21], spring: [.83, .13], dash: [.87, .13]};

const ringPhrases=[[0,2,5,7,9,7,5,2],[-3,0,2,5,7,2,5,0],[5,2,0,2,5,9,7,5]];
const liftPhrase=[0,3,8,12,15,20,24,27]; // F#, A, D, rising to high A on the eighth bee.

export class Sound {
  config = {master: .9, score: .85, effects: .9, ambience: .82, voice: .82, captions: true, muted: false};
  stage = bay;
  decoded = new Map();
  stems = [];
  buffers = new Map();
  bags = new Map();
  emitters = [];
  voices = new Set();
  x = 0;
  y = 0;
  room = 0;
  nextGull = 3.75;
  note = 0;
  phrase = -1;
  moving = new Set();
  lastRing = -5;
  duckUntil = 0;
  duck = 1;
  energy = 0;
  mode = 'title';

  dispatch = new Dispatch();

  constructor(config, caption) {
    this.caption = caption;
    Object.assign(this.config, config);
    this.setCommentary(this.config.commentary);
  }
  setCommentary(value) {
    this.dispatch.setFrequency(value);
    this.config.commentary=this.dispatch.frequency;
    if(this.config.commentary==='off' && !this.story)this.hush();
  }
  gain(to, value = 1) {
    const g = this.ctx.createGain();
    g.gain.value = value;
    if (to) g.connect(to);
    return g;
  }
  target(param, value, speed = .043) {
    param.setTargetAtTime(value, this.ctx.currentTime, speed);
  }
  volume() {
    if (!this.ctx) return;
    const c = this.config;
    this.target(this.master.gain, c.muted ? 0 : c.master, .012);
    for (const key of ['score','effects','ambience','voice']) this.target(this[key].gain, c[key], .017);
    if (!this.canFollow()) this.hush();
    else if (this.dispatch.active) this.duckVoice();
    else if (!this.canSpeak()) this.target(this.bed.gain,1,.041);
  }
  // PCM is read once per clip, then shared by all active sources across retries.
  buffer(name, index = 0) {
    return this.decode(name+':'+index, samples, manifest.rate, ...manifest.clips[name][index]);
  }
  decode(key, data, rate, offset, frames, channels=1) {
    if (!this.buffers.has(key)) {
      const b = this.ctx.createBuffer(channels, frames, rate);
      const pcm = new Int16Array(data.buffer, data.byteOffset + offset*2, frames*channels);
      for (let c = 0; c < channels; c++) {
        const channel = b.getChannelData(c);
        for (let i = 0; i < frames; i++) channel[i] = pcm[i*channels+c] / 32768;
      }
      this.buffers.set(key, b);
    }
    return this.buffers.get(key);
  }
  pick(name) {
    return this.buffer(name, this.variant(name, manifest.clips[name]));
  }
  variant(name, options) {
    let bag = this.bags.get(name);
    if (!bag?.left.length) {
      const left = options.map((_,i)=>i);
      for (let i=left.length-1; i>0; i--) {
        const j = Math.floor(Math.random()*(i+1));
        [left[i],left[j]] = [left[j],left[i]];
      }
      if (left.at(-1) === bag?.last && left.length > 1)
        [left[0],left[left.length-1]] = [left.at(-1),left[0]];
      bag = {left};
      this.bags.set(name,bag);
    }
    bag.last = bag.left.pop();
    return bag.last;
  }
  canSpeak() {
    const c = this.config;
    return !c.muted && c.voice > 0 && c.master > 0;
  }
  canFollow() {
    return this.config.captions || this.canSpeak();
  }
  duckVoice() {
    this.target(this.bed.gain,this.canSpeak()?1-.39*this.config.voice:1,.041);
  }
  comment(type, run) {
    if(this.story){
      if(!['win','hit','splash'].includes(type))return;
      this.hush();
    }
    if (this.ctx && this.canFollow()) this.dispatch.event(type, run, this.ctx.currentTime);
  }
  secretBuffer(clip){
    return this.decode('secret:'+clip.offset,secrets,secretScript.rate,clip.offset,clip.frames);
  }
  hush() {
    const d = this.dispatch;
    if ((d.reply || this.story) && !d.active) this.target(this.bed.gain,1,.05);
    if(this.story){
      const {onEnd}=this.story;
      this.story=null;
      onEnd(false);
    }
    d.pending = d.reply = d.idleSince = d.turnFrom = null;
    if (!d.active) return;
    const {src,fade} = d.active;
    d.active = null;
    this.target(fade.gain,0,.007);
    d.lastEnd = this.ctx.currentTime+.045;
    src.stop(d.lastEnd);
    this.target(this.bed.gain,1,.05);
    this.caption('');
  }
  speak(cue, reply) {
    if(cue.startsWith('live-')){
      const lines=secretScript.commentary[cue.slice(5)];
      const clip=lines[this.variant(cue,lines)];
      this.playLine(cue,clip,this.secretBuffer(clip));
      return;
    }
    // Each dialogue bank starts at offset zero, including reply groups.
    const later=this.stage.id>=11;
    const index=later?voyageScript:script, prefix=later?'voyage:':'voice:';
    const lines = reply ? reply.choices : index.clips[cue];
    const bag = prefix+cue+(reply?':'+reply.offset:'');
    const clip = lines[this.variant(bag, lines)];
    const buffer=this.decode(prefix+clip.offset,later?voyage:speech,index.rate,clip.offset,clip.frames);
    this.playLine(cue,clip,buffer,reply);
  }
  // Finish the current remark, then reserve the radio through the last
  // punchline. An archive replay highlights its transcript instead of the HUD.
  conversation(id,onEnd,highlight){
    if(this.config.commentary==='off' && secretScript.reactions[id])return;
    // A new radio discovery takes priority over an achievement quip.
    if(this.story && secretScript.reactions[this.story.id] && secretScript.clips[id])this.hush();
    if(!this.canFollow() || !this.ctx || this.story)return;
    const d=this.dispatch;
    d.pending=d.reply=null;
    const lines=secretScript.clips[id]??secretScript.reactions[id];
    this.story={id,lines,onEnd,highlight,index:0,due:this.ctx.currentTime+.18};
  }
  nextLine(t){
    const story=this.story,d=this.dispatch;
    if(d.active || t<story.due || t<d.lastEnd+.28)return;
    const clip=story.lines[story.index];
    story.highlight?.(story.index);
    this.playLine(story.id,clip,this.secretBuffer(clip),null,story);
  }
  playLine(cue,clip,buffer,reply,story){
    const c = this.ctx, d = this.dispatch;
    const src = c.createBufferSource();
    src.buffer = buffer;
    const fade = this.gain(this.voice);
    src.connect(fade);
    // Keep both voices above the spatial mix and ease down the other
    // channels just before the first consonant.
    // A silent source still clocks captions, handoffs and story completion.
    // It never ducks the bed, even if the player mutes mid-sentence.
    this.duckVoice();
    const start = c.currentTime+.055;
    d.active = {src,fade,cue,text:clip.text};
    d.lastEnd = start+src.buffer.duration;
    if(!story){
      if (!reply && clip.replies) d.planReply(cue,clip);
      else if (cue==='pip') d.planComeback(clip);
    }
    const pip=story?clip.speaker==='Pip':cue==='pip';
    this.caption(this.config.captions && !story?.highlight ? clip.text : '', pip ? 'pip' : 'dispatch');
    src.onended = () => {
      src.disconnect();
      fade.disconnect();
      if (d.active?.src !== src) return;
      d.active = null;
      this.caption('');
      if(story){
        if(++story.index<story.lines.length)return;
        this.story=null;
        story.onEnd(true);
      }
      // Avoid a sudden swell of music in the short gap between speakers.
      this.target(this.bed.gain,1,d.reply || this.story ? .45 : .16);
    };
    src.start(start);
  }
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const c = this.ctx = new AudioContext({latencyHint:'interactive',sampleRate:manifest.rate});
    c.resume();
    const limiter = this.limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -4.8;
    limiter.knee.value = 4;
    limiter.ratio.value = 15;
    limiter.attack.value = .002;
    limiter.release.value = .138;
    limiter.connect(c.destination);
    this.master = this.gain(limiter,0);
    this.voice = this.gain(this.master);
    this.bed = this.gain(this.master);
    this.effects = this.gain(this.bed);
    this.ambience = this.gain(this.bed);
    this.score = this.gain(this.bed);
    // One seekable file, in island order. Every act can finish immediately
    // without a network request or a decode on the bell frame.
    c.decodeAudioData(victory.slice().buffer).then(buffer=>{this.jingles=buffer;})
      .catch(error=>console.warn('Victory music unavailable',error));
    this.musicFilter = this.lowpass(this.score,18400);
    this.ducker = this.gain(this.musicFilter,.58);
    this.band = this.gain(this.ducker);
    this.excitement = this.gain(this.band,0);
    this.world = this.gain(this.effects);
    this.returnFx = [];
    for (const [ir,initial] of [['ir-bay',.19],['ir-cave',0]]) {
      const room = c.createConvolver();
      room.normalize = false;
      room.buffer = this.buffer(ir);
      room.connect(this.effects);
      const send = this.gain(room,initial);
      this.world.connect(send);
      this.returnFx.push(send);
    }
    this.volume();
    if (usesCourseAudio(this.mode)) this.startCourse();
  }
  select(stage) {
    this.hush();
    this.dispatch.reset();
    this.stopVictory();
    this.duckUntil=0;
    if (stage===this.stage) return;
    this.stage=stage;
    if (!this.ctx || !usesCourseAudio(this.mode)) return;
    this.stopCourse();
    this.startCourse();
  }
  stopCourse() {
    // A decode that finishes after leaving the map must not start new stems.
    this.ready=null;
    this.musicReady=false;
    this.stopVictory();
    this.stopDisco?.();
    this.stopDisco=null;
    const t=this.ctx.currentTime;
    for (const {source,nodes} of this.emitters) {
      this.target(nodes.volume.gain,0,.037);
      source.stop(t+.22);
    }
    this.fadeStems();
    this.emitters.length=0;
    this.energy=this.duckUntil=this.nextTick=0;
    this.lastRing=-5;
    this.nextGull=t+3.75;
  }
  prepareMusic(id) {
    // A decoded stereo pair occupies about 42 MB. Refresh its position in
    // insertion order on every visit, keeping only the three latest pairs.
    let pair=this.decoded.get(id);
    if (pair) {
      this.decoded.delete(id);
    } else {
      pair=decodeMusic(this.ctx,id).catch(error=>{
        // An evicted preview can fail after a later visit started a new decode.
        if (this.decoded.get(id)===pair) this.decoded.delete(id);
        console.warn('Music unavailable',error);
        return [];
      });
    }
    this.decoded.set(id,pair);
    if (this.decoded.size>3) this.decoded.delete(this.decoded.keys().next().value);
    return pair;
  }
  startCourse() {
    this.startBeds();
    this.musicReady=false;
    const ready=this.prepareMusic(this.stage.id).then(tracks=>{
      if(this.ready!==ready || !tracks.length)return;
      this.startTracks(tracks);
    });
    this.ready=ready;
  }
  fadeStems() {
    const t=this.ctx.currentTime;
    for(const {source,fade} of this.stems) {
      fade.gain.cancelScheduledValues(t);
      this.target(fade.gain,0,.09);
      source.stop(t+.5);
    }
    this.stems.length=0;
  }
  startTracks(tracks) {
    this.fadeStems();
    const c=this.ctx,t=c.currentTime+.055;
    // Both layers launch together. Act 2 enters halfway through the loop.
    const offset=this.stage.act===2 ? tracks[0].duration/2 : 0;
    this.musicOrigin=t-offset;
    tracks.forEach((buffer,i)=>{
      const source=c.createBufferSource();
      source.buffer=buffer;
      source.loop=true;
      const fade=this.gain(i ? this.excitement : this.band,0);
      fade.gain.setTargetAtTime(1,t,.065);
      source.connect(fade);
      source.onended=()=>{source.disconnect();fade.disconnect();};
      source.start(t,offset);
      this.stems.push({source,fade});
    });
    this.musicReady=true;
  }
  playVictory() {
    this.stopVictory();
    if(!this.jingles)return;
    const source=this.ctx.createBufferSource(),fade=this.gain(this.score,.82);
    source.buffer=this.jingles;
    source.connect(fade);
    const offset=(this.stage.id-1)*3.8;
    this.victory={source,fade,offset};
    source.onended=()=>{
      source.disconnect();
      fade.disconnect();
      if(this.victory?.source===source)this.victory=null;
    };
    source.start(this.ctx.currentTime+.15,offset,3.8);
  }
  stopVictory() {
    if(!this.victory)return;
    const {source,fade}=this.victory;
    this.victory=null;
    this.target(fade.gain,0,.035);
    source.stop(this.ctx.currentTime+.19);
  }
  lowpass(dest,hz) {
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(hz, this.ctx.sampleRate*.48);
    lp.Q.value = -.55;
    lp.connect(dest);
    return lp;
  }
  // Stereo projection for the side-view camera. Stone walls obstruct the direct path.
  path(x,y,z,range) {
    const dx = x-this.x;
    const d = Math.hypot(dx,y-this.y,z);
    const occlusion = this.stage.obstruction(this.x,this.y,x,y,z);
    return {
      pan: clamp(dx/(3+Math.abs(dx)+Math.abs(z)*.45),-.94,.94),
      gain: (1-.71*occlusion)/(1+(d/range)**2),
      hz: Math.min(this.ctx.sampleRate*.46, 17300/(1+occlusion*11+d*.062))
    };
  }
  spatial(to) {
    const pan = this.ctx.createStereoPanner();
    pan.connect(to);
    const volume = this.gain(pan,0);
    const filter = this.lowpass(volume,14000);
    return {pan, volume, filter};
  }
  project(nodes,point,strength,instant=false) {
    for (const [param,value] of [[nodes.pan.pan,point.pan],[nodes.volume.gain,point.gain*strength],
                                 [nodes.filter.frequency,point.hz]]) {
      if (instant) param.value = value;
      else this.target(param,value,.078);
    }
  }
  startBeds() {
    const loop = (name, pos, amp, range, rate, clip=name) => {
      const source = this.ctx.createBufferSource();
      const nodes = this.spatial(this.ambience);
      source.buffer = this.pick(clip);
      source.loop = true;
      source.playbackRate.value = rate;
      source.connect(nodes.filter);
      source.start(0, Math.random()*source.buffer.duration);
      this.emitters.push({source,name, pos, amp, range, nodes});
    };
    const {flags,finish,floorAt,id}=this.stage;
    for (const side of [-1,1]) {
      if(id===16) {
        loop('breeze',[side*4,8,-3],.059,15,.84+side*.054);
        loop('crickets',[side*6,2,-4],.063,12,.71-side*.068);
        loop('bees',[side*.46,0,-.38],.095,2.76,2.43+side*.034,'relay');
      } else if(id===15) {
        loop('breeze',[side*6,8,-3],.102,16,.75+side*.046);
        loop('wings',[side*6,10,-6],.107,15,.53-side*.021,'pennant');
      } else if(id===14) {
        loop('gears',[side*5,1,-4],.087,14,.71+side*.037,'skate');
        loop('steam',[side*6,4,-2],.075,12,1.19-side*.086,'fumarole');
      } else if(id===13) {
        loop('bubbles',[side*4,3,-2],.092,12,1.71-side*.097,'magma');
        loop('undertow',[side*6,-3,-6],.116,17,.63+side*.041,'surf');
      } else if(id===12) {
        loop('breeze',[side*3,7,-3],.044,15,.92+side*.039);
        loop('crickets',[side*5,3,-4],.06,12,1.1+side*.074);
        loop('paper',[side*4,6,-2],.058,11,1.37-side*.102,'pennant');
      } else if(id===11) {
        loop('breeze',[side*4,8,-3],.105,16,1+side*.082);
        loop('sails',[side*7,5,-5],.086,14,.79-side*.086,'pennant');
      } else if(id===10) {
        // A low electrical hum inside the suit and the slow Doppler
        // sweep of station shuttles, with a separate beacon at each flag.
        loop('reactor',[side*3,3,-3],.062,17,.75+side*.007,'relay');
        loop('shuttle',[side*6,6,-5],.085,15,.79-side*.053,'traffic');
      } else if(id===9) {
        loop('crickets',[side*5,3,-2],.074,13,.83+side*.082);
        loop('breeze',[side*4,8,-4],.083,15,.72-side*.041);
        loop('leaves',[side*6,5,-3],.081,12,1.16+side*.114,'pennant');
      } else if(id===8) {
        // Raise the pitch of the bubble and cloth beds for the frothy
        // strawberry river below and little paper streamers overhead.
        loop('fizz',[side*5,-2,-2],.088,13,2.46+side*.171,'magma');
        loop('confetti',[side*5,7,-2],.067,12,1.56+side*.092,'pennant');
        loop('breeze',[side*3,8,1],.037,15,1.13-side*.063);
      } else if(id===7) {
        loop('crickets',[side*6,6,-2],.072,14,1+side*.092);
        loop('breeze',[side*4,8,1],.047,14,.85-side*.059);
        loop('surf',[side*3,2,-4],.158,13,1.21+side*.083);
        loop('drips',[side*2,3,-3],.096,9,1.12-side*.081);
      } else if(id===6) {
        loop('breeze',[side*4,6,-2],.046,15,.91+side*.044);
        loop('sandstorm',[side*6,3,-2],.21,17,1+side*.063);
      } else if(id===5) {
        loop('magma',[side*5,-3.1,-2],.161,14,1+side*.039);
        loop('breeze',[side*4,7,1],.046,15,.85+side*.043);
        for (const [a,b] of this.stage.tunnels)
          loop('fumarole',[(a+b)/2+side*14,3.1,-2],.086,13,1+side*.077);
      } else if(id===4) {
        loop('wind',[side*5,5,-4],.106,15,1+side*.046);
        for (const [a,b] of this.stage.tunnels)
          loop('glacier',[(a+b)/2+side*11,4,-1.9],.119,15,1+side*.068);
      } else if(id===3) {
        loop('traffic',[side*5,1,-4],.122,13,1+side*.029);
        loop('breeze',[side*4,7,1],.049,15,.94+side*.037);
      } else if(id===2) {
        loop('crickets',[side*5,4,-1.5],.062,13,1+side*.057);
        loop('breeze',[side*3,8,1],.045,14,.81-side*.037);
        for(const center of [115,251])
          loop('drips',[center+side*14,3,-2],.17,16,.91+side*.05);
      } else {
        loop('surf', [side*6,-3,-5],.132,13,1+.044*side);
        loop('breeze', [side*3,6,1],.051,14,1-.053*side);
        loop('drips', [100+side*9,2,-2],.167,12,1+.045*side);
      }
    }
    if(id===4) loop('skate',[0,0,0],.151,5,1);
    for (const px of [...flags,finish]) {
      const pos=[px,floorAt(px).top+2.55,-1];
      if(id===13) loop('pearl',pos,.103,4.2,1.26,'drips');
      else if(id===3 || id===10 || id===14) loop('relay',pos,.064,3.68,1);
      else if(id!==5) loop('pennant',pos,.139,3.68,.92+Math.random()*.16);
    }
  }
  play(name, x = this.x, y = this.y, intensity = 1, chain = 0, cakes = false) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const key = name.split('-')[0];
    if (key==='win') this.playVictory();
    else if (this.voices.size >= 32) return;
    if (this.voices.size > 20 && (key === 'step' || key === 'gull')) return;
    const ui = ['start','click','open','win','return'].includes(key);
    const src = c.createBufferSource();
    const alias = courseEffects[this.stage.id]?.[name];
    const hazard = cakes?hazardEffects.cupcake:hazardEffects[this.stage.hazard]??hazardEffects.meteor;
    src.buffer = this.pick(name==='warning'?'crash':hazard[name]??alias??name);
    if (this.stage.id===2 && key==='jump') intensity*=1-.17*this.room;
    if (this.stage.id===5) {
      if (key==='jump'||key==='dash') intensity*=.84;
      if (key==='bloom') intensity*=1.19;
      if (name==='land-crust') intensity*=.74;
    }
    if (this.stage.id===4) {
      if (name==='step-ice') intensity*=.55;
      if (key==='jump'||key==='dash') intensity*=.82;
      if (key==='bloom') intensity*=1.14;
    }
    if (this.stage.id===3 || this.stage.id>=8) {
      // Keep the rising notes of the chain distinct from ordinary jumps.
      if (key==='jump') intensity*=.84;
      if (key==='bloom') intensity*=1.16;
    }
    if (key==='warning' || key==='impact') {
      src.playbackRate.value=key==='warning'?1.45:hazard.rate;
    } else if (key === 'bloom') {
      src.playbackRate.value=2**(liftPhrase[clamp(chain-1,0,liftPhrase.length-1)]/12);
    } else if (key === 'ring') {
      if (t-this.lastRing > .55) {
        this.note=0;
        this.phrase=(this.phrase+1)%3;
      }
      // Alternate short answers in the score's D-major pentatonic scale.
      const line=ringPhrases[this.phrase];
      this.lastRing=t;
      src.playbackRate.value=2**(line[this.note%line.length]/12);
      intensity*= (this.note++? .84:1.16) * (t<this.duckUntil?.62:1);
    } else if (this.stage.id===16 && (key==='step' || key==='land')) {
      // Tiny boots over the crackle of toast, wet melon and tin lids.
      src.playbackRate.value=(key==='step'?1.43:1.21)+Math.random()*.12;
    } else if ((this.stage.id===8 && (key==='hit' || key==='boost')) || (cakes && key==='hit')) {
      // A short splat of frosting and the faster zip of a candy strip.
      src.playbackRate.value=key==='hit'?1.56:1.23;
    } else if (!['kite','start','flag','win','return'].includes(key)) {
      src.playbackRate.value = .955 + Math.random()*.09;
    }
    const target = ui ? this.effects : key === 'gull' ? this.ambience : this.world;
    const nodes = this.spatial(target);
    const point = ui ? {gain:1,hz:Math.min(17400,c.sampleRate*.46),pan:0} : this.path(x,y,key==='gull'?-3:0,9);
    this.project(nodes,point,intensity*level[key],true);
    // Keep the physical bell on Effects and leave its old arpeggio out
    // of the way of the island jingle on Music.
    if(key==='win' && this.victory)nodes.volume.gain.setTargetAtTime(0,t+.085,.043);
    // Long calls move past the runner, and wet tails remain where the source was.
    let motion;
    if (['gull','splash','spring','flag','bloom','crumble','impact'].includes(key)) {
      motion={nodes,x,y,z:key==='gull'?-3:0,vx:key==='gull'?-2.2:0,t,level:intensity*level[key]};
      this.moving.add(motion);
    }
    src.connect(nodes.filter);
    this.voices.add(src);
    src.onended = () => {
      this.voices.delete(src);
      if (motion) this.moving.delete(motion);
      src.disconnect();
      nodes.filter.disconnect();
      nodes.volume.disconnect();
      nodes.pan.disconnect();
    };
    if (focus[key] && (t>=this.duckUntil || focus[key][0]<=this.duck)) {
      this.duck=focus[key][0];
      this.duckUntil=t+focus[key][1];
      this.target(this.ducker.gain,.75*this.duck,.025);
    }
    src.start();
  }
  update(run, mode) {
    const {player} = run;
    this.x = player.x;
    this.y = player.y+.84;
    if (!this.ctx || !usesCourseAudio(mode)) {
      if(this.ctx && usesCourseAudio(this.mode)){
        this.hush();
        this.stopCourse();
      }
      this.mode=mode;
      return;
    }
    if (!usesCourseAudio(this.mode)) this.startCourse();
    // Crossfade the preview or results music into a fresh downbeat.
    // Resuming from pause keeps the existing playhead and disco beat.
    if(mode==='run' && (this.mode==='map' || this.mode==='won') && this.musicReady)
      this.startTracks(this.stems.map(({source})=>source.buffer));
    const t = this.ctx.currentTime;
    if (t < (this.nextTick||0) && mode === this.mode) return;
    this.mode = mode;
    this.nextTick = t+.032;
    if(this.story && mode===(this.story.highlight?'map':'run'))this.nextLine(t);
    else if (mode!=='run' && mode!=='won') this.hush();
    else if (this.canFollow()) {
      const reply = this.dispatch.takeReply(run,t);
      const cue = reply?.cue ?? this.dispatch.next(run,t);
      if (cue) this.speak(cue,reply);
    }
    const cave = this.room = this.stage.caveAmount(this.x);
    const quiet = mode === 'paused' || mode === 'settings';
    const disco=this.musicReady && mode==='run' && !player.won && run.cheats.active('disco');
    if(disco && !this.stopDisco)this.stopDisco=playDisco(this);
    if(!disco && this.stopDisco){
      this.stopDisco();
      this.stopDisco=null;
    }
    const results=mode==='won' || player.won;
    const target = quiet ? .26 : mode==='map' ? .52 : results ? .43 : .75-.085*cave;
    const cutoff = quiet ? 1700 : mode==='map' ? 5400 : results ? 8200 : 18100-14900*cave;
    this.target(this.musicFilter.frequency,cutoff,.19);
    this.target(this.ducker.gain,target*(t<this.duckUntil?this.duck:1),t<this.duckUntil?.026:results?.42:.16);
    this.target(this.world.gain,quiet?.28:1);
    this.target(this.returnFx[0].gain,.21*(1-cave));
    this.target(this.returnFx[1].gain,this.stage.id===13?.28:(this.stage.id===2?.51:.685)*cave);
    const fast = Math.min(1,Math.abs(player.vx)/8);
    const swell=finales[this.stage.id-1];
    const finale=swell ? (this.x-swell[0])/swell[1] : (this.x/this.stage.finish-.8)/.15;
    this.energy += ((mode==='run'? (.49*fast + .51*clamp(finale,0,1)) : 0)-this.energy)*.053;
    this.target(this.excitement.gain,disco?.88:.98*this.energy*(1-.76*cave),.21);
    // Pan the spray past each waterfall. Reuse the same stereo pairs in
    // the quiet stretch between falls instead of running one set per cliff.
    const falls=this.stage.waterfalls?.reduce((a,b)=>Math.abs(a-this.x)<Math.abs(b-this.x)?a:b);
    // The wing buzz follows the nearest unspent bee. One detuned pair
    // serves the whole route, even on the final crossing.
    const bee=this.stage.id===16 && this.stage.spores.reduce((near,lift)=>
      run.spentSpores.has(lift) || (near && Math.abs(near.x-this.x)<Math.abs(lift.x-this.x))
        ? near : lift,null);
    for (const {source,name,pos,amp,range,nodes} of this.emitters) {
      let [x,y,z]=pos, mult=1;
      if (name==='bees') {
        if (bee) {
          x+=bee.x;
          y+=bee.y;
        } else mult=0;
      } else if (falls!=null && (name==='surf'||name==='drips')) {
        x+=falls;
        mult=clamp((17-Math.abs(falls-this.x))/8,0,1);
      } else if (movingBeds.has(name)) x+=this.x;
      else if (name==='drips'||name==='glacier'||name==='fumarole') mult=cave;
      if (name==='sandstorm') {
        x+=this.x;
        mult=this.stage.stormAmount(this.x);
      }
      if (name==='wind') {
        x+=this.x;
        mult=.72+fast*.46;
      }
      if (name==='skate') {
        x=this.x;
        y=player.y;
        const sliding=mode==='run' && !run.wait && player.grounded && player.floor.mat==='ice';
        const speed=Math.abs(player.vx)/10.25;
        mult=sliding ? speed*(player.vx*player.facing<0?1.85:1) : 0;
        this.target(source.playbackRate,.67+.51*speed,.064);
      }
      if (name==='breeze') mult=.74+fast*.75;
      if (name==='crickets') mult=1-.71*cave;
      this.project(nodes,this.path(x,y,z,range),amp*mult*(quiet?.49:1));
    }
    for (const m of this.moving) {
      const point=this.path(m.x+(t-m.t)*m.vx,m.y,m.z,9);
      this.project(m.nodes,point,m.level);
    }
    if (this.stage.id===1 && !quiet && mode==='run' && cave<.2 && t>this.nextGull) {
      this.nextGull=t+6+Math.random()*8;
      this.play('gull',this.x+(Math.random()<.5?-7:7),6.2);
    }
  }
}
