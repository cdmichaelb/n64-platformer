// Use real pickups, bell events and menu controls in the offline game.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {openMap,resetAll,unlockAll} from './map-controls.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:960,height:540},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  for(const [id,file] of [[1,'route'],[10,'orbit-route']]){
    const source=readFileSync('tests/'+file+'.js','utf8').replace('export function route','function route');
    await page.addInitScript({content:'window.route'+id+'=(()=>{'+source+';return route;})();'});
  }
  await page.addInitScript(()=>{
    if(!localStorage.getItem('kitewake.1')){
      localStorage.setItem('kitewake.1',JSON.stringify({
        best:20,highScores:{1:27000},collectedKites:[4],equippedKite:4,audio:{muted:true},
      }));
    }
    window.pad=-1;
    navigator.getGamepads=()=>[{axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:pad===i}))}];
    let previous,input;
    window.stopAt=1;
    window.__kitewakeTest={
      input(run){
        if(previous!==run){previous=run;input=window['route'+run.stage.id]();}
        return run.kites>=stopAt?{axis:0}:input(run);
      },
      frame(run,mode){
        window.qa={run,mode};
        if(mode==='run' && run.kites<stopAt)run.advance(4,window.__kitewakeTest.input);
      },
    };
  });
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')));
  const pad=button=>page.evaluate(async button=>{
    window.pad=button;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    window.pad=-1;
    await new Promise(requestAnimationFrame);
  },button);
  const leave=async()=>{
    await page.keyboard.press('Escape');
    await page.click('#select');
    await page.waitForSelector('body[data-mode=map] #openWardrobe');
  };
  const finish=async (button,coins)=>{
    await page.evaluate(()=>{window.stopAt=4;});
    await page.click(button);
    await page.waitForSelector('body[data-mode=won] #resultWardrobe',{timeout:90000});
    assert.equal((await saved()).wardrobe.coins,coins);
    assert.ok(await page.evaluate(()=>qa.run.rings===qa.run.stage.rings.length));
  };

  await page.goto(pathToFileURL('output/Kitewake.html').href+'?debug=1',{timeout:90000});
  await openMap(page);
  assert.equal(await page.textContent('#wallet'),'0');
  await page.click('#playStage');
  await page.waitForFunction(()=>qa.run.kites===1 && qa.run.rings>0);
  await page.evaluate(()=>{window.before=qa.run;});
  await page.keyboard.press('r');
  await page.waitForFunction(()=>qa.run!==before && qa.run.kites===1);
  await leave();
  assert.equal(await page.textContent('#wallet'),'0');
  assert.deepEqual((await saved()).collectedKites,[4,1]);

  await finish('#playStage',81);
  const score=await page.textContent('#totalScore');
  await page.click('#resultWardrobe');
  await page.click('[data-piece="gull"]');
  // Equip a newly caught kite without returning to the map.
  await page.click('[data-slot="kite"]');
  assert.equal(await page.textContent('#collectionTotal'),'4 / 72');
  assert.equal(await page.getAttribute('[data-kite="4"]','aria-pressed'),'true');
  await page.click('[data-kite="2"]');
  assert.equal((await saved()).equippedKite,2);
  assert.equal(await page.evaluate(()=>qa.run.equippedKite),2);
  await page.keyboard.press('Escape');
  await page.keyboard.press('w');
  assert.ok(await page.isVisible('#fittingRoom'));
  assert.equal(await page.textContent('#wardrobeCoins'),'81','Previewing and reopening never spend or pay');
  for(const pose of ['jump','turn','dash','run']){
    await page.keyboard.press('x');
    assert.equal(await page.getAttribute('[data-pose="'+pose+'"]','aria-pressed'),'true');
  }
  await page.click('[data-piece="original"]');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.keyboard.press('h');
  await page.keyboard.press('2');
  assert.equal(await page.getAttribute('body','data-mode'),'won');
  assert.equal(await page.textContent('#wardrobeCoins'),'56');
  await page.keyboard.press('Escape');
  await page.keyboard.press('k');
  assert.ok(await page.isVisible('#wardrobe #kiteGallery'));
  assert.equal(await page.getAttribute('[data-kite="2"]','aria-pressed'),'true');
  await page.keyboard.press('w');
  assert.equal(await page.textContent('#totalScore'),score);
  await finish('#again',137);
  assert.equal(await page.textContent('#totalScore'),score);
  assert.equal(await page.evaluate(()=>qa.run.equippedKite),2);
  await pad(2);
  assert.ok(await page.isVisible('#wardrobe #kiteGallery'));
  await pad(2);
  assert.equal(await page.isVisible('#wardrobe'),false);
  await page.reload({timeout:90000});
  await openMap(page);
  assert.equal(await page.textContent('#wallet'),'137');
  const prefs=await saved();
  assert.equal(prefs.equippedKite,2);
  assert.equal(prefs.best,20);
  assert.equal(prefs.highScores[1],27000);
  assert.deepEqual(prefs.wardrobe.owned,['gull']);
  assert.deepEqual(prefs.wardrobe.equipped,{scarf:'gull'});

  // Switch back to the free scarf, re-equip the purchase, then add a hat.
  await pad(8);
  await pad(2);
  assert.equal(await page.getAttribute('[data-pose="jump"]','aria-pressed'),'true');
  await pad(12);
  await pad(0);
  assert.deepEqual((await saved()).wardrobe.equipped,{});
  await pad(13);
  await pad(0);
  assert.equal(await page.textContent('#wardrobeCoins'),'137');
  await pad(15);
  await pad(0);
  await pad(1);
  assert.equal(await page.isVisible('#wardrobe'),false);
  assert.equal(await page.textContent('#wallet'),'62');
  assert.deepEqual((await saved()).wardrobe.equipped,{scarf:'gull',hat:'cupcake'});

  // Opening all islands doesn't grant the suit. Catching Saturn does, even
  // if Pip leaves Starbound Station without banking the run's coins.
  await unlockAll(page);
  await page.keyboard.press('w');
  await page.click('[data-slot="outfit"]');
  await page.click('[data-piece="astronaut"]');
  assert.equal(await page.getAttribute('#wearPiece','aria-disabled'),'true');
  assert.equal(await page.textContent('#wardrobeTip'),'Catch the Saturn kite at Starbound Station in Act 1.');
  await page.keyboard.press('Enter');
  assert.equal((await saved()).wardrobe.equipped.outfit,undefined);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{window.stopAt=3;});
  await page.keyboard.press('0');
  await page.waitForFunction(()=>qa.mode==='run' && qa.run.kites===3);
  assert.equal(await page.evaluate(()=>qa.run.stage.act),1);
  await leave();
  assert.deepEqual((await saved()).collectedKites.slice(-3),[28,64,29]);
  await page.setViewportSize({width:320,height:568});
  await page.tap('#openWardrobe');
  await page.tap('[data-slot="outfit"]');
  await page.tap('[data-piece="astronaut"]');
  await page.tap('#wearPiece');
  assert.equal((await saved()).wardrobe.equipped.outfit,'astronaut');
  await page.tap('[data-slot="trail"]');
  await page.tap('[data-piece="bubble"]');
  assert.equal(await page.getAttribute('#wearPiece','aria-disabled'),'true');
  assert.equal(await page.textContent('#wardrobeCoins'),'62');
  await page.tap('#closeWardrobe');
  await page.setViewportSize({width:568,height:320});
  await finish('#playStage',568); // 62 in the wallet, plus 506 in Act 1.
  await page.tap('#resultWardrobe');
  await page.tap('[data-slot="trail"]');
  await page.tap('[data-piece="comet"]');
  assert.equal(await page.getAttribute('#wearPiece','aria-disabled'),'true','Gold cannot buy a discovery');
  await page.tap('[data-piece="bubble"]');
  await page.tap('#wearPiece');
  assert.equal(await page.textContent('#wardrobeCoins'),'418');
  await page.tap('[data-slot="boots"]');
  await page.tap('[data-piece="rain"]');
  await page.tap('#wearPiece');
  assert.deepEqual((await saved()).wardrobe.equipped,{
    scarf:'gull',hat:'cupcake',boots:'rain',outfit:'astronaut',trail:'bubble',
  });
  await page.tap('#closeWardrobe');
  await page.tap('#home');
  await resetAll(page);
  assert.equal(await page.textContent('#wallet'),'0');
  const clean=(await saved()).wardrobe;
  assert.deepEqual(clean?.owned??[],[]);
  assert.deepEqual(clean?.equipped??{},{});

  // If a write fails, keep the live wallet and gear for the rest of this session.
  await page.evaluate(()=>{
    Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};
  });
  await page.click('#playStage');
  await page.waitForSelector('body[data-mode=won] #resultWardrobe');
  await page.click('#resultWardrobe');
  assert.ok(await page.isVisible('#wardrobeWarning'));
  await page.click('[data-slot="scarf"]');
  await page.click('[data-piece="gull"]');
  await page.click('#wearPiece');
  assert.equal(await page.textContent('#wardrobeCoins'),'56');
  await page.click('#closeWardrobe');
  await page.click('#home');
  await page.click('#openWardrobe');
  assert.equal(await page.textContent('[data-piece="gull"] small'),'Equipped');
  await page.keyboard.press('k');
  await page.click('[data-kite="1"]');
  assert.ok(await page.isVisible('#wardrobeWarning'));
  assert.equal(await page.getAttribute('[data-kite="1"]','aria-pressed'),'true');
  assert.equal((await saved()).equippedKite,undefined);
  assert.equal((await saved()).wardrobe,undefined);
  assert.deepEqual(errors,[]);
  console.log('Bell payouts, wardrobe previews, purchases, discovery, controls and reset passed');
}finally{await browser.close();}
