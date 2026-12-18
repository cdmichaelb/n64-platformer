// The First Gust • D major, 120 bpm. Make one sample per instrument and
// transpose it for each note, like the small sound bank on a cartridge.
const {sin, exp, PI, min, max} = Math;
const banks=new WeakMap();
export function instruments(ctx) {
  if(banks.has(ctx))return banks.get(ctx);
  function voice(root, seconds, wave) {
    const buffer=ctx.createBuffer(1,seconds*24000,24000);
    const pcm=buffer.getChannelData(0), hz=440*2**((root-69)/12);
    for(let i=0;i<pcm.length;i++) {
      const t=i/24000;
      pcm[i]=wave(t,2*PI*hz*t);
    }
    return {root,buffer};
  }
  const harp=voice(64,1.5,(t,p)=>min(1,t*450)*exp(-t*3.3)*
    (sin(p)+.53*sin(2.001*p)*exp(-t*4)+.24*sin(3.008*p)*exp(-t*9)+.17*sin(5.03*p)*exp(-t*27)));
  const bell=voice(81,2.5,(t,p)=>min(1,t*300)*exp(-t*2)*
    (.8*sin(p)+.22*sin(1.003*p)+.31*sin(2.68*p)*exp(-t*7)+.21*sin(4.07*p)*exp(-t*12)));
  const bow=voice(66,3,(t,p)=>{
    const a=p*.995+.31*sin(32*t), b=p*1.005+.28*sin(36*t);
    return min(1,t*5)*(.44*(sin(a)+sin(b))+.26*sin(2*a)+.19*sin(3*b)+.12*sin(4*a)+.09*sin(5*b));
  });
  const flute=voice(76,2,(t,p)=>{
    const q=p-.94*(1-exp(-t*88))+.36*min(1,t*4)*sin(33*t);
    return min(1,t*39)*(sin(q)+.19*sin(2*q)+.095*sin(3*q)+.13*sin(4*q)*exp(-t*11));
  });
  const horn=voice(67,3,(t,p)=>{
    const q=p-.63*(1-exp(-t*56));
    return min(1,t*21)*(.82*sin(q)+.45*sin(2*q)+.26*sin(3*q)+.14*sin(4*q)
      +.23*sin(p*1.006)+.32*sin(5*q)*exp(-t*13));
  });
  const drum=voice(38,1,(t,p)=>{
    const q=p+3.7*(1-exp(-t*56));
    return min(1,t*700)*exp(-t*6)*(sin(q)+.36*sin(q*1.52)+.23*sin(q*2.13)*exp(-t*19));
  });
  let seed=1729;
  const snare=voice(54,.32,(t,p)=>{
    seed=(seed*16807)%2147483647;
    return min(1,t*590)*exp(-t*17)*((sin(p)+.27*sin(1.62*p))*exp(-t*14)+seed/1073741824-1);
  });
  const bank={harp,bell,bow,flute,horn,drum,snare};
  banks.set(ctx,bank);
  return bank;
}

