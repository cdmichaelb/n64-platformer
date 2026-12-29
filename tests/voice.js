// Run against the shipped file with an isolated save and a real Web Audio clock.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {openMap,unlockAll} from './map-controls.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:1152,height:648}});
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  await page.addInitScript(()=>{
    window.qa={spoke:false,ducked:false,captioned:false};
    window.__kitewakeTest={frame(run,mode,audio){
      Object.assign(qa,{run,mode,audio});
      if(!audio.ctx)return;
      if(!qa.analyser){
        qa.analyser=audio.ctx.createAnalyser();
        audio.limiter.connect(qa.analyser);
      }
      if(mode!=='run')return;
      qa.started??=audio.ctx.currentTime;
      qa.spoke||=!!audio.dispatch.active;
      qa.ducked||=audio.bed.gain.value<.99;
      qa.captioned||=!!document.querySelector('#subtitle').textContent;
    }};
  });
  const start=async id=>{
    await page.keyboard.press(id>10?'Shift+Digit'+(id-10):String(id%10));
    await page.waitForFunction(id=>qa.mode==='run' && qa.run.stage.id===id,id);
  };
  const speaking=()=>page.waitForFunction(()=>qa.audio.dispatch.active && qa.audio.bed.gain.value<.97);
  const audible=()=>page.waitForFunction(()=>{
    const pcm=new Float32Array(qa.analyser.fftSize);
    qa.analyser.getFloatTimeDomainData(pcm);
    return qa.audio.dispatch.active && pcm.some(v=>Math.abs(v)>.01);
  });
  const quiet=async mode=>{
    await page.waitForFunction(mode=>qa.mode===mode && !qa.audio.dispatch.active &&
      !qa.audio.dispatch.reply && qa.audio.bed.gain.value>.99,mode,{timeout:12000});
    assert.equal(await page.textContent('#subtitle'),'');
    assert.equal(await page.isVisible('#subtitle'),false);
  };

  await page.goto(pathToFileURL('output/Kitewake.html').href+'?debug=1',{timeout:90000});
  await openMap(page);
  await unlockAll(page);
  await page.waitForFunction(()=>qa.audio.musicReady && qa.audio.jingles);
  await page.evaluate(()=>{qa.preview=qa.audio.stems[0].source;});
  await start(1);
  await speaking();
  assert.ok(await page.evaluate(()=>qa.audio.stems.length===2 && qa.audio.stems[0].source!==qa.preview));
  assert.ok(await page.isVisible('#subtitle'));
  await page.screenshot({path:'output/voice-caption.png'});
  await quiet('run');
  await page.evaluate(()=>{qa.track=qa.audio.stems[0].source;});
  await page.keyboard.press('Escape');
  await page.click('#resume');
  assert.ok(await page.evaluate(()=>qa.audio.stems[0].source===qa.track),'Pause keeps the same music');

  // Reload for a fresh opening line each time, independent of retry cooldowns.
  for(const key of ['Escape','r','m']){
    await page.reload();
    await openMap(page);
    await start(2);
    await speaking();
    assert.ok(await page.isVisible('#subtitle'));
    await page.evaluate(()=>{qa.previous=qa.run;qa.line=qa.audio.dispatch.active;});
    await page.keyboard.press(key);
    if(key==='m'){
      assert.equal(await page.evaluate(()=>qa.audio.config.muted),true);
      assert.ok(await page.evaluate(()=>qa.line===qa.audio.dispatch.active &&
        document.querySelector('#subtitle').textContent===qa.line.text));
      await page.waitForFunction(()=>qa.audio.bed.gain.value>.99 && qa.audio.master.gain.value<.001);
      await quiet('run');
      continue;
    }
    // Waiting only for the normal end of the line would mask a missed cancel.
    await page.waitForFunction(()=>!qa.audio.dispatch.active,null,{timeout:450});
    if(key==='Escape'){
      await quiet('paused');
      await page.click('#select');
      await quiet('map');
    } else {
      if(key==='r')await page.waitForFunction(()=>qa.run!==qa.previous);
      await quiet('run');
    }
  }

  await page.reload();
  await openMap(page);
  await page.click('#settings');
  assert.equal(await page.locator('#mix input[type=range]').count(),5);
  await page.locator('#voice').fill('0');
  await page.click('#commentaryLow');
  await page.click('#resume');
  await start(1);
  await page.waitForFunction(()=>qa.audio.dispatch.active && document.querySelector('#subtitle').textContent);
  assert.equal(await page.textContent('#speaker'),'Gale');
  assert.equal(await page.evaluate(()=>qa.ducked),false);
  assert.ok(await page.evaluate(()=>qa.audio.voice.gain.value<.001));
  await page.waitForFunction(()=>document.querySelector('#speaker').textContent==='Pip');
  await page.keyboard.press('Escape');
  await page.click('#pauseSettings');
  await page.click('#commentaryOff');
  await page.reload();
  await openMap(page);
  await page.click('#settings');
  assert.equal(await page.getAttribute('#commentaryOff','aria-pressed'),'true');
  await page.locator('#voice').fill('80');
  await page.click('#resume');
  await start(1);
  await page.waitForFunction(()=>qa.audio.ctx.currentTime-qa.started>1);
  assert.deepEqual(await page.evaluate(()=>[qa.spoke,qa.ducked,qa.captioned]),[false,false,false]);
  // With commentary off, a discovery still tells its story in captions.
  await page.evaluate(()=>{
    qa.audio.config.master=0;
    qa.audio.volume();
    qa.audio.conversation('brass',complete=>{qa.finished=complete;});
  });
  await page.waitForFunction(()=>qa.audio.dispatch.active?.cue==='brass');
  assert.ok(await page.isVisible('#subtitle'));
  await page.waitForFunction(()=>qa.finished===true,null,{timeout:12000});
  assert.equal(await page.evaluate(()=>qa.ducked),false);
  await page.evaluate(()=>{qa.audio.config.master=.9;qa.audio.volume();});
  await page.keyboard.press('Escape');
  await page.click('#pauseSettings');
  await page.click('#commentaryNormal');
  await page.locator('#voice').fill('0');
  await page.click('#accessibilityTab');
  await page.uncheck('#captions');
  await page.reload();
  await openMap(page);
  await page.click('#settings');
  assert.equal(await page.inputValue('#voice'),'0');
  await page.click('#accessibilityTab');
  assert.equal(await page.isChecked('#captions'),false);
  assert.equal(await page.evaluate(()=>qa.audio.config.muted),false);
  await page.click('#resume');
  await start(1);
  await page.waitForFunction(()=>qa.audio.ctx.currentTime-qa.started>2.5);
  assert.deepEqual(await page.evaluate(()=>[qa.spoke,qa.ducked,qa.captioned]),[false,false,false]);

  // Verify that the new Voyage takes reach the output with all other
  // channels and captions off.
  await page.reload();
  await openMap(page);
  await page.click('#settings');
  for(const id of ['score','effects','ambience'])await page.locator('#'+id).fill('0');
  await page.locator('#voice').fill('80');
  await page.click('#resume');
  await start(16);
  await speaking();
  assert.equal(await page.evaluate(()=>qa.audio.dispatch.active.cue),'picnic');
  await audible();
  await quiet('run');
  assert.equal(await page.evaluate(()=>qa.captioned),false);

  // With only Voice audible, Gale Mode should deliver a live call even
  // with captions hidden. Turn captions back on for the next jump.
  await page.keyboard.press('Escape'); // finish saving this attempt before loading a completed profile
  await page.evaluate(()=>{
    const prefs=JSON.parse(localStorage.getItem('kitewake.1'));
    (prefs.acts??={})['16-2']={time:170};
    delete prefs._save; // Re-seed as a legacy profile after editing the fixture.
    localStorage.setItem('kitewake.1',JSON.stringify(prefs));
  });
  await page.reload();
  await page.click('#titleExtras');
  await page.click('#openCheats');
  await page.click('[data-cheat="gale"]');
  await page.click('[data-cheat="disco"]');
  await page.click('#closeCheats');
  await page.click('#closeExtras');
  await openMap(page);
  await start(1);
  await speaking();
  assert.equal(await page.evaluate(()=>qa.audio.dispatch.active.cue),'live-start');
  await audible();
  assert.equal(await page.textContent('#subtitle'),'');
  await page.keyboard.press('Escape');
  await page.click('#pauseSettings');
  await page.locator('#score').fill('85');
  await page.click('#accessibilityTab');
  await page.check('#captions');
  await page.click('#resume');
  await page.click('#resume');
  await page.waitForFunction(()=>qa.audio.stopDisco);
  // Silence the two original stems and listen for just the new drum part.
  await page.evaluate(()=>{
    const {ctx,stems}=qa.audio;
    for(const {fade} of stems){
      fade.gain.cancelScheduledValues(ctx.currentTime);
      fade.gain.setValueAtTime(0,ctx.currentTime);
    }
    qa.solo=ctx.currentTime;
  });
  await page.waitForFunction(()=>{
    const pcm=new Float32Array(qa.analyser.fftSize);
    qa.analyser.getFloatTimeDomainData(pcm);
    return qa.audio.ctx.currentTime-qa.solo>.5 && pcm.some(v=>Math.abs(v)>.04);
  });
  await page.keyboard.press('Space');
  await speaking();
  assert.equal(await page.evaluate(()=>qa.audio.dispatch.active.cue),'live-jump');
  assert.equal(await page.textContent('#speaker'),'Gale');
  assert.ok(await page.isVisible('#subtitle'));
  await page.keyboard.press('Escape');
  await quiet('paused');
  await page.click('#menuCheats');
  await page.click('#allCheatsOff');
  await page.click('#closeCheats');
  await page.click('#resume');
  await page.waitForFunction(()=>qa.mode==='run' && !qa.audio.stopDisco);
  assert.equal(await page.evaluate(()=>qa.audio.dispatch.broadcast),false);
  assert.deepEqual(errors,[]);
  console.log('Voice playback, ducking, cancellation, captions, Gale and Disco passed');
} finally {await browser.close();}
