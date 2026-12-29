import {build} from 'esbuild';
import {basename} from 'node:path';
import {buildPages,encode} from './pages.js';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=path=>readFileSync(path,'utf8');
const font=(name,weight)=>readFileSync('node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+weight+'-normal.woff2').toString('base64');
const css=read('game/style.css').replace('FREDOKA',font('fredoka',700)).replace('NUNITO',font('nunito',800))
  +'\n'+read('game/patch-book.css')+'\n'+read('game/cheats.css')+'\n'+read('game/ending.css')
  +'\n'+read('game/controls.css')+'\n'+read('game/results.css');
const notices=['three','@fontsource/fredoka','@fontsource/nunito'].map(name=>name+'\n'+read('node_modules/'+name+'/LICENSE')).join('\n');
const template=read('game/index.html')
  .replace('/*STYLES*/',()=>css)
  .replace('</body>',()=>'<script type="text/plain" id="notices">'+notices+'</script></body>');

mkdirSync('output',{recursive:true});
if (process.argv.includes('--deck')) {
  const {buildDeck}=await import('./deck.js');
  await buildDeck(template);
} else if (process.argv.includes('--desktop')) {
  const {buildDesktop}=await import('./desktop.js');
  await buildDesktop(template);
} else if (process.argv.includes('--pages')) {
  await buildPages(template);
} else {
  const result=await build({
    entryPoints:['game/main.js'],bundle:true,minify:true,format:'iife',
    target:'es2022',write:false,loader:{'.pcm':'binary'},
    // Embedding the raw WAVs would push a single script past V8's
    // string limit. Keep speech and effects sample-exact and share the
    // seekable music encoding with Pages for gapless, portable playback.
    plugins:[{name:'offline-music',setup(builder){
      builder.onLoad({filter:/\.wav$/},({path})=>({
        contents:encode(basename(path,'.wav')),loader:'binary',
      }));
    }}],
  });
  const page=template.replace('/*GAME*/',()=>result.outputFiles[0].text);
  writeFileSync('output/Kitewake.html',page);
  // Same game and local media, with controller prompts before the first input.
  writeFileSync('output/Kitewake-Deck.html',page.replace('<body data-mode=', '<body data-handheld data-mode='));
  for (let id=2;id<=16;id++) {
    writeFileSync('output/Kitewake-Stage-'+id+'.html',page.replace('data-stage="1">','data-stage="'+id+'">'));
  }
  console.log('Offline build: output/Kitewake.html, '+(page.length/1e6).toFixed(1)+' MB');
}
