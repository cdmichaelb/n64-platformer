// Play a real Bay clear with a fall, then race it in the shipped offline game.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {openMap,resetAll} from './map-controls.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:832,height:468},hasTouch:true});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  const source=readFileSync('tests/route.js','utf8').replace('export function route','function route');
  await page.addInitScript({content:source+';window.drive=route;'});
  await page.addInitScript(()=>{
    if(!localStorage.getItem('kitewake.1'))localStorage.setItem('kitewake.1',JSON.stringify({
      introSeen:true,audio:{muted:true},wardrobe:{owned:['gull'],equipped:{scarf:'gull'}},
    }));
    const q=window.qa={};
    window.__kitewakeTest={
      input(run){if(run===q.run)return q.input?.(run);},
      event(type){
        if(type==='splash'||type==='return')q[type]=q.run.elapsed;
        if(type==='flag')q.flags.push(q.run.elapsed);
      },
      frame(run,mode,audio,scene){
        if(!q.run){
          const draw=scene.draw;
          scene.draw=(dt,run,reduced,ghost)=>{
            q.ghost=ghost;
            draw(dt,run,reduced,ghost);
          };
          const render=scene.renderer.render.bind(scene.renderer);
          scene.renderer.render=(world,camera)=>{
            if(q.ghost && !q.runner){
              q.runner=world.getObjectByName('Race ghost');
              q.tail=world.getObjectByName('Ghost kite tail');
            }
            render(world,camera);
          };
        }
        if(q.run!==run){q.input=null;q.flags=[];}
        Object.assign(q,{run,mode});
      },
    };
  });
  const state=mode=>page.waitForFunction(mode=>window.qa?.mode===mode,mode);
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')));
  const trails=()=>page.evaluate(()=>Object.keys(localStorage)
    .filter(key=>key.startsWith('kitewake.ghost.')).map(key=>localStorage.getItem(key)));
  const start=async button=>{
    await page.click(button);
    await state('run');
    await page.waitForFunction(()=>qa.run.clock>.15);
    assert.equal(await page.evaluate(()=>qa.run.elapsed),0);
  };
  const finish=async(splash,fall)=>{
    const result=await page.evaluate(async({splash,fall})=>{
      const {run}=qa, splits=[];
      qa.input=drive({splash});
      let checkpoint=0,sawGhost=false,hidden=false,resumed=false;
      // Simulate every tick. Sample more closely around the recorded return.
      for(let frame=0;frame<50 && !run.player.won;frame++){
        const near=fall && run.elapsed>fall.start-1.2 && run.elapsed<fall.end+.3;
        run.advance(near ? .1 : 1,qa.input);
        await new Promise(requestAnimationFrame);
        if(run.checkpoint!==checkpoint){
          checkpoint=run.checkpoint;
          const split=document.getElementById('ghostSplit');
          splits.push(split.hidden?'':split.textContent);
        }
        if(qa.runner?.visible)sawGhost=true;
        if(fall && run.elapsed>fall.start+.4 && run.elapsed<fall.end && !qa.runner?.visible)hidden=true;
        if(hidden && run.elapsed>fall.end && qa.runner?.visible && qa.ghost.x>=90 && qa.ghost.x<94)resumed=true;
      }
      return {splits,sawGhost,hidden,resumed,flags:qa.flags,fall:{start:qa.splash,end:qa.return},
        won:run.player.won,rings:run.rings,kites:run.kites};
    },{splash,fall});
    assert.ok(result.won);
    assert.equal(result.rings,81);
    assert.equal(result.kites,3);
    assert.equal(result.splits.length,4);
    await state('won');
    return result;
  };

  await page.goto(pathToFileURL('output/Kitewake.html').href+'?debug=1',{timeout:90000});
  await openMap(page);
  await start('#playStage');
  const first=await finish(true);
  assert.ok(!first.sawGhost && first.fall.start<first.fall.end);
  const original=await trails();
  assert.equal(original.length,1);
  assert.equal(JSON.parse(original[0]).scarf,'gull');
  const best=(await saved()).best;
  await page.click('#resultWardrobe');
  await page.click('[data-piece="original"]');
  await page.click('#wearPiece');
  await page.click('#closeWardrobe');
  assert.deepEqual((await saved()).wardrobe.equipped,{});

  await page.reload({timeout:90000});
  await openMap(page);
  await start('#playStage');
  assert.ok(await page.isVisible('#ghostSplit'));
  assert.ok((await page.textContent('#ghostSplit')).includes(best.toFixed(2)));
  // Jump in place. Only the ghost runs through the first few coins.
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>qa.tail?.visible && qa.runner?.visible);
  await page.keyboard.press('Escape');
  await state('paused');
  const paused=()=>page.evaluate(()=>[qa.run.elapsed,qa.ghost.x]);
  const snapshot=await paused();
  assert.deepEqual(await page.evaluate(()=>[qa.run.rings,qa.run.player.x,qa.ghost.scarf]),[0,0,'gull']);
  assert.ok(await page.evaluate(()=>qa.runner.getObjectsByProperty('isMesh',true).some(({material:m})=>
    m.transparent && m.opacity>0 && m.opacity<1)));
  assert.equal(await page.getAttribute('#ghostRace','aria-pressed'),'true');
  await page.keyboard.press('g');
  assert.equal(await page.getAttribute('#ghostSplits','aria-pressed'),'true');
  await page.evaluate(async()=>{
    const buttons=Array.from({length:16},()=>({pressed:false}));
    navigator.getGamepads=()=>[{axes:[0,0],buttons}];
    buttons[3].pressed=true;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    buttons[3].pressed=false;
    await new Promise(requestAnimationFrame);
  });
  assert.equal(await page.getAttribute('#ghostOff','aria-pressed'),'true');
  await page.keyboard.press('g');
  assert.equal(await page.getAttribute('#ghostRace','aria-pressed'),'true');
  assert.deepEqual(await paused(),snapshot);
  await page.click('#resume');
  await state('run');
  await page.waitForFunction(()=>qa.run.player.grounded);
  const slower=await finish(true,first.fall);
  assert.ok(slower.sawGhost && slower.hidden && slower.resumed);
  assert.ok(slower.splits.every(text=>text.includes('behind')));
  assert.deepEqual(await trails(),original);
  assert.equal((await saved()).best,best);

  await start('#again');
  await page.tap('#pauseBtn');
  await page.tap('#ghostSplits');
  await page.tap('#resume');
  await state('run');
  const faster=await finish(false);
  assert.equal(faster.sawGhost,false);
  assert.ok(faster.splits.slice(0,2).every(text=>text.includes('Even')));
  for(const i of [2,3]){
    const gain=(first.flags[i]-faster.flags[i]).toFixed(2);
    assert.ok(faster.splits[i].includes(gain+' s ahead'),faster.splits[i]);
  }
  assert.ok((await saved()).best<best);
  assert.notDeepEqual(await trails(),original);
  assert.equal((await saved()).ghostMode,'splits');

  await start('#again');
  await page.click('#pauseBtn');
  await page.click('#ghostOff');
  await page.click('#resume');
  await state('run');
  assert.deepEqual(await page.evaluate(async()=>{
    qa.run.advance(6,drive());
    await new Promise(requestAnimationFrame);
    return [qa.run.checkpoint,qa.runner.visible,document.getElementById('ghostSplit').hidden];
  }),[47,false,true]);
  await page.click('#pauseBtn');
  await page.click('#select');
  await resetAll(page);
  assert.deepEqual(await trails(),[]);
  await page.click('#settings');
  await page.click('#gameplayTab');
  await page.click('#ghostRace');
  await page.click('#accessibilityTab');
  await page.check('#motion');
  await page.click('#resume');
  // Reject just the larger replay write, leaving the usual save available.
  await page.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key.startsWith('kitewake.ghost.'))throw new DOMException('Full','QuotaExceededError');
      write.call(this,key,value);
    };
  });
  await start('#playStage');
  await finish(false);
  assert.equal(await page.getAttribute('#victory','data-animate'),null);
  assert.equal(await page.getAttribute('#victory','data-counting'),null);
  assert.equal(await page.textContent('#totalScore'),await page.evaluate(()=>qa.run.score.toLocaleString('en-US')));
  assert.deepEqual(await trails(),[]);
  assert.equal((await saved()).wardrobe.coins,81);
  assert.ok((await saved()).best>0);
  await start('#again');
  await page.keyboard.press('ArrowUp');
  await page.waitForFunction(()=>qa.ghost?.x>8);
  assert.deepEqual(await page.evaluate(()=>[qa.runner.visible,qa.tail.visible]),[true,false]);
  assert.deepEqual(errors,[]);
  console.log('Ghost recording, reload, scarf, pause, return, splits, replacement, reset and session fallback passed');
}finally{await browser.close();}