export function playIntroMusic(audio,elapsed) {
  const ctx=audio.ctx, begin=ctx.currentTime;
  const {harp,bell,bow,flute,horn,drum,snare}=instruments(ctx);
  const score=audio.gain(audio.score), effects=audio.gain(audio.effects), sea=audio.gain(audio.ambience);
  const hall=ctx.createConvolver();
  hall.normalize=false;
  hall.buffer=audio.buffer('ir-cave');
  hall.connect(audio.gain(score,.31));
  const ensemble=audio.gain(score,.58);
  ensemble.connect(hall);
  const sources=[];
  const now=ctx.currentTime;
  elapsed+=now-begin;
  const origin=now-elapsed+.025;
  for(const bus of [score,effects,sea]) {
    bus.gain.setValueAtTime(0,now);
    bus.gain.linearRampToValueAtTime(1,now+.075);
    bus.gain.setTargetAtTime(0,max(now+.075,origin+29),.17);
  }
  // Seek into active notes when the browser grants audio partway through a shot.
  function play(bus,buffer,start,duration,rate,volume,pan,release) {
    const length=min(duration,buffer.duration/rate), seek=max(0,elapsed-start);
    if(seek>=length) return;
    const src=ctx.createBufferSource(), stereo=ctx.createStereoPanner();
    src.buffer=buffer;
    src.playbackRate.value=rate;
    stereo.pan.value=pan;
    stereo.connect(bus);
    const end=origin+start+length;
    const env=audio.gain(stereo,volume*min(1,(length-seek)/release));
    env.gain.setValueAtTime(env.gain.value,max(origin+start+seek,end-release));
    env.gain.linearRampToValueAtTime(0,end);
    src.connect(env);
    src.start(origin+start+seek,seek*rate);
    src.stop(end);
    sources.push(src);
  }
  function note(instrument,beat,pitch,beats,level,pan=0) {
    const release=instrument===bow?.34:instrument===horn?.15:.082;
    play(ensemble,instrument.buffer,beat*.5,beats*.5+release,
      2**((pitch-instrument.root)/12),level,pan,release);
  }

  // The harp picks out the harmony over the water, then runs in eighths
  // along the pier. The low strings and drums open out on takeoff (beat 29).
  const changes=[
    [0,4,38,57,62,64,66], [4,4,43,55,59,62,69], [8,4,45,57,62,64,71],
    [12,4,42,57,62,64,66], [16,3,43,55,59,62,66], [19,2,45,57,61,64,69],
    [21,4,47,54,57,59,62], [25,2,43,55,59,62,69], [27,2,45,57,61,64,69],
    [29,4,38,54,57,62,64], [33,4,37,52,57,61,64], [37,4,35,54,57,59,62],
    [41,2,45,52,57,61,64], [43,4,43,55,59,62,69], [47,3,45,55,57,61,64],
    [50,5,38,54,57,62,64], [55,4,38,57,62,66,71]
  ];
  for(const [beat,n,bass,...chord] of changes) {
    const running=beat>=21 && beat<50, flying=beat>=29;
    note(bow,beat,bass,n,flying?.136:.095);
    chord.forEach((p,i)=>note(bow,beat+i*.017,p,n-.1,flying?.082:.053,(i-1.5)*.38));
    const arp=[bass+12,...chord,chord[2],chord[1],chord[0]];
    for(let i=0;i<n*2;i++) {
      if(!running && i%4===3) continue;
      note(harp,beat+i/2,arp[i%8],running?1.3:2.6,i%4?.114:.156,i%2?-.38:.33);
      if(running && i%4===2) note(snare,beat+i/2,54,1,flying?.18:.10,-.25);
      if(running && flying && i%4===3) note(harp,beat+i/2,arp[i%8]+12,.48,.112,.41);
    }
    if(running || beat===50) {
      note(drum,beat,beat===50?33:36,2,flying?.32:.23);
      note(horn,beat,bass,1.6,flying?.12:.09,.07);
      if(n===4) note(drum,beat+2,41,1.6,.17);
    }
  }

  // A rising fourth calls across the bay. Pip answers it, and the horns
  // carry the melody an octave below the flute once he leaves the ground.
  const melody=[
    [1.5,69,.44],[2,74,1.45],[3.5,76,.44],[4,79,1.6],[6,76,.74],[7,74,.5],[7.5,71,.4],[8,69,2],
    [12,66,.42],[12.5,69,.42],[13,74,1.2],[14.5,69,.42],[15,76,.86],
    [16,74,1.3],[17.5,71,.42],[18,67,.82],[19,69,1.4],
    [21,66,.64],[22,71,.7],[23,74,.42],[23.5,73,.42],[24,71,.69],
    [25,67,.44],[25.5,69,.44],[26,71,.7],[27,73,.64],[28,76,.45],[28.5,69,.42],
    [29,74,1.4],[30.5,76,.43],[31,78,1.2],[32.5,81,.45],[33,76,1.7],
    [35,73,.7],[36,69,.45],[36.5,73,.45],[37,74,1.4],[38.5,76,.43],[39,78,1.3],[40.5,81,.43],
    [41,76,1.3],[42.5,74,.44],[43,79,1.6],[45,78,.9],[46,74,.75],
    [47,76,.86],[48,73,.42],[48.5,69,.42],[49,64,.4],[49.5,69,.4],[50,74,3.8]
  ];
  for(const [beat,pitch,n] of melody) {
    note(flute,beat,pitch,n,beat<21?.132:.163,-.075);
    if(beat>=29) note(horn,beat,pitch-12,n,.151,.16);
    if(n>=1) note(bell,beat,pitch+12,3,beat<21?.061:.082,.39);
  }
  for(const [beat,line] of [[0,[74,78,81,88]],[10,[76,81,83,86]],[28,[76,81,85,88]],
    [49,[69,73,76,81]],[53,[74,78,81,88]],[55,[86]]]) {
    line.forEach((pitch,i)=>note(bell,beat+i*.25,pitch,4,.102,i*.36-.58));
  }
  for(const beat of [26.5,27.5,28,28.25,28.5,28.75,48,48.75,49,49.5]) {
    note(drum,beat,48,1,.151,.22);
  }

  // Bring up the breeze as the pier falls away. These use the same mixer
  // sliders and Foley recordings as the playable Bay.
  function sound(bus,name,index,start,level,pan,rate=1) {
    play(bus,audio.buffer(name,index),start,30-start,rate,level,pan,.3);
  }
  sound(sea,'surf',0,0,.096,-.49,.86);
  sound(sea,'surf',1,0,.088,.55,.81);
  sound(sea,'gull',1,1.2,.064,-.56);
  sound(sea,'breeze',0,12.8,.095,.39,.84);
  sound(sea,'breeze',1,13.8,.09,-.46,.88);
  for(let i=0;i<16;i++) sound(effects,'step-wood',i%9,10.5+i*.25,.154,i*.043-.34);
  sound(effects,'dash',1,14.45,.26,0,.76);
  sound(effects,'pennant',0,14.5,.105,.4,.7);
  sound(effects,'dash',2,24.66,.23,.25,.65);

  return function stop() {
    const t=ctx.currentTime;
    for(const bus of [score,effects,sea]) {
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0,t,.01);
    }
    for(const src of sources) src.stop(t+.06);
    sources.length=0;
  };
}
