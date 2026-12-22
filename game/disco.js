// Each one-minute island loop has a whole number of four-beat patterns.
// Count quarters in the Hollow's 6/8 and double the Reef's slow pulse.
const beats=[128,144,136,120,144,128,128,128,120,144,128,128,128,120,128,128];

// Channel one carries the drums. Channel two turns down the island band
// briefly under each kick, leaving space for the melody on the offbeats.
function pattern(ctx,bpm) {
  const rate=24000, buffer=ctx.createBuffer(2,Math.round(4*60/bpm*rate),rate);
  const drums=buffer.getChannelData(0), pump=buffer.getChannelData(1);
  const {sin,exp,PI,min}=Math;
  let seed=179,prev=0;
  for(let i=0;i<drums.length;i++){
    const beat=4*i/drums.length, t=(beat%1)*60/bpm;
    const attack=min(1,t*700);
    const phase=2*PI*(53*t+1.65*(1-exp(-62*t)));
    const kick=attack*(.51*sin(phase)+.13*sin(2*phase))*exp(-11*t);
    pump[i]=-.37*attack*exp(-11*t);
    seed=seed*16807%2147483647;
    const noise=seed/1073741824-1;
    // Short bursts on two and four imitate a handful of claps.
    const clap=beat%2>=1 ? .21*noise*exp(-17*t)*(t<.04?(.55+.45*sin(t*516)):1) : 0;
    const off=(beat%1)>=.5, s=(beat%.25)*60/bpm;
    const hat=(noise-prev)*min(1,1200*s)*(off && beat%.5<.25?.082*exp(-24*s):.037*exp(-76*s));
    drums[i]=kick+clap+hat;
    prev=noise;
  }
  return buffer;
}

export function playDisco(audio){
  const {ctx,buffers,stage,stems,musicOrigin}=audio;
  const bpm=beats[stage.id-1], key='disco:'+bpm;
  if(!buffers.has(key))buffers.set(key,pattern(ctx,bpm));
  const source=ctx.createBufferSource(), fade=audio.gain(null,0), split=ctx.createChannelSplitter(2);
  source.buffer=buffers.get(key);
  source.loop=true;
  source.connect(fade);
  fade.connect(split);
  split.connect(audio.ducker,0);
  split.connect(audio.band.gain,1);
  // Join both stems in place after a pause or Chaos change. Account for
  // rounding in both decoded lengths so the downbeats stay aligned.
  const duration=4*stems[0].source.buffer.duration/bpm;
  const rate=source.playbackRate.value=source.buffer.duration/duration;
  const start=Math.max(ctx.currentTime+.015,musicOrigin);
  source.start(start,((start-musicOrigin)%duration)*rate);
  fade.gain.setTargetAtTime(1,start,.035);
  source.onended=()=>{source.disconnect();fade.disconnect();split.disconnect();};
  return ()=>{
    fade.gain.cancelScheduledValues(ctx.currentTime);
    audio.target(fade.gain,0,.024);
    source.stop(ctx.currentTime+.14);
  };
}
