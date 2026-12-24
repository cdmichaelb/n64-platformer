import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {installPad} from './gamepad.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1200,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const pad=await installPad(page);
  await page.addInitScript(()=>{
    if(!localStorage.getItem('kitewake.1'))localStorage.setItem('kitewake.1',JSON.stringify({
      introSeen:true,audio:{muted:true},best:170,
    }));
    window.events=[];
    window.__kitewakeTest={frame(run,mode){window.qa={run,mode};},event(type){events.push(type);}};
  });
  const state=mode=>page.waitForFunction(m=>window.qa?.mode===m,mode);
  const profile=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')).controls);
  const key=k=>page.keyboard.press(k);
  const slot=(action,index=0)=>page.locator(`#bindingRows [data-action="${action}"][data-index="${index}"]`);
  const changeKey=async(action,k,index)=>{
    await slot(action,index).click();
    await key(k);
    assert.ok(!await page.isVisible('#capture'));
  };
  const press=async(...buttons)=>{for(const b of buttons)await pad.tap(b);};
  const A=0,B=1,X=2,Y=3,LB=4,RB=5,RT=7,START=9,UP=12,DOWN=13,LEFT=14,RIGHT=15;
  await page.goto(pathToFileURL('output/Kitewake.html').href,{timeout:90000});
  await state('title');
  await page.click('#titleSettings');
  await page.click('#openControls');
  await changeKey('left','j');
  await changeKey('right','l');
  await changeKey('jump','m'); // swap with mute, even though M is a menu shortcut
  await changeKey('dash','k');
  await changeKey('pause','q');
  await changeKey('restart','Enter');
  await changeKey('jump','Escape');
  assert.equal(await slot('jump').textContent(),'M');
  assert.equal(await slot('mute').textContent(),'Space');
  await key('ArrowRight');
  await key('Delete');
  assert.deepEqual((await profile()).keyboard.jump,['KeyM',null,'ArrowUp']);
  await key('Escape');
  await key('Escape');
  await page.reload({timeout:90000});
  await state('title');
  // This legacy save suggests Stage 2. Pick Stage 1 through the map.
  assert.ok(await page.isVisible('#continueGame'));
  await key('ArrowDown');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'startGame');
  await key('Enter');
  await state('map');
  await key('Enter');
  await state('run');
  assert.equal(await page.evaluate(()=>qa.run.stage.id),1);
  await page.waitForFunction(()=>document.querySelector('#hint').textContent.includes('J / L'));
  assert.match(await page.textContent('#hint'),/M Jump.*K Dash/);
  for(const k of ['r','ShiftLeft','d','w','Space'])await key(k);
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  assert.equal(await page.evaluate(()=>qa.run.elapsed),0);
  await page.keyboard.down('l');
  await page.waitForFunction(()=>qa.run.player.x>.5);
  await page.keyboard.up('l');
  await page.keyboard.down('m');
  await page.waitForFunction(()=>events.includes('jump'));
  await page.keyboard.up('m');
  await key('k');
  await page.waitForFunction(()=>events.includes('dash'));
  await key('Enter');
  await page.waitForFunction(()=>qa.run.elapsed===0);
  await key('q');
  await state('paused');
  // Switch to controller mid-menu and make the rest of the edits with it.
  await press(UP,A);
  assert.ok(await page.isVisible('#padTab[aria-pressed=true]'));
  await press(DOWN,DOWN,A,B); // B is assignable, holding B cancels
  assert.equal(await slot('jump').textContent(),'B');
  await press(X);
  assert.match(await page.textContent('#bindingHelp'),/Keep one/);
  await press(A);
  await pad.set([B]);
  await page.waitForFunction(()=>!document.querySelector('#capture').open);
  await pad.release();
  assert.equal(await slot('jump').textContent(),'B');
  await press(DOWN,A,RT,DOWN,A,Y,DOWN,A,LB); // dash, pause, restart
  await press(UP,UP,UP,UP,A,A); // movement on the menu confirm button
  assert.equal(await slot('right').textContent(),'A');
  await press(UP,A);
  await pad.set([],[-.04,0,.01,-.88]);
  await pad.release();
  assert.equal(await slot('left').textContent(),'RS ↑');
  await press(RB);
  assert.equal(await slot('jump').textContent(),'M');
  await press(LB,UP,UP,UP,RIGHT);
  assert.equal(await page.inputValue('#vibration'),'55');
  await press(UP,RIGHT);
  assert.equal(await page.inputValue('#deadZone'),'23');
  await press(B,DOWN);
  await pad.set([A]);
  await state('run');
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  assert.equal(await page.evaluate(()=>qa.run.elapsed),0,'Held confirm must not move Pip');
  await pad.release();
  await page.reload({timeout:90000});
  await state('title');
  // Continue should restore the course and bindings in one press.
  await press(A);
  await state('run');
  assert.equal(await page.evaluate(()=>qa.run.stage.id),1);
  await press(X,START);
  await pad.set([],[0,0,0,-.21]);
  assert.equal(await page.evaluate(()=>qa.mode),'run');
  assert.equal(await page.evaluate(()=>qa.run.elapsed),0);
  await pad.set([A]);
  await page.waitForFunction(()=>qa.run.player.x>.5);
  await pad.release();
  await pad.set([B]);
  await page.waitForFunction(()=>events.includes('jump'));
  await pad.release();
  await press(RT);
  await page.waitForFunction(()=>events.includes('dash'));
  await press(LB);
  assert.equal(await page.evaluate(()=>qa.run.elapsed),0);
  await press(Y);
  await state('paused');
  await press(A);
  await state('run');
  await pad.disconnect();
  await state('paused');
  assert.match(await page.textContent('#menuTitle'),/disconnected/);
  await pad.release();
  await press(UP,A,UP,UP,LEFT,A);
  assert.ok(await page.isVisible('#resetControls[data-confirm]'));
  assert.equal(await page.inputValue('#vibration'),'55');
  await press(A);
  assert.equal(await slot('jump').textContent(),'A');
  assert.equal(await page.inputValue('#deadZone'),'18');
  assert.equal(await page.inputValue('#vibration'),'50');
  assert.equal((await profile()).keyboard.jump[0],'KeyM');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')).best),170);
  // A blocked storage write should still apply for the current session.
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('Full');};});
  await page.click('#keyboardTab');
  await changeKey('jump','z');
  assert.ok(await page.isVisible('#controlsWarning'));
  assert.equal(await slot('jump').textContent(),'Z');
  for(const [width,height] of [[320,568],[844,390],[1280,720]]){
    await page.setViewportSize({width,height});
    assert.ok(await page.evaluate(()=>['controls','bindingRows'].every(id=>{
      const panel=document.getElementById(id);
      return panel.scrollWidth<=panel.clientWidth;
    })));
  }
  assert.deepEqual(errors,[]);
  console.log('Keyboard and controller rebinding, saved play, held buttons, disconnect and reset passed');
}finally{await browser.close();}
