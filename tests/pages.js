// Smoke-test the hosted build, including assets resolved below a project URL.
// Usage: node tests/pages.js https://cdmichaelb.github.io/n64-platformer/
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {checkAccess,showStagePage,unlockAll} from './map-controls.js';

const local=process.argv[2]==='--local';
const url=local?'https://example.invalid/n64-platformer/':process.argv[2];
assert.ok(url,'Pass the game URL to node tests/pages.js');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:960,height:540}});
  if (local) {
    // Route the build under a subdirectory so absolute URLs fail in CI.
    await page.route('**/*',route=>{
      const location=new URL(route.request().url());
      const file=location.pathname.slice('/n64-platformer/'.length)||'index.html';
      if (!location.href.startsWith(url) || !/^[A-Za-z0-9-]+\.(html|js|mp3|pcm)$/.test(file))
        return route.abort('failed');
      return route.fulfill({path:'output/pages/'+file});
    });
  }
  const errors=[];
  function fail(message) {
    errors.push(message);
    console.error(message);
  }
  page.on('pageerror',e=>fail(e.message));
  page.on('response',r=>{if(r.status()>=400)fail(r.status()+' '+r.url());});
  page.on('requestfailed',r=>{
    const reason=r.failure()?.errorText;
    if(reason!=='net::ERR_ABORTED')fail(reason+' '+r.url());
  });
  // Observe production frames without supplying any inputs or changing the clock.
  await page.addInitScript(()=>{
    let meter;
    const intro={start:null,end:null,frames:0,gameplay:false};
    window.__kitewakeTest={frame(run,mode,sound,scene){
      const calls=scene.renderer.info.render.calls;
      if(mode==='intro'){
        intro.start??=performance.now();
        intro.gameplay||=run.clock!==0 || sound.stems.length>0 || sound.emitters.length>0 || !!sound.dispatch.active;
        if(calls>0)intro.frames++;
      } else if(mode==='title')intro.end??=performance.now();
      if(!meter && sound.ctx){
        meter=sound.ctx.createAnalyser();
        sound.limiter.connect(meter);
      }
      window.qa={run,mode,sound,meter,calls,intro};
    }};
  });
  const cold={timeout:180000};
  const response=await page.goto(local?url+'?stage=16&act=2':url,{waitUntil:'domcontentloaded',...cold});
  assert.ok(response?.ok(),'Could not open '+url);
  await page.waitForFunction(()=>window.qa,null,cold);
  assert.equal(await page.evaluate(()=>qa.mode),'intro');
  assert.ok(await page.isVisible('#skipIntro'));
  await page.waitForFunction(()=>window.qa?.mode==='title' && qa.calls>0,null,cold);
  const intro=await page.evaluate(()=>qa.intro);
  const seconds=(intro.end-intro.start)/1000;
  assert.ok(seconds>=27 && seconds<=40,'Unexpected intro duration of '+seconds+' seconds');
  assert.ok(intro.frames>1 && !intro.gameplay,'The movie must render with gameplay and stage audio idle');
  console.log('Intro completed in',seconds,'seconds across',intro.frames,'frames');
  assert.equal(await page.evaluate(()=>qa.run.clock),0);
  assert.equal(await page.isVisible('#skipIntro'),false);
  assert.ok(await page.isVisible('#bay'));
  assert.ok(await page.isVisible('#replayIntro'));
  assert.ok(await page.isVisible('#titleSettings'));
  assert.equal(await page.isVisible('#choice'),false);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')).introSeen),true);
  if(local){
    await page.reload({waitUntil:'domcontentloaded',...cold});
    await page.waitForFunction(()=>window.qa,null,cold);
    assert.equal(await page.evaluate(()=>qa.mode),'title');
    assert.equal(await page.evaluate(()=>qa.intro.start),null,'A completed intro stays skipped on reload');
  }
  await page.click('#startGame');
  await page.waitForFunction(()=>qa.mode==='map');
  await checkAccess(page,1);
  assert.equal(await page.evaluate(()=>qa.run.stage.id),1,'A fresh profile cannot skip ahead via ?stage=');
  await page.click('#openPatches');
  assert.equal(await page.textContent('#patchTotal'),'0 / 49');
  await page.click('[data-group=Prestige]');
  await page.click('[data-id=flawless]');
  assert.equal(await page.textContent('#patchNext'),'Next · Bellwind Bay');
  await page.click('#closePatches');
  await page.click('#openWardrobe');
  assert.equal(await page.textContent('#wardrobeCoins'),'0');
  assert.equal(await page.getAttribute('#wearPiece','aria-disabled'),'true');
  await page.click('#wardrobeSlots [data-slot="kite"]');
  assert.equal(await page.textContent('#collectionTotal'),'0 / 72');
  assert.equal(await page.locator('#wardrobe #kiteGallery canvas').count(),72);
  await page.click('[data-slot="trail"]');
  assert.equal(await page.isVisible('#kiteGallery'),false);
  await page.waitForSelector('[data-pose="dash"][aria-pressed=true]');
  await page.click('#closeWardrobe');
  assert.equal(await page.isVisible('#wardrobe'),false);
  await unlockAll(page);
  for(let id=1;id<=16;id++)for(const act of id<9?[0]:[1,2]){
    if(act===2){
      // No Act 1 records in this profile. The normal island still opens Act 1.
      assert.equal(await page.getAttribute('body','data-stage'),String(id));
      await page.click('#debugToggle');
      await page.click('#debugPanel #debugAct2');
    }else {
      await showStagePage(page,id);
      await page.click(id===1?'#start':'#start'+id);
    }
    await page.waitForFunction(([id,act])=>{
      const {run,mode,sound,meter,calls}=qa;
      if(mode!=='run' || !calls || run.stage.id!==id || sound.stage!==run.stage || (run.stage.act??0)!==act ||
         !sound.musicReady || sound.ctx.state!=='running')return false;
      const pcm=new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(pcm);
      return pcm.some(v=>Math.abs(v)>.001);
    },[id,act],cold);
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(()=>qa.run.player.x>1 && qa.run.rings>0);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.down('Space');
    await page.waitForFunction(()=>!qa.run.player.grounded && qa.run.player.y>qa.run.stage.floorAt(0).top+.5);
    await page.keyboard.up('Space');
    const result=await page.evaluate(()=>({
      name:qa.run.stage.name,act:qa.run.stage.act,calls:qa.calls,coins:qa.run.rings,
      music:qa.sound.stems.map(s=>s.source.buffer.duration),
      points:document.getElementById('scoreValue').textContent
    }));
    assert.equal(result.music.length,2);
    assert.ok(result.music.every(d=>Math.abs(d-60)<.05));
    assert.equal(result.points,(result.coins*100).toLocaleString('en-US'));
    console.log(result);
    await page.keyboard.press('Escape');
    await page.click('#select');
    await page.waitForFunction(()=>qa.mode==='map');
  }
  assert.deepEqual(errors,[]);
  console.log('Hosted game passed rendering, audio, controls and scoring checks at',page.url());
} finally {await browser.close();}
