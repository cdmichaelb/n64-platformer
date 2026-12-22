import {instruments} from './intro-music.js';

// Sails at Sunrise • D major, 6/8 at 96 dotted quarters per minute.
// Bass, then the four strings of each harp voicing.
const D=[38,57,62,66,69], G=[43,55,59,62,67], DFs=[42,57,62,66,69];
const A=[45,55,61,64,69], Bm=[35,54,59,62,69], Em=[40,55,59,62,64];
const Fs7=[42,54,58,61,64], C=[36,55,60,64,67], GB=[35,55,59,62,67];
const call=[
  [D,69,74,-1,76,78,-1],
  [G,79,-1,76,74,0,71],
  [DFs,69,-1,66,69,74,-1],
  [A,76,-1,-1,0,71,73],
];
// Six eighth notes per bar. -1 extends the previous note and 0 rests.
const bars=[
  ...call,
  [Bm,74,-1,78,81,-1,79],
  [G,78,79,-1,76,74,-1],
  [Em,71,-1,74,78,76,-1],
  [A,73,-1,-1,69,-1,0],

  call[0],
  [G,79,-1,76,74,-1,76],
  [DFs,78,-1,74,73,71,69],
  [Fs7,73,-1,-1,70,-1,73],
  [Bm,74,-1,78,81,-1,-1],
  [G,83,-1,81,79,76,-1],
  [A,74,-1,76,73,-1,69],
  [D,74,-1,-1,-1,0,0],

  // The horn picks up the tune as the flute falls away over the water.
  [G,59,62,-1,66,-1,67],
  [Em,64,-1,-1,62,-1,59],
  [DFs,57,62,-1,66,-1,69],
  [Bm,66,-1,-1,62,61,59],
  [C,60,-1,64,67,-1,69],
  [GB,71,-1,69,67,64,-1],
  [Em,66,-1,67,69,71,-1],
  [A,73,-1,-1,0,0,0],

  ...call,
  [Bm,74,-1,78,81,-1,-1],
  [G,79,-1,78,76,74,-1],
  [DFs,78,-1,74,69,0,69],
  [A,71,-1,73,76,-1,73],
];

// The title and ending use the same sampled instruments. Mix each
// arrangement once, so drawing a busy shot can't move a downbeat.
export function scoreBuffer(ctx,seconds,unit,loop=false){
  const {harp,bow,horn}=instruments(ctx);
  const rate=harp.buffer.sampleRate, eighth=rate*unit;
  const frames=seconds*rate;
  const mix=ctx.createBuffer(2,frames,rate);
  const left=mix.getChannelData(0), right=mix.getChannelData(1);
  // Transpose the cartridge samples once. Wrap releases across bar one so
  // one looping source can keep time indefinitely, even on a busy frame.
  function note(voice,at,pitch,length,level,pan=0){
    const pcm=voice.buffer.getChannelData(0), speed=2**((pitch-voice.root)/12);
    const tail=(voice===bow?.32:voice===horn?.12:.07)*rate;
    const slope=1/tail;
    const end=Math.floor(Math.min(length*eighth+tail,(pcm.length-1)/speed));
    const l=level*Math.sqrt((1-pan)/2), r=level*Math.sqrt((1+pan)/2);
    let out=Math.round(at*eighth);
    for(let i=0;i<end;i++,out++){
      if(out===frames){
        if(!loop)break;
        out=0;
      }
      const x=i*speed, j=x|0;
      const v=(pcm[j]+(pcm[j+1]-pcm[j])*(x-j))*Math.min(1,(end-i)*slope);
      left[out]+=v*l;
      right[out]+=v*r;
    }
  }
  return {mix,note};
}

function renderTheme(ctx){
  const {harp,bell,flute,horn,bow,drum,snare}=instruments(ctx);
  const eighth=60/(96*3);
  const {mix,note}=scoreBuffer(ctx,6*bars.length*eighth,eighth,true);
  bars.forEach(([[bass,...chord],...line],i)=>{
    const t=6*i, bridge=i>=16 && i<24, chorus=i>=24;
    note(harp,t,bass,2.32,.18);
    note(harp,t+3,bass+(i%2?7:12),1.78,.14);
    chord.forEach((p,k)=>{
      note(bow,t+.03*k,p,5.58,bridge?.057:.045,(k-1.5)*.37);
      note(harp,t+1+.044*k,p,.68,.076,-.42);
      if(!bridge)note(harp,t+4+.034*(3-k),p,.6,.069,.46);
    });
    note(drum,t,38,1.5,.208,-.08);
    note(drum,t+3,50,1.32,.146,-.08);
    for(const j of [1,2,4,5])note(snare,t+j,67,.4,j===4?.085:.039,.44);
    if(!bridge && i>=8){
      note(drum,t+2.5,62,.7,.135,-.53);
      note(snare,t+3,55,.74,.077,-.29);
      if(i%2===0)note(drum,t+5,58,.6,.132,-.4);
    }
    if(i%4===3){
      note(drum,t+4.5,57,.72,.12,.38);
      note(drum,t+5,50,.88,.14,.14);
    }
    line.forEach((pitch,j)=>{
      if(pitch<=0)return;
      let n=1;
      while(line[j+n]===-1)n++;
      note(bridge?horn:flute,t+j,pitch,n-.28,bridge?.172:.169,-.12);
      if(chorus)note(horn,t+j,pitch-12,n-.34,.102,.19);
      if(n>=2 && !bridge)note(bell,t+j,pitch+12,3,.048,.36);
    });
    if(bridge || i%4===3) {
      chord.forEach((p,k)=>note(bell,t+3+k*.72,p+12,4,.085,k*.27-.36));
    }
  });
  return mix;
}

export function playTitleMusic(audio){
  const ctx=audio.ctx;
  if(!audio.buffers.has('title'))audio.buffers.set('title',renderTheme(ctx));
  const source=ctx.createBufferSource();
  source.buffer=audio.buffers.get('title');
  source.loop=true;
  const fade=audio.gain(audio.score,0);
  source.connect(fade);
  const room=ctx.createConvolver();
  room.normalize=false;
  room.buffer=audio.buffer('ir-cave');
  source.connect(room);
  room.connect(audio.gain(fade,.25));
  fade.gain.setTargetAtTime(.64,ctx.currentTime,.04);
  source.onended=()=>{source.disconnect();room.disconnect();fade.disconnect();};
  source.start();
  return ()=>{
    fade.gain.setTargetAtTime(0,ctx.currentTime,.016);
    source.stop(ctx.currentTime+.1);
  };
}
