// Run against the shipped file with an isolated save and a real Web Audio clock.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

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
  const title=async()=>{
    await page.click('#skipIntro');
    await page.waitForFunction(()=>qa.mode==='title');
  };
  const start=async id=>{
    await page.keyboard.press(id>10?'Shift+Digit'+(id-10):String(id%10));
    await page.waitForFunction(id=>qa.mode==='run' && qa.run.stage.id===id,id);
  };
  const speaking=()=>page.waitForFunction(()=>qa.audio.dispatch.active && qa.audio.bed.gain.value<.97);
  const quiet=async mode=>{
    await page.waitForFunction(mode=>qa.mode===mode && !qa.audio.dispatch.active &&
      !qa.audio.dispatch.reply && qa.audio.bed.gain.value>.99,mode,{timeout:12000});
    assert.equal(await page.textContent('#subtitle'),'');
    assert.equal(await page.isVisible('#subtitle'),false);
  };

  await page.goto(pathToFileURL('output/Kitewake.html').href);
  await title();
  await start(1);
  await speaking();
  assert.ok(await page.isVisible('#subtitle'));
  await page.screenshot({path:'output/voice-caption.png'});
  await quiet('run');

  // Reload for a fresh opening line each time, independent of retry cooldowns.
  for(const key of ['Escape','r','m']){
    await page.reload();
    await title();
    await start(2);
    await speaking();
    assert.ok(await page.isVisible('#subtitle'));
    await page.evaluate(()=>{qa.previous=qa.run;});
    await page.keyboard.press(key);
    // Waiting only for the normal end of the line would mask a missed cancel.
    await page.waitForFunction(()=>!qa.audio.dispatch.active,null,{timeout:450});
    if(key==='Escape'){
      await quiet('paused');
      await page.click('#select');
      await quiet('title');
    } else {
      if(key==='m')assert.equal(await page.evaluate(()=>qa.audio.config.muted),true);
      if(key==='r')await page.waitForFunction(()=>qa.run!==qa.previous);
      await quiet('run');
    }
  }

  await page.reload();
  await title();
  await page.click('#settings');
  assert.equal(await page.locator('#mix input[type=range]').count(),5);
  await page.locator('#voice').fill('0');
  await page.uncheck('#captions');
  await page.reload();
  await title();
  await page.click('#settings');
  assert.equal(await page.inputValue('#voice'),'0');
  assert.equal(await page.isChecked('#captions'),false);
  assert.equal(await page.evaluate(()=>qa.audio.config.muted),false);
  await page.click('#resume');
  await start(1);
  await page.waitForFunction(()=>qa.audio.ctx.currentTime-qa.started>2.5);
  assert.deepEqual(await page.evaluate(()=>[qa.spoke,qa.ducked,qa.captioned]),[false,false,false]);

  // Verify that the new Voyage takes reach the output with all other
  // channels and captions off.
  await page.reload();
  await title();
  await page.click('#settings');
  for(const id of ['score','effects','ambience'])await page.locator('#'+id).fill('0');
  await page.locator('#voice').fill('80');
  await page.click('#resume');
  await start(16);
  await speaking();
  assert.equal(await page.evaluate(()=>qa.audio.dispatch.active.cue),'picnic');
  await page.waitForFunction(()=>{
    const pcm=new Float32Array(qa.analyser.fftSize);
    qa.analyser.getFloatTimeDomainData(pcm);
    return qa.audio.dispatch.active && pcm.some(v=>Math.abs(v)>.01);
  });
  await quiet('run');
  assert.equal(await page.evaluate(()=>qa.captioned),false);
  assert.deepEqual(errors,[]);
  console.log('Voice playback, ducking, cancellation, captions and saved controls passed');
} finally {await browser.close();}
