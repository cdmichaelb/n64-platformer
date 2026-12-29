// Make a project-relative static site. Keep multichannel room impulses exact.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {build} from 'esbuild';

let out;
export function desktopPage(template){
  const policy="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
  return template.replace('<title>', '<meta http-equiv="Content-Security-Policy" content="'+policy+'"><title>');
}
function asset(name,ext,bytes) {
  const hash=createHash('sha256').update(bytes).digest('hex').slice(0,12);
  const url=name+'-'+hash+'.'+ext;
  writeFileSync(out+'/'+url,bytes);
  return {url,size:bytes.length};
}

export function encode(name,rate=0,kbps=192) {
  const raw=rate?['-f','s16le','-ar',String(rate),'-ac','1']:[];
  const dest='output/'+name+'.mp3';
  // Write a seekable file so the MP3 header includes gapless delay and padding.
  execFileSync('ffmpeg',['-nostdin','-v','error','-y',...raw,'-i','bank/'+name+(rate?'.pcm':'.wav'),
    '-map_metadata','-1','-c:a','libmp3lame','-b:a',kbps+'k',dest]);
  return readFileSync(dest);
}

function bank(name,kbps) {
  const {rate,clips}=JSON.parse(readFileSync('bank/'+name+'.json','utf8'));
  const pcm=readFileSync('bank/'+name+'.pcm');
  const stereo=[];
  // The effect index interleaves just the stereo impulses. Restore them after
  // decoding the mono bank so compression cannot smear the channel boundaries.
  if(name==='bay') for (const [key,takes] of Object.entries(clips)) {
    for(const [offset,frames,channels] of takes) if(channels>1) {
      stereo.push({...asset(key,'pcm',pcm.subarray(offset*2,(offset+frames*channels)*2)),offset});
    }
  }
  return {...asset(name,'mp3',encode(name,rate,kbps)),rate,frames:pcm.length/2,stereo};
}

export async function buildPages(template,desktopDir) {
  out=desktopDir??'output/pages';
  mkdirSync(out,{recursive:true});
  const media={bay:bank('bay',128),dispatch:bank('dispatch',64),voyage:bank('voyage',64),secrets:bank('secrets',64),
    victory:asset('victory','mp3',encode('victory')),
    music:[
      ['score','lift'],['hollow','bloom'],['neon','turbo'],['frost','flurry'],
      ['cinder','eruption'],['desert','sirocco'],['jungle','cascade'],['cake','sprinkles'],
      ['haunt','wisp'],['orbit','nova'],
      ['ridge','sails'],['lantern','festival'],['reef','current'],['clock','chime'],['dragon','crown'],
      ['picnic','scurry'],
    ].map(pair=>pair.map(name=>asset(name,'mp3',encode(name))))};
  const bundle=await build({
    entryPoints:[desktopDir?'desktop/entry.js':'game/web.js'],format:'esm',target:'es2022',bundle:true,minify:true,write:false,
    define:{WEB_AUDIO:JSON.stringify(media)},
    plugins:[{name:'hosted-audio',setup(builder){
      builder.onResolve({filter:/^\.\/bank\.js$/},()=>({path:resolve('game/web-bank.js')}));
    }}],
  });
  const script=asset('kitewake','js',bundle.outputFiles[0].contents);
  const page=template
    .replace('</style>',()=>readFileSync('game/web.css','utf8')+'</style>')
    .replace('<script>/*GAME*/</script>',()=>`
    <div id="loading" role="status">
      <label for="transfer">Loading Kitewake</label>
      <progress id="transfer" value="0" max="1"></progress>
      <button id="retry" hidden>Try again</button>
      <noscript>Enable JavaScript to play.</noscript>
    </div>
    <script type="module" src="./${script.url}"></script>`);
  writeFileSync(out+'/index.html',page);
  console.log('Web build ready in '+out+' with '+script.url);
}
