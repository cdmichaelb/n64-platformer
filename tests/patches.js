import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {openMap,resetAll,unlockAll} from './map-controls.js';
import {patchList} from '../game/patches.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const route=readFileSync('tests/route.js','utf8').replace('export function route','function route');
  await page.addInitScript({content:route+';window.drive=route;'});
  const hollow=readFileSync('tests/hollow-route.js','utf8').replace('export function route','function route');
  await page.addInitScript({content:'window.hollow=(()=>{'+hollow+';return route;})();'});
  await page.addInitScript(()=>{
    window.pad=-1;
    navigator.getGamepads=()=>[{axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:pad===i}))}];
    let hooked=false;
    window.__kitewakeTest={
      input(){return {axis:0};},
      frame(run,mode,audio,{renderer}){
        window.qa={run,mode,audio};
        if(!hooked){
          const render=renderer.render;
          renderer.render=function(scene,camera){
            window.world=scene;
            return render.call(this,scene,camera);
          };
          hooked=true;
        }
      },
    };
  });
  const pad=async button=>page.evaluate(async button=>{
    window.pad=button;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    window.pad=-1;
    await new Promise(requestAnimationFrame);
  },button);
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')));
  const shot=name=>page.screenshot({path:'output/patch-'+name+'.png'});
  await page.goto(pathToFileURL('output/Kitewake.html').href+'?debug=1',{timeout:90000});
  await openMap(page);
  await unlockAll(page);
  await page.click('#debugToggle');
  await page.click('#testKiteFestival');
  await page.keyboard.press('b');
  assert.equal(await page.textContent('#patchTotal'),'0 / 49');
  await page.click('[data-group=Secrets]');
  assert.equal(await page.textContent('#patchName'),'Secret patch');
  assert.equal(await page.locator('#patchGrid').getByText('Secret patch').count(),10);
  await page.keyboard.press('Escape');
  await resetAll(page);
  await page.click('#playStage');
  await page.waitForFunction(()=>qa.mode==='run');
  await page.evaluate(()=>qa.run.advance(18.2,()=>({axis:0})));
  assert.deepEqual((await saved()).patches.earned,['nap']);
  assert.match(await page.textContent('#patchToast'),/Five More Minutes/);
  await page.waitForFunction(()=>qa.audio.dispatch.active?.cue==='nap');
  await page.waitForFunction(()=>qa.audio.dispatch.active?.cue==='nap' && document.querySelector('#speaker').textContent==='Pip');
  await page.evaluate(()=>qa.run.advance(30,drive()));
  await page.waitForSelector('#resultPatches');
  const earned=['nap','flight','dry-socks','net','golden-paws','perfect'];
  assert.deepEqual((await saved()).patches.earned,earned);
  assert.match(await page.textContent('#resultPatches'),/Patchwork scarf/);
  await shot('results');
  await page.tap('#resultPatches');
  assert.equal(await page.textContent('#patchTotal'),'6 / 49');
  assert.equal(await page.locator('#patchGrid button').count(),6);
  await page.tap('#patchPin');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.tap('[data-id=perfect]');
  await page.tap('#patchPin');
  assert.deepEqual((await saved()).patches.pinned,['nap','flight','perfect']);
  await page.click('[data-id=net]');
  assert.ok(await page.isDisabled('#patchPin'));
  await page.click('#patchPins button:first-child');
  await page.click('#patchPin');
  assert.deepEqual((await saved()).patches.pinned,['flight','perfect','net']);
  await shot('book');
  await page.keyboard.press('Escape');
  await page.click('#resultWardrobe');
  await page.click('[data-piece=patchwork]');
  await page.click('#wearPiece');
  assert.equal((await saved()).wardrobe.equipped.scarf,'patchwork');
  await page.click('[data-pose=turn]');
  await shot('outfit');
  await page.keyboard.press('Escape');
  await page.click('#home');
  await page.waitForFunction(()=>world.getObjectByName('Travel backpack')?.children
    .filter(o=>o.name==='Embroidered patch' && o.visible && o.material.map.image?.width).length===3);
  await shot('map');
  await page.reload({timeout:90000});
  await openMap(page);
  await pad(11);
  assert.equal(await page.locator('#patchPins button').count(),3);
  await pad(5);
  assert.equal(await page.getAttribute('[data-group=Adventure]','aria-pressed'),'true');
  await pad(0);
  assert.deepEqual((await saved()).patches.pinned,['perfect','net']);
  await pad(1);
  for(const [width,height] of [[1280,720],[390,844],[320,568],[568,320],[844,390],[1024,768]]){
    await page.setViewportSize({width,height});
    await page.tap('#openPatches');
    await page.tap('[data-group=Islands]');
    await page.tap('[data-id=ground-control]');
    await shot('book-'+width);
    await page.tap('[data-group=Secrets]');
    await page.tap('[data-id=nap]');
    const clipped=await page.evaluate(()=>['#patchBook','#patchGrid','#patchTabs','#patchDetail'].filter(selector=>{
      const element=document.querySelector(selector);
      return element.scrollWidth>element.clientWidth+2;
    }));
    assert.deepEqual(clipped,[],'Clipped at '+width+' × '+height);
    await page.tap('#closePatches');
  }
  await page.click('#playStage');
  await page.waitForFunction(()=>qa.mode==='run');
  for(let i=0;i<10;i++)await page.keyboard.press('r');
  assert.ok((await saved()).patches.earned.includes('retry'));
  assert.deepEqual((await saved()).patches.weather,[1]);
  await page.keyboard.press('Escape');
  await page.click('#select');
  await resetAll(page);
  assert.deepEqual((await saved()).patches.earned,[]);
  assert.deepEqual((await saved()).patches.pinned,[]);
  // Restore a near-complete book. The last five real spore contacts must
  // unlock both remaining patches and pay the crown exactly once.
  await page.evaluate(earned=>{
    const prefs=JSON.parse(localStorage.getItem('kitewake.1'));
    prefs.best=27;
    prefs.patches={earned,spores:5,pinned:['flight','perfect','sky']};
    delete prefs._save; // Re-seed as a legacy profile after editing the fixture.
    localStorage.setItem('kitewake.1',JSON.stringify(prefs));
  },patchList.map(p=>p.id).filter(id=>!['mushroom','legend'].includes(id)));
  await page.reload({timeout:90000});
  await openMap(page);
  assert.equal(await page.textContent('#patchTotal'),'47 / 49');
  await page.keyboard.press('2');
  await page.waitForFunction(()=>qa.mode==='run' && qa.run.stage.id===2);
  await page.evaluate(()=>qa.run.advance(60,hollow()));
  await page.waitForSelector('#resultPatches');
  assert.deepEqual((await saved()).patches.earned.slice(-2),['mushroom','legend']);
  assert.match(await page.textContent('#resultPatches'),/Golden Pip/);
  await page.keyboard.press('b');
  await page.click('[data-group=Prestige]');
  await page.click('[data-id=legend]');
  assert.equal(await page.textContent('#patchTotal'),'49 / 49');
  await shot('legend');
  await page.keyboard.press('Escape');
  await page.click('#resultWardrobe');
  await page.click('[data-slot=outfit]');
  await page.click('[data-piece=legend]');
  await page.click('#wearPiece');
  assert.deepEqual((await saved()).wardrobe.equipped,{outfit:'legend',hat:'crown'});
  await page.keyboard.press('Escape');
  await page.click('#home');
  await resetAll(page);
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('No space');};});
  await page.click('#playStage');
  await page.waitForFunction(()=>qa.mode==='run');
  await page.evaluate(()=>qa.run.advance(30,drive()));
  await page.waitForSelector('#resultPatches');
  await page.click('#resultPatches');
  assert.equal(await page.textContent('#patchTotal'),'5 / 49');
  assert.ok(await page.isVisible('#patchWarning'));
  await page.click('#patchPin');
  assert.equal(await page.locator('#patchPins button').count(),1);
  assert.deepEqual((await saved()).patches.earned,[]);
  assert.deepEqual(errors,[]);
  console.log('Patch awards, voices, pinning, rewards, resets, storage and controls passed');
}finally{await browser.close();}
