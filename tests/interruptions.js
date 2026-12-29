// Trigger browser/system notifications without changing the host's power state.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {installPad} from './gamepad.js';

const browser=await chromium.launch({channel:'chrome',headless:true,
  args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error);});
  const pad=await installPad(page);
  await page.addInitScript(()=>{
    localStorage.setItem('kitewake.1',JSON.stringify({introSeen:true,audio:{muted:true}}));
    const now=Date.now;
    window.skipTime=0;
    Date.now=()=>now()+window.skipTime;
    window.events=[];
    window.__kitewakeTest={
      frame(run,mode,audio){window.qa={run,mode,audio};},
      event(type){events.push(type);},
    };
  });
  const mode=()=>page.evaluate(()=>document.body.dataset.mode);
  const wait=state=>page.waitForFunction(state=>document.body.dataset.mode===state,state);
  const audio=state=>page.waitForFunction(state=>window.qa?.audio.ctx?.state===state,state);
  const frozen=()=>page.evaluate(()=>[qa.run.clock,qa.run.elapsed,qa.run.player.x]);
  const signal=name=>page.evaluate(name=>dispatchEvent(new Event(name)),name);
  const tick=()=>page.evaluate(()=>new Promise(requestAnimationFrame));
  const A=0,X=2,START=9;
  await page.goto(pathToFileURL('output/Kitewake.html').href,{timeout:90000});
  await wait('title');
  await page.click('#startGame');
  await page.click('#playStage');
  await wait('run');
  await audio('running');
  await page.keyboard.down('d');
  await page.waitForFunction(()=>qa.run.player.x>.3);
  await signal('blur');
  await wait('paused');
  await audio('suspended');
  const snapshot=await frozen();
  await page.keyboard.up('d');
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await signal('focus');
  await pad.set([START,A,X],[.9]);
  await page.keyboard.press('Escape');
  assert.equal(await mode(),'paused');
  assert.equal(await page.evaluate(()=>qa.audio.ctx.state),'suspended');
  await page.evaluate(()=>{
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await audio('running');
  await tick();
  assert.equal(await mode(),'paused','Held buttons on return must not confirm or resume');
  assert.deepEqual(await frozen(),snapshot);
  const progress=await page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')));
  assert.equal(progress.playSeconds,snapshot[1]);
  await page.keyboard.press('Escape');
  await wait('run');
  await tick();
  assert.equal(await page.evaluate(()=>events.some(e=>e==='dash'||e==='jump')),false);
  await pad.release();

  // A real disconnect can happen and recover between polls, reusing the slot.
  await pad.set([],[.8]);
  await page.evaluate(()=>{
    const event=new Event('gamepaddisconnected');
    event.gamepad=navigator.getGamepads()[2];
    window.setPad([0],[]);
    dispatchEvent(event);
  });
  await wait('paused');
  await tick();
  assert.equal(await mode(),'paused');
  await pad.release();
  await pad.tap(START);
  await wait('run');
  await pad.disconnect();
  await wait('paused');
  assert.match(await page.textContent('#menuTitle'),/disconnected/);
  await pad.set([A,START],[.9]);
  await tick();
  assert.match(await page.textContent('#menuTitle'),/paused/);
  assert.equal(await mode(),'paused');
  await pad.release();

  // Focus loss cancels a pending assignment before B can be interpreted as a tap.
  await page.click('#openControls');
  await page.click('#padTab');
  await page.click('#bindingRows [data-action="jump"][data-index="0"]');
  await pad.set([1]);
  await signal('blur');
  assert.equal(await page.isVisible('#capture'),false);
  await pad.release();
  await signal('focus');
  await tick();
  assert.equal(await page.textContent('#bindingRows [data-action="jump"][data-index="0"]'),'A');
  await page.click('#closeControls');
  await page.click('#resume');
  await wait('run');

  // A silent sleep can leave the monotonic animation clock untouched.
  const before=await page.evaluate(()=>{
    window.skipTime+=60000;
    window.setPad([9],[]);
    return [qa.run.clock,qa.run.elapsed,qa.run.player.x];
  });
  await wait('paused');
  assert.deepEqual(await frozen(),before);
  await pad.release();
  await pad.tap(START);
  await wait('run');
  await signal('pagehide');
  await wait('paused');
  await audio('suspended');
  await page.evaluate(()=>document.dispatchEvent(new Event('freeze')));
  await signal('pageshow');
  await tick();
  assert.equal(await page.evaluate(()=>qa.audio.ctx.state),'suspended');
  await page.evaluate(()=>document.dispatchEvent(new Event('resume')));
  await audio('running');
  await tick();
  assert.equal(await mode(),'paused');

  // The shipping desktop path disables QA callbacks. Observe its menu directly.
  await page.addInitScript(()=>{
    window.kitewakeDesktop={profile:localStorage,onSuspended(fn){window.desktopPause=fn;}};
  });
  await page.reload({timeout:90000});
  await wait('title');
  await page.click('#startGame');
  await page.click('#playStage');
  await wait('run');
  await page.evaluate(()=>desktopPause(true));
  await signal('blur');
  await signal('focus');
  await page.keyboard.press('Escape');
  assert.equal(await mode(),'paused');
  await page.evaluate(()=>desktopPause(false));
  await tick();
  assert.equal(await mode(),'paused');
  await page.keyboard.press('Escape');
  await wait('run');
  // A GPU reset can overlap a sleep cycle. Three.js restores the renderer,
  // but player input must remain paused until a deliberate Resume.
  await page.evaluate(()=>{
    const gl=document.querySelector('#bay').getContext('webgl2');
    window.loss=gl.getExtension('WEBGL_lose_context');
    loss.loseContext();
  });
  await wait('paused');
  await page.evaluate(()=>new Promise(resolve=>{
    const canvas=document.querySelector('#bay');
    canvas.addEventListener('webglcontextrestored',()=>resolve(),{once:true});
    loss.restoreContext();
  }));
  await tick();
  assert.equal(await mode(),'paused');
  await page.keyboard.press('Escape');
  await wait('run');
  assert.deepEqual(errors,[]);
  console.log('Focus, visibility, desktop overlay, sleep, page cache and hot-plug interruptions passed');
}finally{await browser.close();}
