// Drive the production loop with button states only. Record the actual canvas and
// post-limiter master on the same MediaRecorder clock, before the sound device.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {selectForCapture} from './map-controls.js';
import {acts} from '../game/acts.js';
import {drivers,countsFor} from './act-drivers.js';
const courses=['','hollow','neon','frost','cinder','desert','jungle','cake','haunt','orbit',
  'ridge','lantern','reef','clock','dragon','picnic'];
const landmarks={
  picnic:[[20.3,'acorn'],[37,'spring'],[54,'bee'],[113,'arrows'],[167,'pair'],
    [241,'first-kite'],[311,'dash'],[405,'triple'],[701,'melon-race'],[786,'second-kite'],
    [1001,'four'],[1087,'jars'],[1156,'five'],[1438,'third-kite'],[1642,'seven'],[1691.9,'bell']],
  ridge:[[20.3,'hay'],[25,'flower'],[45,'spring'],[140,'pair'],[235,'arrows'],[322,'dash'],
    [415,'kite'],[597,'four'],[775,'wind'],[960,'bounce'],[1078,'triple'],[1181,'second'],
    [1243,'five'],[1438,'hill'],[1669,'slope'],[1748,'valley'],[1912,'crossing'],
    [2019,'third'],[2207,'high'],[2376,'six'],[2443.9,'bell']],
  lantern:[[20.3,'teapot'],[25,'lane'],[48,'lantern'],[112,'pair'],[224,'launch'],[302,'arch'],
    [435,'kite'],[504,'market'],[598,'dash'],[704,'lanterns'],[885,'roofs'],[1052,'link'],
    [1281,'second'],[1459,'spring'],[1534,'triple'],[1735,'tower'],[1807,'four'],
    [2028,'third'],[2207,'parade'],[2388,'late'],[2584,'five'],[2631.9,'bell']],
  reef:[[20.3,'urchin'],[32,'spring'],[59,'jellyfish'],[115,'pair'],[207,'ascent'],[326,'dash'],
    [615,'link'],[784,'four'],[984,'dive'],[1090,'arch'],[1240,'vault'],
    [1538,'five'],[1676,'rise'],[1841,'coral'],[2014,'arrows'],[2188,'shoal'],
    [2498,'summit'],[2676,'triple'],[2751,'six']],
  clock:[[20.3,'gear'],[32,'climb'],[70,'spring'],[115,'key'],[151,'dash'],[218,'boost'],
    [305,'launch'],[690,'link'],[870,'pendulum'],[1054,'pair'],[1185,'face'],
    [1338,'wheel'],[1644,'spire'],[1837,'rise'],[2025,'triple'],
    [2189,'sail'],[2598,'late'],[2772,'step'],[2962,'four']],
  dragon:[[20.3,'egg'],[45,'crystal'],[113,'spring'],[131,'dash'],[331,'arrows'],
    [417,'triple'],[776,'launch'],[963,'rush'],[1158,'terrace'],[1336,'four'],
    [1720,'climb'],[1812,'five'],[1958,'valley'],[2178,'link'],[2306,'bridge'],
    [2674,'pair'],[2788,'parade'],[2981,'garden'],[3149,'six'],[3182,'crown']],
};
const course=courses.find(name=>process.argv.includes('--'+name))||'';
const id=courses.indexOf(course)+1;
const act=process.argv.includes('--act2')?2:1;
const stage=acts.find(([first])=>first.id===id)?.[act-1];
if(act===2 && !stage)throw new Error('Choose --reef, --clock, --dragon or --picnic for Act 2');
const prefix=course?course+(act===2?'-act2-':'-'):'';
if(stage && (id!==16 || act===2)){
  const offset=act===2?stage.finish:0;
  const shots=id===16?[[20,'acorn'],[37,'jars'],[56,'bees'],[130,'launch'],[530,'five'],
    [783,'staircase'],[1248,'melon'],[1442,'spring'],[1476,'eight']]:
    landmarks[course].map(([x,label])=>[x-offset,label]).filter(([x])=>x>0 && x<stage.finish);
  stage.items.filter(item=>item.kind==='kite').forEach(({x},i)=>shots.push([x-2,'kite-'+(i+1)]));
  shots.push([stage.finish-.1,'bell']);
  landmarks[course]=shots.sort(([a],[b])=>a-b);
}
const forest=id===2,city=id===3,winter=id===4,lava=id===5,desert=id===6,jungle=id===7,cake=id===8;
const tag=(process.argv.slice(2).find(s=>!s.startsWith('--'))||course||'gameplay')+(act===2?'-act2':'');
const recovery=!process.argv.includes('--direct');
const listen=process.argv.includes('--listen');
const twice=id===1 && recovery && process.argv.includes('--twice');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const base='output/'+tag;
const page=await browser.newPage({viewport:{width:1280,height:720},acceptDownloads:true});
const errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
page.on('console',m=>console.log(m.text().slice(0,600)));
try {
  const options=JSON.stringify({splash:recovery,listen,twice});
  const driver=stage ? drivers+`window.drive=run=>window.actRoute(run.stage,${options});` :
    readFileSync('tests/'+prefix+'route.js','utf8').replace('export function route','function route')+
    `; window.drive=()=>route(${options});`;
  await page.addInitScript({content:driver});
  await page.addInitScript(()=>{
    const now=()=>performance.now()/1000;
    let start=0, frames=0, finish=0;
    const data=[],events=[],lines=[];
    let last=null;
    window.__kitewakeTest={
      input:run=>(window.driver??=window.drive(run))(run),
      event:(type,x,y)=>events.push([+(now()-start).toFixed(3),type,+x.toFixed(2),+y.toFixed(2)]),
      frame(run,mode,audio,scene) {
        window.currentX=run.player.x;
        if(!audio.ctx || window.report || (!start && mode!=='run'))return;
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
          window.report={time:run.elapsed,duration:now()-start,fps:frames/(now()-start),
            score:run.score,timeBonus:run.timeBonus,falls:run.falls,kites:run.kites,rings:run.rings,events,lines};
          window.rec.stop();
        }
      }
    };
  });
  if(process.argv.includes('--foley')){
    await page.addInitScript(()=>localStorage.setItem('kitewake.1',JSON.stringify({audio:{score:0,voice:0}})));
  }
  await page.goto(pathToFileURL('output/Kitewake'+(course?'-Stage-'+id:'')+'.html').href,{timeout:90000});
  await selectForCapture(page,id);
  if(course) await page.screenshot({path:'output/'+prefix+'title.png'});
  const download=page.waitForEvent('download',{timeout:id>=11?600000:id>=9?350000:cake?245000:jungle?225000:155000});
  if(act===2){
    await page.click('#debugToggle');
    await page.click('#debugPanel #debugAct2');
  }else await page.click('#playStage');
  if (!process.argv.includes('--no-shots')) {
    const shots=landmarks[course]?[[.5,prefix+'start'],...landmarks[course].map(([x,label])=>[x,prefix+label])]:
      id===10?[[.5,'orbit-start'],[20.3,'orbit-saucer'],[26,'orbit-boost'],[44,'orbit-star'],
      [93,'orbit-flag'],[232,'orbit-pair'],[304,'orbit-kite'],[505,'orbit-link'],[690,'orbit-triple'],
      [863,'orbit-dash'],[1081,'orbit-second'],[1266,'orbit-spring'],[1359,'orbit-quad'],[1520,'orbit-jump'],
      [1721,'orbit-five'],[1826,'orbit-third'],[1989,'orbit-late'],[2116,'orbit-six'],[2205,'orbit-bell']]:
      id===9?[[.5,'haunt-start'],[20.3,'haunt-pumpkin'],[29,'haunt-ghost'],[43,'haunt-spring'],
      [93,'haunt-flag'],[218,'haunt-pair'],[230,'haunt-kite'],[318,'haunt-dash'],[409,'haunt-triple'],
      [493,'haunt-sail'],[675,'haunt-courtyard'],[807,'haunt-second'],[964,'haunt-eaves'],
      [1167,'haunt-quad'],[1372,'haunt-bridge'],[1462,'haunt-third'],[1652,'haunt-roof'],
      [1716,'haunt-five'],[1764,'haunt-bell']]:
      cake?[[.5,'cake-start'],[21,'cake-cupcake'],[27,'cake-boost'],[50,'cake-jelly'],[68,'cake-lift'],
      [93,'cake-flag'],[145,'cake-kite'],[248,'cake-pair'],[322,'cake-dash'],[412,'cake-link'],
      [532,'cake-chocolate'],[634,'cake-bounce'],[717,'cake-second'],[782,'cake-triple'],[906,'cake-tower'],
      [987,'cake-rainbow'],[1100,'cake-icing'],[1187,'cake-crown'],[1276,'cake-sprint'],[1373,'cake-five'],[1411,'cake-bell']]:
      jungle?[[.5,'jungle-start'],[20.3,'jungle-coconut'],[33.5,'jungle-lift'],[93,'jungle-flag'],
      [145,'jungle-pair'],[158,'jungle-kite'],[229,'jungle-dash'],[345,'jungle-triple'],[410,'jungle-spring'],
      [529,'jungle-arch'],[645,'jungle-gardens'],[800,'jungle-canopy'],[915,'jungle-summit'],
      [1081,'jungle-quad'],[1129,'jungle-bell']]:
      desert?[[.5,'desert-start'],[20.35,'desert-scarab'],[35,'desert-storm'],[61,'desert-lift'],
      [89,'desert-flag'],[138,'desert-summit'],[218,'desert-pair'],[308,'desert-dash'],[398,'desert-triple'],
      [476,'desert-kite'],[644,'desert-oasis'],[777,'desert-ascent'],[903,'desert-bell']]:lava?[[.5,'cinder-start'],[32,'cinder-crust'],[54,'cinder-kite'],[114,'cinder-cave'],[136,'cinder-lift'],[220,'cinder-steps'],[318,'cinder-high'],[373,'cinder-crack'],[409,'cinder-pair'],[526,'cinder-glow'],[640,'cinder-rim'],[722.55,'cinder-bell']]:winter?[[.5,'frost-start'],[20,'frost-glide'],[46,'frost-kite'],[99,'frost-cave'],
      [124,'frost-flake'],[188,'frost-peak'],[257,'frost-pair'],[311,'frost-spring'],[397,'frost-grotto'],
      [447,'frost-aurora'],[527,'frost-triple'],[578,'frost-bell']]:city?[[.5,'neon-start'],[39,'neon-kite'],[65,'neon-boost'],[95,'neon-tunnel'],
      [124,'neon-lift'],[231,'neon-relay'],[264,'neon-link'],[322,'neon-orbit'],[365,'neon-redline'],
      [416,'neon-triple'],[462.4,'neon-bell']]:forest?[[.5,'hollow-start'],[15,'caps'],[40,'log'],[61,'high-kite'],[79,'spore'],
      [102,'roots'],[179,'canopy'],[266,'chain'],[340,'final-lift'],[369.9,'hollow-bell']]:
      [[24,'piers'],[64,'spring'],[88,'grotto'],[101,'crystal'],[147,'high'],[184.91,'bell']];
    for(const [at,name] of shots){
      await page.waitForFunction(x=>window.currentX>x,at,{timeout:id>=11?65000:30000});
      if(name==='cinder-crack' && recovery) await page.waitForTimeout(255);
      await page.screenshot({path:'output/'+name+'.png'});
    }
    await page.waitForFunction(()=>document.body.dataset.mode==='won');
    await page.screenshot({path:'output/'+prefix+'results.png'});
  }
  await (await download).saveAs(base+'.webm');
  const result=await page.evaluate(()=>window.report);
  writeFileSync(base+'.json',JSON.stringify(result,null,1));
  const {events,...summary}=result;
  console.log(summary,'events',events.length);
  assert.deepEqual(errors,[]);
  assert.equal(result.kites,3);
  const {coins,flags,...actEvents}=stage?countsFor(id,act):{};
  assert.equal(result.rings,coins??[81,162,200,250,320,400,500,625,780,975,1100,1175][id-1]);
  assert.equal(events.filter(([,type])=>type==='flag').length,flags??[4,4,7,7,7,9,11,14,18,23,25,27][id-1]);
  if(id>=9) {
    const counts=stage?actEvents:{
      haunt:{boost:0,spring:12,bloom:31,dash:10},
      orbit:{boost:25,spring:11,bloom:40,dash:9},
      ridge:{boost:8,spring:20,bloom:59,dash:8},
      lantern:{boost:41,spring:10,bloom:39,dash:7},
    }[course];
    for(const [event,n] of Object.entries(counts))
      assert.equal(events.filter(([,type])=>type===event).length,n,event);
    assert.equal(result.score,result.rings*100+7500+result.timeBonus);
    if(!process.argv.includes('--foley')){
      assert.ok(result.lines.length>0);
      assert.ok(result.lines.every(([,cue])=>cue.startsWith(course)
        || (id>=11 && cue.startsWith('voyage')) || ['pip','comeback'].includes(cue)));
    }
  }
  if(cake) {
    for(const [event,n] of [['boost',14],['spring',11],['bloom',26],['dash',5]])
      assert.equal(events.filter(([,type])=>type===event).length,n,event);
    assert.equal(result.score,70000+result.timeBonus);
    if(!process.argv.includes('--foley')){
      assert.ok(result.lines.length>0);
      assert.ok(result.lines.every(([,cue])=>cue.startsWith('cake') || ['pip','comeback'].includes(cue)));
    }
  }
  if(jungle) {
    assert.equal(events.filter(([,type])=>type==='spring').length,10);
    assert.equal(events.filter(([,type])=>type==='bloom').length,24);
    assert.equal(result.score,57500+result.timeBonus);
    if(!process.argv.includes('--foley')){
      assert.ok(result.lines.length>0);
      assert.ok(result.lines.every(([,cue])=>cue.startsWith('jungle') || ['pip','comeback'].includes(cue)));
    }
  }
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
