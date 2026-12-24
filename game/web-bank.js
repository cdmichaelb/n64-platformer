// WEB_AUDIO is the content-addressed manifest produced by tools/pages.js.
const media=WEB_AUDIO;
export let samples,speech,voyage,secrets,victory;

async function download(file,advance) {
  const response=await fetch(file.url);
  if (!response.ok) throw new Error(file.url+' returned '+response.status);
  if (!advance || !response.body) return response.arrayBuffer();
  const data=new Uint8Array(file.size);
  const stream=response.body.getReader();
  let at=0;
  for (;;) {
    const {value,done}=await stream.read();
    if (done) break;
    data.set(value,at);
    at+=value.length;
    advance(value.length);
  }
  if (at!==file.size) throw new Error('Incomplete download of '+file.url);
  return data.buffer;
}

async function unpack(bank,advance) {
  const [encoded,...rooms]=await Promise.all([bank,...bank.stereo].map(file=>download(file,advance)));
  // Decode at the original sample rate. All takes use offsets measured
  // in source samples, independent of the audio device's output rate.
  const decoder=new OfflineAudioContext(1,1,bank.rate);
  const decoded=await decoder.decodeAudioData(encoded);
  const mono=decoded.getChannelData(0);
  const pcm=new Int16Array(bank.frames);
  for(let i=0;i<Math.min(mono.length,pcm.length);i++)
    pcm[i]=Math.min(32767,Math.max(-32768,Math.round(mono[i]*32768)));
  rooms.forEach((raw,i)=>pcm.set(new Int16Array(raw),bank.stereo[i].offset));
  return pcm;
}

export async function preload(progress) {
  const banks=[media.bay,media.dispatch,media.voyage,media.secrets];
  progress.max=banks.flatMap(b=>[b,...b.stereo]).reduce((sum,r)=>sum+r.size,media.victory.size);
  const advance=bytes=>{progress.value+=bytes;};
  [samples,speech,voyage,secrets,victory]=await Promise.all([
    ...banks.map(bank=>unpack(bank,advance)),
    download(media.victory,advance).then(data=>new Uint8Array(data)),
  ]);
}

export function decodeMusic(context,id) {
  return Promise.all(media.music[id-1].map(async file=>context.decodeAudioData(await download(file))));
}
