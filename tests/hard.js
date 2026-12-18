// Real-time check of the shipped clock, records and difficulty controls.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {HARD_SPEED} from '../game/run.js';

const chrome=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try {
  const page=await chrome.newPage({viewport:{width:960,height:540},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const route=readFileSync('tests/route.js','utf8').replace('export function route','function route');
  await page.addInitScript({content:route+';window.drive=route;'});
  await page.addInitScript(()=>{
    const key='kitewake.1';
    if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({best:25}));
    window.pad=[];
    navigator.getGamepads=()=>[{axes:[0],buttons:Array.from({length:16},(_,i)=>({pressed:pad.includes(i)}))}];
    let previous, input, start;
    window.__kitewakeTest={
      input(run) {
        if(previous!==run) {
          previous=run;
          input=window.drive();
          start=performance.now();
        }
        return input(run);
      },
      frame(run,mode){
        if(run.player.won && !window.seconds)window.seconds=(performance.now()-start)/1000;
        window.qa={run,mode};
      }
    };
  });
  const state=mode=>page.waitForFunction(m=>window.qa?.mode===m,mode);
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')));
  const isHard=()=>page.getAttribute('#hard','aria-pressed');
  await page.goto(pathToFileURL('output/Kitewake.html').href);
  await page.tap('#skipIntro');
  await state('title');
  assert.equal(await isHard(),'false');
  await page.tap('#hard');
  assert.equal(await isHard(),'true');
  await page.reload();
  await page.tap('#skipIntro');
  await state('title');
  assert.equal(await isHard(),'true');
  await page.keyboard.press('h');
  assert.equal(await isHard(),'false');
  await page.evaluate(()=>{window.pad=[3];});
  await page.waitForFunction(()=>qa.run.speed>1);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  assert.equal(await isHard(),'true');
  await page.evaluate(()=>{window.pad=[];});
  await page.keyboard.press('Space');
  await state('run');
  assert.ok(await page.isVisible('#hardTag'));
  await page.keyboard.press('h');
  await page.keyboard.press('Escape');
  await state('paused');
  assert.match(await page.textContent('#menuTitle'),/Hard/);
  await page.click('#restart');
  await state('run');
  await state('won');
  const {elapsed,clock,seconds,rings,kites}=await page.evaluate(()=>({
    elapsed:qa.run.elapsed,clock:qa.run.clock,seconds:window.seconds,rings:qa.run.rings,kites:qa.run.kites
  }));
  assert.equal(rings,81);
  assert.equal(kites,3);
  assert.equal(elapsed,clock/HARD_SPEED);
  assert.ok(Math.abs(seconds-elapsed)<.45,`elapsed ${elapsed}, browser ${seconds}`);
  assert.match(await page.textContent('#stageResult'),/HARD/);
  assert.ok((await page.textContent('#record')).startsWith('0:'+elapsed.toFixed(2)));
  const data=await saved();
  assert.equal(data.best,25);
  assert.equal(data.highScores,undefined);
  assert.equal(data.hardBests.highScores[1],await page.evaluate(()=>qa.run.score));
  assert.ok(data.hardBests.highScores[1]>15600);
  assert.equal(data.hardBests.best,elapsed);
  await page.click('#next');
  await state('run');
  assert.equal(await page.evaluate(()=>qa.run.speed),HARD_SPEED);
  await page.click('#pauseBtn');
  await page.click('#select');
  await page.click('#normal');
  assert.equal(await isHard(),'false');
  await page.waitForFunction(()=>qa.run.speed===1);
  assert.equal((await saved()).hard,false);
  assert.equal((await saved()).hardBests.best,elapsed);
  assert.deepEqual(errors,[]);
  console.log('Hard mode controls and records passed',{clock,elapsed,seconds});
} finally {await chrome.close();}
