import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {installPad} from './gamepad.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const pad=await installPad(page);
  await page.addInitScript(()=>{
    if(!localStorage.getItem('kitewake.1'))localStorage.setItem('kitewake.1',JSON.stringify({
      introSeen:true,audio:{muted:true},vibration:35,
    }));
    window.pulses=[];
    const motor={playEffect:(name,data)=>pulses.push({name,...data}),reset:()=>pulses.push('reset')};
    const poll=navigator.getGamepads;
    navigator.getGamepads=()=>poll().map(p=>p && {...p,vibrationActuator:motor});
    window.__kitewakeTest={frame(run,mode){window.qa={run,mode};}};
  });
  const state=mode=>page.waitForFunction(m=>window.qa?.mode===m,mode);
  await page.goto(pathToFileURL('output/Kitewake.html').href,{timeout:90000});
  await state('title');
  await pad.tap(0);
  await state('map');
  await pad.tap(0);
  await state('run');
  assert.match(await page.textContent('#hint'),/Stick/);
  await pad.tap(2);
  await page.waitForFunction(()=>pulses.length>0);
  const pulse=await page.evaluate(()=>pulses[0]);
  assert.equal(pulse.name,'dual-rumble');
  assert.equal(pulse.weakMagnitude,.64*.35);
  await page.waitForFunction(()=>document.querySelector('#hint').textContent.includes('Hold A'));
  await pad.tap(9);
  await state('paused');
  assert.equal(await page.evaluate(()=>pulses.at(-1)),'reset');
  await page.click('#openControls');
  await page.click('#padTab');
  assert.equal(await page.inputValue('#vibration'),'35');
  await page.fill('#vibration','0');
  assert.equal(await page.textContent('#vibrationValue'),'Off');
  for(const [width,height] of [[320,568],[844,390],[960,540]]){
    await page.setViewportSize({width,height});
    assert.ok(await page.evaluate(()=>['controls','driftControl','rumbleControl'].every(id=>{
      const panel=document.getElementById(id);
      return panel.scrollWidth<=panel.clientWidth+1 && panel.getBoundingClientRect().bottom<=innerHeight;
    })));
  }
  assert.ok(await page.evaluate(()=>{
    const rows=document.getElementById('bindingRows');
    return rows.scrollHeight<=rows.clientHeight+1;
  }),'All controller actions fit at 960 × 540');
  await page.screenshot({path:'output/p2-controls.png'});
  await page.click('#closeControls');
  await page.click('#resume');
  await state('run');
  await page.keyboard.press('r');
  await page.waitForFunction(()=>qa.run.elapsed===0);
  await pad.tap(2);
  await page.waitForFunction(()=>qa.run.player.x>1);
  assert.equal(await page.evaluate(()=>pulses.filter(p=>p.name).length),1);
  await pad.set([15]);
  await page.waitForSelector('#hint[data-tip]');
  await pad.release();
  await page.waitForFunction(()=>qa.run.wait<=0);
  assert.match(await page.textContent('#hint'),/Gale/);
  await page.screenshot({path:'output/p2-retry.png'});
  await page.click('#pauseBtn');
  assert.ok(!await page.isVisible('#galeTips'));
  await page.click('#pauseSettings');
  await page.click('#accessibilityTab');
  await page.uncheck('#galeTips');
  await page.click('#resume');
  await state('paused');
  await page.click('#resume');
  await page.waitForSelector('#hint[data-tip]',{state:'detached'});
  await page.reload({timeout:90000});
  await state('title');
  await page.click('#titleSettings');
  await page.click('#accessibilityTab');
  assert.equal(await page.isChecked('#galeTips'),false);
  await page.click('#openControls');
  await page.click('#padTab');
  assert.equal(await page.inputValue('#vibration'),'0');
  assert.deepEqual(errors,[]);
  console.log('First-run input hints, Gale retries and saved controller feedback passed');
}finally{await browser.close();}
