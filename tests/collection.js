// Verify persistent discoveries before the bell, through the actual pickup
// event and menu handlers. The full 24-course traversal is in progression.js.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {checkAccess,openMap,resetAll,unlockAll} from './map-controls.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce',hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const route=readFileSync('tests/route.js','utf8').replace('export function route','function route');
  await page.addInitScript({content:route+';window.drive=route;'});
  await page.addInitScript(()=>{
    if(!localStorage.getItem('kitewake.1')){
      localStorage.setItem('kitewake.1',JSON.stringify({best:30,highScores:{1:27000},audio:{muted:true}}));
    }
    window.pad=[];
    navigator.getGamepads=()=>[{axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:pad.includes(i)}))}];
    let previous,input,hooked=false;
    window.__kitewakeTest={
      input(run){
        if(previous!==run){previous=run;input=window.drive();}
        return run.kites?{axis:0}:input(run);
      },
      frame(run,mode,audio,{renderer}){
        window.qa={run,mode};
        if(!hooked){
          const render=renderer.render;
          renderer.render=function(scene,camera){
            render.call(this,scene,camera);
            window.world=scene;
          };
          hooked=true;
        }
        if(mode==='run' && !run.kites)run.advance(.5,window.__kitewakeTest.input);
      },
    };
  });
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')));
  const flying=()=>page.evaluate(()=>{
    const kites=[];
    world.traverseVisible(o=>{
      if(o.name.startsWith('Sky kite '))kites.push([o.name,...o.position.toArray(),o.rotation.z]);
    });
    return kites;
  });
  const toggleFestival=async name=>{
    await page.click('#debugToggle');
    await page.getByRole('button',{name,exact:true}).click();
    assert.equal(await page.isVisible('#debugPanel'),false);
  };
  const active=()=>page.evaluate(()=>document.activeElement.dataset.kite);
  const pad=key=>page.evaluate(async key=>{
    window.pad=[key];
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    window.pad=[];
    await new Promise(requestAnimationFrame);
  },key);
  const catchFirst=async()=>{
    await page.click('#playStage');
    await page.waitForFunction(()=>qa.mode==='run' && qa.run.kites===1);
    assert.ok(await page.evaluate(()=>qa.run.score===2500+qa.run.rings*100 && !qa.run.player.won));
  };
  const leave=async()=>{
    await page.keyboard.press('Escape');
    await page.click('#select');
    await page.waitForFunction(()=>qa.mode==='map');
  };
  await page.goto(pathToFileURL('output/Kitewake.html').href+'?debug=1',{timeout:90000});
  await openMap(page);
  assert.equal(await page.textContent('#collectionCount'),'0 / 72');
  await catchFirst();
  assert.deepEqual((await saved()).collectedKites,[1]);
  await page.keyboard.press('r');
  await page.waitForFunction(()=>qa.run.kites===0);
  await page.waitForFunction(()=>qa.run.kites===1);
  await leave();
  const beforeTest=await saved();
  await toggleFestival('Test Kite Festival');
  assert.equal(await page.textContent('#mapRibbon'),'KITE FESTIVAL');
  assert.equal((await flying()).length,6);
  await checkAccess(page,2);
  assert.equal(await page.textContent('#collectionCount'),'1 / 72');
  assert.equal(await page.getAttribute('#start','data-kites'),'1');
  assert.deepEqual(await saved(),beforeTest);
  await toggleFestival('End Festival Test');
  assert.equal(await page.textContent('#mapRibbon'),'WORLD MAP');
  assert.equal((await flying()).length,1);
  assert.deepEqual(await saved(),beforeTest);
  assert.equal(await page.getAttribute('#start','data-kites'),'1');
  assert.equal(await page.getAttribute('#start2','data-kites'),'');
  await page.keyboard.press('k');
  assert.ok(await page.isVisible('#wardrobe #kiteGallery'));
  assert.equal(await page.getAttribute('[data-slot="kite"]','aria-pressed'),'true');
  assert.equal(await page.isVisible('#fittingRoom'),false);
  assert.equal(await page.textContent('#collectionTotal'),'1 / 72');
  assert.equal(await page.locator('#kiteGallery section').count(),24);
  assert.equal(await page.locator('[data-kite="73"]').count(),0);
  assert.equal(await page.locator('#kiteGallery [aria-disabled=true]').count(),71);
  assert.equal(await page.textContent('[data-kite="2"] small'),'After flag 2');
  assert.equal(await page.textContent('[data-kite="4"] small'),'Locked');
  assert.equal(await page.locator('#kiteGallery canvas').evaluateAll(items=>
    new Set(items.map(c=>c.toDataURL())).size),72);
  await page.keyboard.press('ArrowRight');
  assert.equal(await active(),'2');
  await page.keyboard.press('PageDown');
  assert.equal(await page.getAttribute('[data-slot="scarf"]','aria-pressed'),'true');
  assert.equal(await page.isVisible('#kiteGallery'),false);
  await page.keyboard.press('PageUp');
  assert.equal(await active(),'2','Returning to the gallery keeps the selected card');
  await page.keyboard.press('Enter');
  await page.keyboard.press('h');
  await page.keyboard.press('2');
  assert.equal((await saved()).equippedKite,undefined);
  assert.equal(await page.getAttribute('body','data-mode'),'map');
  assert.equal(await page.getAttribute('body','data-difficulty'),'normal');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Space');
  assert.equal((await saved()).equippedKite,1);
  await page.keyboard.press('Escape');
  await page.reload({timeout:90000});
  await openMap(page);
  assert.equal(await page.textContent('#collectionCount'),'1 / 72');
  assert.ok(await page.evaluate(()=>world.getObjectByName('Equipped kite').parent.visible));
  await toggleFestival('Test Kite Festival');
  await page.click('#hard');
  await catchFirst();
  assert.equal(await page.evaluate(()=>qa.run.equippedKite),1);
  assert.deepEqual((await saved()).collectedKites,[1]);
  await leave();
  assert.equal(await page.textContent('#mapRibbon'),'WORLD MAP');
  await unlockAll(page);
  assert.equal(await page.textContent('#collectionCount'),'1 / 72');

  // One more catch should start the festival even if it's from the Bay.
  await page.evaluate(()=>{
    const prefs=JSON.parse(localStorage.getItem('kitewake.1'));
    prefs.collectedKites=Array.from({length:71},(_,i)=>i+2);
    prefs.equippedKite=60;
    delete prefs._save; // Re-seed as a legacy profile after editing the fixture.
    localStorage.setItem('kitewake.1',JSON.stringify(prefs));
  });
  await page.reload({timeout:90000});
  await openMap(page);
  assert.equal(await page.textContent('#mapRibbon'),'WORLD MAP');
  assert.equal(await page.textContent('#collectionCount'),'71 / 72');
  await catchFirst();
  await leave();
  assert.equal(await page.textContent('#mapRibbon'),'KITE FESTIVAL');
  assert.equal(await page.textContent('#collectionCount'),'72 / 72');
  await page.click('#debugToggle');
  assert.ok(await page.isDisabled('#testKiteFestival'));
  await page.click('#debugToggle');
  assert.equal((await saved()).best,30);
  for(const [i,count] of [18,30,24].entries()){
    await page.click('#mapPage'+(i+1));
    // Initial transforms are assigned when the newly visible page draws.
    await page.evaluate(()=>new Promise(requestAnimationFrame));
    const kites=await flying();
    assert.equal(kites.length,count);
    await page.evaluate(()=>new Promise(requestAnimationFrame));
    assert.deepEqual(await flying(),kites,'Reduced motion must hold the kites still');
  }
  await pad(2);
  assert.equal(await active(),'37');
  // New IDs are interleaved with the original sails. Walk in screen order.
  await page.keyboard.press('ArrowLeft');
  assert.equal(await active(),'72');
  await page.keyboard.press('Enter');
  assert.equal((await saved()).equippedKite,72);
  assert.equal(await page.getAttribute('[data-kite="72"]','aria-pressed'),'true');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await active(),'36');
  await page.keyboard.press('End');
  assert.equal(await active(),'60');
  await page.keyboard.press('Home');
  assert.equal(await active(),'1');
  // The unnumbered festival prize sits above the 24 courses. Navigate
  // to it with the controller without disturbing the numbered order.
  await pad(12);
  assert.equal(await active(),'73');
  await pad(0);
  assert.equal((await saved()).equippedKite,73);
  assert.equal(await page.textContent('#equippedLabel'),'Flying with Pip · Prismatic Butterfly');
  assert.equal(await page.textContent('#collectionTotal'),'72 / 72');
  await pad(13);
  assert.equal(await active(),'1');
  await page.focus('[data-kite="37"]');
  await pad(13);
  assert.equal(await active(),'43');
  await pad(0);
  assert.equal((await saved()).equippedKite,43);
  await pad(5);
  assert.ok(await page.isVisible('#fittingRoom'));
  await pad(4);
  assert.equal(await active(),'43');
  assert.equal(await page.getAttribute('[data-kite="43"]','aria-pressed'),'true');
  assert.equal(await page.getAttribute('body','data-stage'),'13','Bumpers must not turn map pages');
  await pad(1);
  assert.equal(await page.isVisible('#wardrobe'),false);
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await page.setViewportSize({width,height});
    await page.tap('#openWardrobe');
    await page.tap('[data-slot="kite"]');
    await page.tap('[data-kite="60"]');
    assert.equal(await page.getAttribute('[data-kite="60"]','aria-pressed'),'true');
    assert.ok(await page.evaluate(()=>{
      const card=document.querySelector('[data-kite="60"]').getBoundingClientRect();
      const box=document.getElementById('kiteGallery').getBoundingClientRect();
      return card.left>=box.left && card.right<=box.right && card.bottom<=box.bottom+1 && card.top>=box.top-1;
    }));
    await page.tap('#putAway');
    assert.equal((await saved()).equippedKite,undefined);
    await page.tap('[data-kite="43"]');
    await page.tap('#closeWardrobe');
  }
  await resetAll(page);
  const clean=await saved();
  assert.equal(clean.collectedKites,undefined);
  assert.equal(clean.equippedKite,undefined);
  assert.equal(clean.difficulty,'hard');
  assert.equal(await page.textContent('#mapRibbon'),'WORLD MAP');
  assert.equal(await page.locator('#choice button[data-kites=""]').count(),16);
  assert.equal(await page.textContent('#collectionCount'),'0 / 72');
  await page.keyboard.press('k');
  assert.equal(await page.textContent('#collectionTotal'),'0 / 72');
  assert.equal(await page.locator('#kiteGallery [aria-disabled=true]').count(),72);
  await page.keyboard.press('k');
  assert.equal(await page.isVisible('#wardrobe'),false);
  assert.deepEqual(errors,[]);
  console.log('Kite artwork, saves, equipment, map, festival and reset passed');
}finally{await browser.close();}
