// Drive the production loop with button states only. Record the actual canvas and
// post-limiter master on the same MediaRecorder clock, before the sound device.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const desert=process.argv.includes('--desert');
const lava=process.argv.includes('--cinder');
const winter=process.argv.includes('--frost');
const city=process.argv.includes('--neon');
const forest=process.argv.includes('--hollow');
const tag=process.argv.slice(2).find(s=>!s.startsWith('--'))||(desert?'desert':lava?'cinder':winter?'frost':city?'neon':forest?'hollow':'gameplay');
const recovery=!process.argv.includes('--direct');
const listen=process.argv.includes('--listen');
const twice=!desert && !lava && !winter && !city && !forest && recovery && process.argv.includes('--twice');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const base='output/'+tag;
const page=await browser.newPage({viewport:{width:1280,height:720},acceptDownloads:true});
const errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
page.on('console',m=>console.log(m.text().slice(0,600)));
try {
  const driver=readFileSync(desert?'tests/desert-route.js':lava?'tests/cinder-route.js':winter?'tests/frost-route.js':city?'tests/neon-route.js':forest?'tests/hollow-route.js':'tests/route.js','utf8').replace('export function route','function route');
  await page.addInitScript({content:driver+'; window.driver=route({splash:'+recovery+',listen:'+listen+',twice:'+twice+'});'});
  await page.addInitScript(()=>{
    const now=()=>performance.now()/1000;
    let start=0, frames=0, finish=0;
    const data=[],events=[],lines=[];
    let last=null;
    window.__kitewakeTest={
      input:run=>window.driver(run),
      event:(type,x,y)=>events.push([+(now()-start).toFixed(3),type,+x.toFixed(2),+y.toFixed(2)]),
      frame(run,mode,audio,scene) {
        window.currentX=run.player.x;
        window.ready=true;
        if(!audio.ctx || window.report)return;
        if(!start) {
          start=now();
          const out=audio.ctx.createMediaStreamDestination();
          audio.limiter.connect(out);
          const stream=scene.renderer.domElement.captureStream(30);
          stream.addTrack(out.stream.getAudioTracks()[0]);
          const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:6500000,audioBitsPerSecond:192000});
          rec.ondataavailable=e=>data.push(e.data);
          rec.onstop=()=>{
            const a=document.createElement('a');
            a.href=URL.createObjectURL(new Blob(data,{type:'video/webm'}));
            a.download='gameplay.webm';
            a.click();
          };
          rec.start(1000);
          window.rec=rec;
        }
        const active=audio.dispatch.active;
        if (active && last!==active) lines.push([+(now()-start).toFixed(3),active.cue,active.text]);
        last=active;
        frames++;
        if (run.player.won && !finish) finish=now();
        if (finish && now()>finish+4.15 && !active && !audio.dispatch.reply && !audio.dispatch.pending &&
            audio.ctx.currentTime > audio.dispatch.lastEnd+.55) {
          window.report={time:run.clock,duration:now()-start,fps:frames/(now()-start),
            score:run.score,timeBonus:run.timeBonus,falls:run.falls,kites:run.kites,rings:run.rings,events,lines};
          window.rec.stop();
        }
      }
    };
  });
  if(process.argv.includes('--foley')){
    await page.addInitScript(()=>localStorage.setItem('kitewake.1',JSON.stringify({audio:{score:0,voice:0}})));
  }
  await page.goto(pathToFileURL(desert?'output/Kitewake-Stage-6.html':lava?'output/Kitewake-Stage-5.html':winter?'output/Kitewake-Stage-4.html':city?'output/Kitewake-Stage-3.html':forest?'output/Kitewake-Stage-2.html':'output/Kitewake.html').href);
  await page.waitForFunction(()=>window.ready);
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.getAttribute('body','data-stage'),desert?'6':lava?'5':winter?'4':city?'3':forest?'2':'1');
  if(desert) await page.screenshot({path:'output/desert-title.png'});
  if(lava) await page.screenshot({path:'output/cinder-title.png'});
  if(winter) await page.screenshot({path:'output/frost-title.png'});
  if(city) await page.screenshot({path:'output/neon-title.png'});
  if(forest) await page.screenshot({path:'output/hollow-title.png'});
  const download=page.waitForEvent('download',{timeout:155000});
  await page.keyboard.press('Space');
  if (!process.argv.includes('--no-shots')) {
    const shots=desert?[[.5,'desert-start'],[20.35,'desert-scarab'],[35,'desert-storm'],[61,'desert-lift'],
      [89,'desert-flag'],[138,'desert-summit'],[218,'desert-pair'],[308,'desert-dash'],[398,'desert-triple'],
      [476,'desert-kite'],[644,'desert-oasis'],[777,'desert-ascent'],[903,'desert-bell']]:lava?[[.5,'cinder-start'],[32,'cinder-crust'],[54,'cinder-kite'],[114,'cinder-cave'],[136,'cinder-lift'],[220,'cinder-steps'],[318,'cinder-high'],[373,'cinder-crack'],[409,'cinder-pair'],[526,'cinder-glow'],[640,'cinder-rim'],[722.55,'cinder-bell']]:winter?[[.5,'frost-start'],[20,'frost-glide'],[46,'frost-kite'],[99,'frost-cave'],
      [124,'frost-flake'],[188,'frost-peak'],[257,'frost-pair'],[311,'frost-spring'],[397,'frost-grotto'],
      [447,'frost-aurora'],[527,'frost-triple'],[578,'frost-bell']]:city?[[.5,'neon-start'],[39,'neon-kite'],[65,'neon-boost'],[95,'neon-tunnel'],
      [124,'neon-lift'],[231,'neon-relay'],[264,'neon-link'],[322,'neon-orbit'],[365,'neon-redline'],
      [416,'neon-triple'],[462.4,'neon-bell']]:forest?[[.5,'hollow-start'],[15,'caps'],[40,'log'],[61,'high-kite'],[79,'spore'],
      [102,'roots'],[179,'canopy'],[266,'chain'],[340,'final-lift'],[369.9,'hollow-bell']]:
      [[24,'piers'],[64,'spring'],[88,'grotto'],[101,'crystal'],[147,'high'],[184.91,'bell']];
    for(const [at,name] of shots){
      await page.waitForFunction(x=>window.currentX>x,at,{timeout:30000});
      if(name==='cinder-crack' && recovery) await page.waitForTimeout(255);
      await page.screenshot({path:'output/'+name+'.png'});
    }
    await page.waitForFunction(()=>document.body.dataset.mode==='won');
    await page.screenshot({path:desert?'output/desert-results.png':lava?'output/cinder-results.png':winter?'output/frost-results.png':city?'output/neon-results.png':forest?'output/hollow-results.png':'output/results.png'});
  }
  await (await download).saveAs(base+'.webm');
  const result=await page.evaluate(()=>window.report);
  writeFileSync(base+'.json',JSON.stringify(result,null,1));
  const {events,...summary}=result;
  console.log(summary,'events',events.length);
  assert.deepEqual(errors,[]);
  assert.equal(result.kites,3);
  assert.equal(result.rings,desert?400:lava?320:winter?250:city?200:forest?162:81);
  assert.equal(events.filter(([,type])=>type==='flag').length,desert?9:lava||winter||city?7:4);
  if(desert) {
    assert.equal(events.filter(([,type])=>type==='spring').length,7);
    assert.equal(events.filter(([,type])=>type==='bloom').length,14);
    assert.equal(result.score,47500+result.timeBonus);
    if(!process.argv.includes('--foley')){
      assert.ok(result.lines.length>0);
      assert.ok(result.lines.every(([,cue])=>cue.startsWith('desert') || ['pip','comeback'].includes(cue)));
    }
  }
  if(lava) {
    for(const [event,n] of [['spring',8],['bloom',7],['crack',26+Number(recovery)],['crumble',26+Number(recovery)]])
      assert.equal(events.filter(([,type])=>type===event).length,n,event);
    assert.equal(result.score,39500+result.timeBonus);
    if (!process.argv.includes('--foley')) {
      assert.ok(result.lines.length>0);
      assert.ok(result.lines.every(([,cue])=>cue.startsWith('cinder') || ['pip','comeback'].includes(cue)));
    }
  }
  if(winter) {
    assert.equal(events.filter(([,type])=>type==='spring').length,5);
    assert.equal(events.filter(([,type])=>type==='bloom').length,8);
    if (!process.argv.includes('--foley')) {
      assert.ok(result.lines.length>0);
      assert.ok(result.lines.every(([,cue])=>cue.startsWith('frost') || ['pip','comeback'].includes(cue)));
    }
  }
  if(city) {
    assert.equal(events.filter(([,type])=>type==='boost').length,4);
    assert.equal(events.filter(([,type])=>type==='bloom').length,6);
    if (!process.argv.includes('--foley')) {
      assert.ok(result.lines.length>0);
      assert.ok(result.lines.every(([,cue])=>cue.startsWith('neon') || ['pip','comeback'].includes(cue)));
    }
  }
  if(forest) assert.equal(events.filter(([,type])=>type==='bloom').length,5);
  assert.equal(result.falls,twice?2:Number(recovery));
  execFileSync('ffmpeg',['-loglevel','error','-y','-i',base+'.webm','-vn','-ar','48000',base+'.wav']);
  execFileSync('ffmpeg',['-loglevel','error','-y','-i',base+'.webm','-vf','fps=30','-c:v','libx264',
    '-pix_fmt','yuv420p','-preset','fast','-crf','18','-c:a','aac','-b:a','224k','-movflags','+faststart',base+'.mp4']);
} finally {await browser.close();}
