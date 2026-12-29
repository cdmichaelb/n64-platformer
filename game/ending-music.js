import {instruments} from './intro-music.js';
import {scoreBuffer} from './title-music.js';
import script from '../bank/secrets.json' with {type:'json'};

export const creditsAt=28,festivalAt=60,curtain=76;
const cue=(scene,starts)=>script.ending[scene].map((clip,i)=>({
  clip,start:starts[i],end:starts[i]+clip.frames/script.rate,
}));
export const dialogue=[
  ...cue('home',[3.37,8.65,11.14,13.61,17.63,21.87,24.77]),
  ...cue('festival',[61.18,63.56,67.72,70.03]),
];
export const hornTimes=[15.94,16.64,20.92];

// Follow the recorded syllables even with the mixer muted. A short window
// smooths individual vibrations but still catches the spaces between words.
export function speechLevel(audio,line,t){
  if(!line || !audio.ctx)return 0;
  const take=audio.secretBuffer(line.clip);
  const pcm=take.getChannelData(0);
  const frame=Math.round((t-line.start)*take.sampleRate);
  const radius=Math.round(.037*take.sampleRate);
  let energy=0;
  for(let i=Math.max(0,frame-radius);i<Math.min(pcm.length,frame+radius);i+=4)
    energy+=pcm[i]*pcm[i];
  return Math.min(1,5.2*Math.sqrt(energy*2/radius));
}

// Two Blasts for Home. The Bay's rising fourth, first in a minor key
// under the storm, then in D major with two bars for each credit.
const D=[38,54,57,62,66], G=[43,55,59,62,69], A=[45,52,57,61,67];
const Bm=[35,54,59,62,66], Em=[40,55,59,62,64], Fs=[42,54,58,61,64];
const DA=[45,54,57,62,66], DG=[43,54,57,62,66];
const home=[
  [Bm,66,71,0,73,74,0,0,0],[G,79,0,78,0,76,74,0,0],
  [Em],[A],[D],[DA],[G],[DG],[D],[G],[A],[Bm],[G],[A,69,0,0,0,71,73,0,0],
];
const voyage=[
  [D,74,0,69,71,74,0,76,78], [G,79,0,0,78,76,74,71,0],
  [Bm,74,0,78,81,83,0,81,78], [A,76,0,0,73,69,0,0,0],
  [G,67,0,71,74,78,0,79,0], [D,78,0,76,74,69,0,66,0],
  [Em,64,0,67,71,74,0,76,0], [Fs,73,0,70,73,78,0,0,0],
  [Bm,83,0,81,78,74,0,71,0], [G,79,0,78,76,74,71,67,0],
  [D,69,0,74,76,78,0,81,0], [A,76,0,73,69,71,0,73,0],
  [Em,76,0,74,71,67,0,71,74], [DA,78,0,81,78,76,0,74,0],
  [A,73,0,71,69,76,0,73,0], [D,74,0,0,0,0,0,0,0],
];
const sky=[[DG],[G],[D],[Bm,74,78,81,86],[Em],[A],[D,69,74,78,81,86],[D]];

function finale(ctx){
  const {harp,bell,flute,horn,bow,drum,snare}=instruments(ctx);
  const {mix,note}=scoreBuffer(ctx,curtain,.25);
  [...home,...voyage,...sky].forEach(([[bass,...chord],...line],bar)=>{
    const t=bar*8,lively=bar>=14 && bar<29;
    const soft=bar>=2 && bar<13 || bar>=30 && bar<=35;
    const strings=soft?.027:lively?.058:.062;
    const arpeggio=[bass+12,...chord,chord[2],chord[1],chord[0]];
    note(bow,t,bass,7.6,strings*1.8);
    chord.forEach((p,i)=>note(bow,t+i*.03,p,7.43,strings,(i-1.5)*.39));
    for(let i=0;i<8;i++){
      if(soft && i%2 || bar===29 && i>3 || bar===37 && i>0)continue;
      note(harp,t+i,arpeggio[i],3.3,soft?.073:.125,i%2?.43:-.37);
    }
    if(lively || bar===29){
      note(drum,t,38,2,.3);
      if(lively){
        note(drum,t+4,45,2,.21);
        note(drum,t+5.5,52,1,.12,.4);
        for(const i of [2,3.5,6,7.5])note(snare,t+i,56,.96,i%1?.054:.129,-.39);
      }
    }
    line.forEach((pitch,i)=>{
      if(!pitch)return;
      let n=1;
      while(line[i+n]===0)n++;
      const level=soft?.065:.166;
      note(flute,t+i,pitch,n-.22,level,-.11);
      if(bar<2 || lively && bar%8>=4 || bar===29)note(horn,t+i,pitch-12,n-.28,level*.79,.22);
      if(n>=2 || bar>=30)note(bell,t+i,pitch+12,5,level*.46,.4);
    });
  });
  // Sixteen lights coming on in the swell, the last one at the Bay.
  for(let i=0;i<16;i++)note(bell,3+i*1.25,[66,69,71,74,78,79,81,86][i%8],5,.072,.49-i*.066);
  return mix;
}

