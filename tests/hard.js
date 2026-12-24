// Real-time check of the shipped clock, records and difficulty controls.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {difficulties} from '../game/difficulty.js';
import {checkAccess,openMap,resetAll} from './map-controls.js';

const chrome=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try {
  const page=await chrome.newPage({viewport:{width:960,height:540},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const route=readFileSync('tests/route.js','utf8').replace('export function route','function route');
  await page.addInitScript({content:route+';window.drive=route;'});
  await page.addInitScript(()=>{
    const key='kitewake.1';
    if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({best:25,hard:true}));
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
  const selected=async id=>assert.equal(await page.locator('#difficulty [aria-pressed=true]').getAttribute('id'),id);
  await page.goto(pathToFileURL('output/Kitewake.html').href+'?debug=1');
  await openMap(page);
  await selected('hard'); // Older saves used a boolean.
  await checkAccess(page,2); // The existing Normal best counts as a Stage 1 win.
  await page.tap('#normal');
  const pressY=()=>page.evaluate(async()=>{
    window.pad=[3];
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame); // Holding Y must only advance once.
    window.pad=[];
    await new Promise(requestAnimationFrame);
  });
  for(const cycle of [()=>page.keyboard.press('h'),pressY]){
    for(const id of ['hard','veryHard','normal']){
      await cycle();
      await selected(id);
    }
  }
  const records={};
  for(const [id,label] of [['hard','Hard'],['veryHard','Very Hard']]){
    const {speed}=difficulties[id];
    await page.tap('#'+id);
    await selected(id);
    assert.equal((await saved()).difficulty,id);
    await page.reload();
    await openMap(page);
    await selected(id);
    await checkAccess(page,2);
    await page.keyboard.press('Space');
    await state('run');
    assert.ok(await page.isVisible('#hardTag'));
    assert.equal(await page.textContent('#hardTag'),label);
    await page.keyboard.press('h');
    await page.keyboard.press('Escape');
    await state('paused');
    assert.ok((await page.textContent('#menuTitle')).endsWith(label));
    await page.click('#restart');
    await state('run');
    await state('won');
    const {elapsed,clock,seconds,rings,kites,score}=await page.evaluate(() => ({
      elapsed:qa.run.elapsed,clock:qa.run.clock,seconds:window.seconds,
      rings:qa.run.rings,kites:qa.run.kites,score:qa.run.score
    }));
    assert.equal(rings,81);
    assert.equal(kites,3);
    assert.equal(elapsed,clock/speed);
    assert.ok(Math.abs(seconds-elapsed)<.45,`elapsed ${elapsed}, browser ${seconds}`);
    assert.ok((await page.textContent('#stageResult')).endsWith(label.toUpperCase()));
    assert.ok((await page.textContent('#record')).startsWith('0:'+elapsed.toFixed(2)));
    assert.ok(score>15600);
    records[id+'Bests']={best:elapsed,highScores:{1:score}};
    await page.click('#next');
    await state('run');
    assert.equal(await page.evaluate(()=>qa.run.speed),speed);
    await page.click('#pauseBtn');
    await page.click('#select');
    await selected(id);
    console.log(label,{clock,elapsed,seconds});
  }
  await page.tap('#normal');
  await selected('normal');
  await page.waitForFunction(()=>qa.run.speed===1);
  const data=await saved();
  assert.equal(data.difficulty,'normal');
  assert.equal(data.wardrobe.coins,162,'Both faster Bay clears pay into the same wallet');
  assert.equal(await page.textContent('#wallet'),'162');
  assert.equal(data.best,25);
  assert.equal(data.highScores,undefined);
  assert.deepEqual(data.hardBests,records.hardBests);
  assert.deepEqual(data.veryHardBests,records.veryHardBests);
  await checkAccess(page,2);
  await resetAll(page);
  const cleared=await saved();
  assert.equal(cleared.introSeen,true);
  assert.equal(cleared.best,undefined);
  assert.equal(cleared.hardBests,undefined);
  assert.equal(cleared.veryHardBests,undefined);
  assert.deepEqual(errors,[]);
  console.log('Difficulty controls, real-time clocks, and independent records passed');
} finally {await chrome.close();}
