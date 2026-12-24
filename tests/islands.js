// Exercise the built game with a private profile. Advance the fixed-step
// simulation for travel and rests, but listen on the real audio clock.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {openMap,resetAll} from './map-controls.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1152,height:648}});
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.addInitScript(()=>{
    if(!localStorage.getItem('kitewake.1'))localStorage.setItem('kitewake.1',JSON.stringify({
      introSeen:true,reduced:false,unlockAll:true,hardBests:{frostBest:100},collectedKites:[10],
      audio:{score:0,effects:0,ambience:0}
    }));
    window.q={heard:[],audible:false};
    window.__kitewakeTest={frame(run,mode,audio){
      Object.assign(q,{run,mode,audio});
      if(audio.ctx && !q.meter){
        q.meter=audio.ctx.createAnalyser();
        audio.limiter.connect(q.meter);
      }
      const active=audio.dispatch.active;
      if(active && active.cue===audio.story?.id){
        if(q.previous!==active)q.heard.push([active.cue,document.querySelector('#speaker').textContent]);
        q.previous=active;
        const pcm=new Float32Array(1024);
        q.meter.getFloatTimeDomainData(pcm);
        q.audible||=pcm.some(v=>Math.abs(v)>.01);
      }
    }};
  });
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')));
  const photo=name=>page.screenshot({path:'output/'+name+'.png'});
  const start=async id=>{
    await page.keyboard.press(String(id));
    await page.waitForFunction(id=>q.mode==='run' && q.run.stage.id===id,id);
  };
  const leave=async()=>{
    await page.keyboard.press('Escape');
    await page.click('#select');
    await page.waitForFunction(()=>q.mode==='map');
  };
  await page.goto(pathToFileURL('output/Kitewake.html').href+'?debug=1',{timeout:90000});
  await openMap(page);
  await start(1);
  assert.equal(await page.evaluate(()=>q.run.weather),null);
  await page.evaluate(()=>q.run.advance(19,()=>({axis:0})));
  await page.waitForFunction(()=>q.run.idleSeconds>19);
  assert.equal(await page.textContent('#time'),'0:00.00');
  await photo('course-nap');
  await page.evaluate(()=>q.run.advance(3.4,({player:p})=>({
    axis:p.x>30?0:1,held:true,jump:p.grounded && (p.x>6.85 && p.x<7 || p.x>23.7 && p.x<23.84)
  })));
  await page.waitForFunction(()=>q.audio.dispatch.active?.cue==='brass' && q.audible);
  assert.equal((await saved()).radio.brass,'found');
  await photo('secret-brass');
  await page.evaluate(()=>q.run.advance(1.25,()=>({axis:1})));
  assert.ok(await page.evaluate(()=>q.run.falls===1 && !q.audio.story));
  await leave();
  await page.keyboard.press('r');
  assert.equal(await page.locator('#transcript p').count(),3);
  assert.equal(await page.textContent('#callCount'),'2 / 6');
  await page.click('#playCall');
  await page.waitForSelector('#transcript p.speaking');
  await photo('radio-brass');
  await page.waitForFunction(()=>!q.audio.story);
  assert.equal((await saved()).radio.brass,'heard');
  await page.click('#callFerry');
  await page.waitForFunction(()=>document.querySelector('#radioStatus').textContent==='The ferry answers!');
  assert.equal((await saved()).patches.horn,1);
  for(let n=2;n<=5;n++){
    if(await page.textContent('#callFerry')==='Stop horn')await page.click('#callFerry');
    await page.click('#callFerry');
    const {patches}=await saved();
    assert.equal(patches.horn,n);
    assert.equal(patches.earned.includes('hello'),n===5);
  }
  await page.keyboard.press('Escape');
  await start(1);
  await page.evaluate(()=>q.run.advance(5.1,()=>({axis:0})));
  await page.waitForFunction(()=>q.audio.dispatch.active?.cue==='ferry');
  await photo('secret-ferry');
  await page.waitForFunction(()=>!q.audio.story);
  assert.equal((await saved()).radio.ferry,'heard');
  assert.equal(await page.textContent('#time'),'0:00.00');
  assert.deepEqual(await page.evaluate(()=>q.heard.filter(([id])=>id==='ferry').map(t=>t[1])),['Gale','Pip','Gale']);
  await leave();
  await start(4);
  const weather=await page.evaluate(()=>q.run.weather);
  assert.equal(weather.kind,'aurora');
  await page.keyboard.press('Escape');
  await page.click('#weatherOriginal');
  assert.equal(await page.evaluate(()=>q.run.weather),null);
  await page.keyboard.press('t');
  assert.deepEqual(await page.evaluate(()=>q.run.weather),weather);
  await page.click('#weatherOriginal');
  assert.equal((await saved()).weather,'original');
  await page.click('#select');
  await page.reload({timeout:90000});
  await openMap(page);
  assert.equal((await saved()).weather,'original');
  await start(4);
  assert.equal(await page.evaluate(()=>q.run.weather),null);
  await leave();
  await page.keyboard.press('m');
  await page.click('#openRadio');
  await page.click('#playCall');
  assert.equal((await saved()).radio.snow,'heard');
  await page.click('#stations button:first-child');
  for(const [width,height] of [[390,844],[568,320],[915,412]]){
    await page.setViewportSize({width,height});
    await page.click('#episodes button:last-child');
    await photo('radio-'+width);
    assert.ok(await page.evaluate(()=>{
      const d=document.querySelector('#radio');
      return d.scrollWidth<=d.clientWidth && d.scrollHeight<=d.clientHeight+1;
    }),'Radio fits '+width+'×'+height);
  }
  await page.click('#closeRadio');
  await resetAll(page);
  assert.equal((await saved()).radio,undefined);
  assert.equal((await saved()).weather,'original');
  await page.click('#openRadio');
  assert.equal(await page.textContent('#callCount'),'0 / 6');
  assert.match(await page.textContent('#transcript'),/pier/);
  assert.deepEqual(errors,[]);
  console.log('Nap, radio, interruption, ferry, replay weather, mobile archive and reset passed');
}finally{await browser.close();}