// Mix during the first still frame, before the playback clock starts.
export function prepareEndingMusic(audio){
  if(audio.ctx && !audio.buffers.has('ending'))audio.buffers.set('ending',finale(audio.ctx));
}

// Leave a little water under the ferry while the player reads the log.
export function playHarbour(audio){
  const {ctx}=audio,fade=audio.gain(audio.ambience,0);
  const sea=ctx.createBufferSource();
  sea.buffer=audio.buffer('surf');
  sea.loop=true;
  sea.playbackRate.value=.83;
  sea.connect(fade);
  sea.start();
  fade.gain.setTargetAtTime(.105,ctx.currentTime,.34);
  return ()=>{
    fade.gain.setTargetAtTime(0,ctx.currentTime,.032);
    sea.stop(ctx.currentTime+.18);
  };
}

// A scene owns its voices as well as its mix. Starting from an offset
// resumes even the middle of a word after a pause or a hidden tab.
export function playEndingMusic(audio,elapsed,extended){
  const ctx=audio.ctx;
  prepareEndingMusic(audio);
  const now=ctx.currentTime,origin=now+.026-elapsed;
  const end=extended?curtain:festivalAt;
  const sources=[],buses={};
  for(const channel of ['voice','score','effects','ambience']){
    const gain=buses[channel]=audio.gain(audio[channel],0);
    gain.gain.linearRampToValueAtTime(1,now+.056);
    gain.gain.setTargetAtTime(0,Math.max(now+.056,origin+end-.75),.14);
  }
  function play(channel,buffer,start,level,pan=0,rate=1,until=end){
    const from=Math.max(elapsed,start),to=Math.min(until,start+buffer.duration/rate,end);
    if(from>=to)return;
    const src=ctx.createBufferSource(),panner=ctx.createStereoPanner();
    src.buffer=buffer;
    src.playbackRate.value=rate;
    panner.pan.value=pan;
    const fade=audio.gain(buses[channel],level);
    fade.gain.setValueAtTime(level,origin+Math.max(from,to-.036));
    fade.gain.linearRampToValueAtTime(0,origin+to);
    src.connect(panner).connect(fade);
    src.start(origin+from,(from-start)*rate);
    src.stop(origin+to);
    sources.push(src);
  }
  play('score',audio.buffers.get('ending'),0,.61);
  for(const {start,clip} of dialogue)if(start<end)play('voice',audio.secretBuffer(clip),start,1);
  for(const [name,i,at,level,pan,rate] of [
    ['breeze',0,0,.17,-.3,.83],['breeze',1,3,.115,.4,1.06],
    ['surf',1,7,.1,.46,.77],['surf',0,15,.083,-.49,.76],
    ['gull',1,7.87,.093,.47,1],['gull',0,26.6,.071,-.4,1],
    ['pennant',0,8,.078,-.13,.94],['surf',1,59.95,.085,-.3,.71],
  ])play('ambience',audio.buffer(name,i),at,level,pan,rate);
  play('effects',audio.buffer('land-wood'),14.43,.36,-.07);
  play('effects',audio.buffer('kite'),66.69,.35,.13);
  // The ferry answers in the same register as the cottage radio.
  for(const at of hornTimes){
    const {horn}=instruments(ctx);
    play('effects',horn.buffer,at,.18,-.44,2**((50-horn.root)/12),at+.49);
  }
  return ()=>{
    const t=ctx.currentTime;
    for(const bus of Object.values(buses)){
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0,t,.009);
    }
    for(const source of sources)source.stop(t+.055);
  };
}
