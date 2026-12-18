// Record one entire cycle through Web Audio, including the actual loop join.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const courses=['','hollow','neon','frost','cinder','desert','jungle','cake','haunt','orbit',
  'ridge','lantern','reef','clock','dragon','picnic'];
const stage=Math.max(0,courses.findIndex(name=>process.argv.includes('--'+name)))+1;
const entry=stage===1?'output/Kitewake.html':`output/Kitewake-Stage-${stage}.html`;
const prefix=stage===1?'':courses[stage-1]+'-';
const cycle=`output/${prefix}cycle.webm`;
const chrome=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']});
try {
  const page=await chrome.newPage({viewport:{width:640,height:360},acceptDownloads:true});
  await page.addInitScript(()=>{
    window.__kitewakeTest={frame(run,mode,sound){window.sound=sound;}};
    localStorage.setItem('kitewake.1',JSON.stringify({audio:{effects:0,ambience:0,voice:0}}));
  });
  await page.goto(pathToFileURL(entry).href,{timeout:90000});
  await page.click('#skipIntro');
  await page.waitForFunction(()=>window.sound && document.body.dataset.mode==='title',null,{timeout:90000});
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(()=>sound.stage.id),stage);
  const download=page.waitForEvent('download',{timeout:95000});
  await page.evaluate(async()=>{
    await sound.ready;
    const tap=sound.ctx.createMediaStreamDestination();
    sound.limiter.connect(tap);
    const rec=new MediaRecorder(tap.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000});
    const data=[];
    rec.ondataavailable=e=>data.push(e.data);
    rec.onstop=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob(data,{type:'audio/webm'}));
      a.download='cycle.webm';
      a.click();
    };
    rec.start(500);
    setTimeout(()=>rec.stop(),63750);
  });
  await (await download).saveAs(cycle);
  const pcm=execFileSync('ffmpeg',['-v','error','-i',cycle,'-ac','1','-ar','16000','-f','f32le','-'],{maxBuffer:8000000});
  const x=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4);
  assert.ok(x.length>63*16000);
  // Compare the 2.0s phrase after the downbeat to the first iteration.
  // A little tolerance covers the Opus codec and the capture clock.
  let best=0;
  for(let lag=-256;lag<=256;lag++){
    let ab=0,aa=0,bb=0;
    for(let j=16000;j<48000;j++){
      const u=x[j],v=x[j+960000+lag];
      ab+=u*v;aa+=u*u;bb+=v*v;
    }
    best=Math.max(best,ab/Math.sqrt(aa*bb));
  }
  console.log('Post-loop correlation',best);
  assert.ok(best>.90);
  execFileSync('ffmpeg',['-v','error','-y','-i',cycle,'-ss','56','-t','7.5',`output/${prefix}join.wav`]);
} finally {await chrome.close();}
