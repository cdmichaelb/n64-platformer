// Exercise the handheld UI in Chrome. This does not emulate Proton, Steam
// Input, the physical display or Deck GPU performance.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {installPad} from './gamepad.js';

const A=0,B=1,RB=5,VIEW=8,START=9,RS=11,UP=12,DOWN=13,LEFT=14,RIGHT=15;
const url=pathToFileURL('output/Kitewake.html').href;
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try{
  for(const [height,hasTouch] of [[800,true],[720,false]]){
    const page=await browser.newPage({viewport:{width:1280,height},hasTouch});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const pad=await installPad(page);
    await page.addInitScript(()=>{
      window.kitewakeDesktop={
        handheld:true,fullscreen:true,profile:localStorage,
        onSuspended:fn=>{window.suspendGame=fn;},
      };
    });
    const mode=expected=>page.waitForFunction(value=>document.body.dataset.mode===value,expected);
    const focus=async id=>{
      assert.equal(await page.evaluate(()=>document.activeElement.id),id);
      assert.ok(await page.evaluate(()=>{
        const item=document.activeElement,{x,y,width,height}=item.getBoundingClientRect();
        return item.contains(document.elementFromPoint(x+width/2,y+height/2));
      }),id+' is obscured');
    };
    const step=async (button,id)=>{await pad.tap(button);await focus(id);};
    const legible=async (selector,expected)=>{
      const item=page.locator(selector);
      assert.ok(await item.isVisible(),selector+' is hidden');
      if(expected)assert.equal(await item.innerText(),expected);
      assert.ok(await item.evaluate(el=>{
        const box=el.getBoundingClientRect();
        return parseFloat(getComputedStyle(el).fontSize)>=16 && box.left>=0 && box.top>=0 &&
          box.right<=innerWidth && box.bottom<=innerHeight && el.scrollWidth<=el.clientWidth+1;
      }),selector+' is too small or clipped');
    };
    await page.goto(url,{timeout:90000});
    await mode('intro');
    await focus('skipIntro');
    await legible('#skipIntro kbd','A');
    await step(LEFT,'sound');
    await legible('#skipIntro kbd','B');
    await step(B,'startGame');
    await step(UP,'titleCredits');
    await step(A,'skipEnding');
    await legible('#skipEnding kbd','A');
    await step(LEFT,'pauseEnding');
    await pad.tap(A);
    assert.ok(await page.isVisible('#ending[data-paused]'));
    await legible('#skipEnding kbd','B');
    await step(B,'startGame');

    await step(DOWN,'titleExtras');
    await step(RIGHT,'titleSettings');
    await step(A,'resume');
    await legible('#menu .controls');
    assert.match(await page.innerText('#menu .controls'),/Stick.*A.*X/);
    await step(UP,'openControls');
    await pad.tap(A);
    assert.ok(await page.isVisible('#padTab[aria-pressed=true]'));
    await legible('#bindingHelp');
    await step(B,'openControls');
    await step(RB,'accessibilityTab');
    await legible('#accessOptions label:first-child small');
    await step(RB,'graphicsTab');
    await legible('#renderSize','Rendering at 1280 × '+height);
    await step(DOWN,'displayFullscreen');
    await step(DOWN,'resolutionAuto');
    await step(DOWN,'shadowsOff');
    await step(RIGHT,'shadowsOn');
    await pad.tap(A);
    await step(B,'startGame');
    await step(A,'playStage');
    await legible('#wardrobeKey','View');
    await legible('#patchKey','RS');
    await legible('#prompt');
    await pad.tap(VIEW);
    await legible('#wearKey','A');
    await legible('#closeKey','B');
    await pad.tap(B);
    await pad.tap(RS);
    await legible('#patchHelp');
    await pad.tap(B);
    await pad.tap(A);
    await mode('run');
    await page.waitForSelector('#hint.show');
    await legible('#hint','Use Stick to move');
    await page.waitForSelector('#subtitle:not(:empty)');
    await legible('#subtitle');
    assert.equal(await page.isVisible('#touch'),false);
    if(hasTouch){
      await page.touchscreen.tap(640,360);
      assert.ok(await page.isVisible('#touch'));
    }
    await pad.set([],[1]);
    await page.waitForFunction(()=>document.querySelector('#hint').textContent.includes('Hold A'));
    await pad.release();
    assert.equal(await page.isVisible('#touch'),false);

    // A held through resume must not immediately unpause the race.
    await page.evaluate(()=>window.suspendGame(true));
    await mode('paused');
    await pad.set([A]);
    await page.evaluate(()=>window.suspendGame(false));
    await pad.set([A]);
    await pad.release();
    await focus('resume');
    await legible('#select kbd','B');
    await pad.tap(START);
    await mode('run');
    await pad.tap(START);
    await step(B,'playStage');

    // The saved override wins over the handheld defaults on the next boot.
    await page.reload({timeout:90000});
    await mode('title');
    await focus('continueGame');
    await step(DOWN,'startGame');
    await step(A,'playStage');
    await pad.tap(START);
    await mode('settings');
    await step(RB,'accessibilityTab');
    await step(RB,'graphicsTab');
    assert.ok(await page.isVisible('#shadowsOn[aria-pressed=true]'));
    await page.keyboard.press('Escape');
    await mode('map');
    assert.equal(await page.getAttribute('body','data-pad'),null);
    await step(START,'resume');
    assert.equal(await page.getAttribute('body','data-pad'),'');
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Handheld controls, prompts, graphics and simulated resume passed at 1280x'+height);
  }
  // Test the standalone HTML itself without a desktop bridge or network.
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true});
  const pad=await installPad(page);
  const failures=[];
  page.on('pageerror',error=>failures.push(error.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))failures.push(req.url());});
  await page.context().setOffline(true);
  await page.goto(pathToFileURL('output/Kitewake-Deck.html').href,{timeout:90000});
  await page.waitForSelector('body[data-handheld][data-pad] #skipIntro');
  assert.equal(await page.evaluate(()=>typeof window.kitewakeDesktop),'undefined');
  await pad.tap(B);
  await page.waitForSelector('body[data-mode="title"] #startGame');
  await pad.tap(A);
  await page.waitForSelector('body[data-mode="map"] #playStage');
  await pad.tap(A);
  await page.waitForSelector('body[data-mode="run"] #hint.show');
  assert.equal(await page.isVisible('#touch'),false);
  assert.deepEqual(failures,[]);
  await page.close();
  console.log('Standalone handheld HTML passed offline startup and controller-only play.');
}finally{await browser.close();}
