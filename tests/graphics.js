import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    if(!localStorage.getItem('kitewake.1'))localStorage.setItem('kitewake.1',JSON.stringify({
      introSeen:true,audio:{muted:true},graphics:{resolution:'invalid',shadows:'no'},
    }));
    window.__kitewakeTest={frame(run,mode,audio,{renderer}){
      window.qa={run,mode,renderer};
    }};
  });
  const state=mode=>page.waitForFunction(m=>window.qa?.mode===m,mode);
  const pressed=id=>page.waitForSelector('#'+id+'[aria-pressed=true]');
  const open=async button=>{
    await page.click('#'+button);
    await page.click('#graphicsTab');
  };
  const dimensions=()=>page.locator('#bay').evaluate(canvas=>[canvas.width,canvas.height]);
  const shadows=()=>page.evaluate(()=>qa.renderer.shadowMap.enabled);
  const display=async enter=>{
    const id=enter?'displayFullscreen':'displayWindowed';
    await page.click('#'+id);
    await pressed(id);
    assert.equal(await page.evaluate(()=>!!document.fullscreenElement),enter);
  };
  const redraw=async id=>{
    const frame=await page.evaluate(()=>qa.renderer.info.render.frame);
    await page.click('#'+id);
    await page.waitForFunction(n=>qa.renderer.info.render.frame>n,frame);
  };

  await page.goto(pathToFileURL('output/Kitewake.html').href,{timeout:90000});
  await state('title');
  await open('titleSettings');
  await pressed('resolutionAuto');
  await pressed('shadowsOn');
  await display(true);
  await display(false);
  await page.keyboard.press('Alt+Enter');
  await pressed('displayFullscreen');
  await page.keyboard.press('F11');
  await pressed('displayWindowed');
  await display(true);
  await page.evaluate(()=>document.exitFullscreen());
  await pressed('displayWindowed');
  await page.evaluate(()=>{document.documentElement.requestFullscreen=()=>Promise.reject(new Error('Blocked'));});
  await page.click('#displayFullscreen');
  await page.waitForSelector('#displayNotice');
  await pressed('displayWindowed');

  await page.click('#resolutionHigh');
  assert.deepEqual(await dimensions(),[1440,810]);
  assert.match(await page.textContent('#renderSize'),/1440 × 810/);
  await page.click('#resolutionLow');
  await page.click('#shadowsOff');
  assert.equal(await shadows(),false);
  assert.deepEqual(await dimensions(),[640,360]);
  assert.match(await page.textContent('#renderSize'),/640 × 360/);
  await page.reload({timeout:90000});
  await state('title');
  assert.deepEqual(await dimensions(),[640,360]);
  assert.equal(await shadows(),false);

  await page.click('#startGame');
  await state('map');
  await open('settings');
  await pressed('resolutionLow');
  await pressed('shadowsOff');
  await redraw('resolutionAuto');
  assert.deepEqual(await dimensions(),[960,540]);
  await page.click('#resume');
  await page.click('#playStage');
  await state('run');
  await page.click('#pauseBtn');
  await open('pauseSettings');
  await redraw('shadowsOn');
  assert.equal(await shadows(),true);
  await redraw('resolutionLow');
  await page.setViewportSize({width:720,height:405});
  await page.waitForFunction(()=>document.getElementById('bay').width===480);
  assert.deepEqual(await dimensions(),[480,270]);
  assert.equal(await page.evaluate(()=>qa.run.elapsed),0);
  await page.click('#resume');
  await state('paused');
  await page.click('#resume');
  await state('run');
  assert.deepEqual(errors,[]);
  console.log('Resolution, shadows, fullscreen, saved preferences and frozen scene redraw passed');
}finally{await browser.close();}
