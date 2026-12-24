// Exercise the shipped HTML, the real menu handlers and the 120 Hz simulation.
// Route scripts supply buttons only. The sound device keeps its normal clock.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {islandKites} from '../game/collection.js';
import {checkAccess,mapPageFor,resetAll,showStagePage,unlockAll} from './map-controls.js';
import {drivers,countsFor} from './act-drivers.js';

const driver=name=>`(()=>{${readFileSync('tests/'+name+'.js','utf8')
  .replace('export function route','function route')};return route;})()`;
// Each row gives the course key, map label, coins, flags, boosts and lifts.
const courses=[
  ['', 'Bellwind Bay',81,4,0,0],
  ['hollow','Sporelight Hollow',162,4,0,5],
  ['neon','Neon Overdrive',200,7,4,6],
  ['frost','Frostbell Pass',250,7,0,8],
  ['cinder','Cinderfall Caldera',320,7,0,7],
  ['desert','Sunscar Sands',400,9,0,14],
  ['jungle','Canopy Falls',500,11,0,24],
  ['cake','Confetti Cake',625,14,14,26],
  ['haunt','Moonlit Manor'],
  ['orbit','Starbound Station'],
  ['ridge','Windmill Ridge'],
  ['lantern','Lantern Market'],
  ['reef','Coral Cathedral'],
  ['clock','Clockwork Spire'],
  ['dragon','Dragon Crown'],
  ['picnic','Little-Big Picnic'],
];
const names=['',...courses.map(([,name])=>name)];
const routes=courses.map(([key])=>key?key+'-route':'route');
const recordKeys=courses.map(([key])=>key?key+'Best':'best');
const points=n=>n.toLocaleString('en-US');
const timeText=seconds=>{
  const ticks=Math.round(seconds*100);
  return Math.floor(ticks/6000)+':'+((ticks%6000)/100).toFixed(2).padStart(5,'0');
};
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try {
  const small={width:832,height:468};
  const page=await browser.newPage({viewport:small,reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error);});
  page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
  await page.addInitScript({content:`
    ${drivers}
    window.routes=[null,${routes.slice(0,8).map(driver).join(',')}];
  `});
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    // A large offline document can still be loading when the first frames
    // play. Leave the movie in real time until the test skips it.
    let start;
    window.requestAnimationFrame=callback=>raf(t=>{
      if(document.body?.dataset.mode==='map')start??=t;
      callback(start===undefined?t:start+(t-start)*8);
    });
    const loops=new Set();
    let previous,buttons,analyser,jingle;
    const events=[];
    window.__kitewakeTest={
      event(type){
        events.push(type);
        if(type==='win'){
          const {audio}=window.qa;
          const cue=audio.victory;
          jingle=cue && cue.source.buffer===audio.jingles && !cue.source.loop ? cue.offset : null;
        }
      },
      input(run){
        if(previous!==run) {
          previous=run;
          jingle=null;
          events.length=0;
          // Take one intentional fall on the replay to check that a slower
          // finish doesn't replace any course's stored record.
          const {id,act}=run.stage;
          const key=id+'-'+act;
          const options={splash:sessionStorage.getItem(key)==='played'};
          sessionStorage.setItem(key,'played');
          buttons=act?window.actRoute(run.stage,options):window.routes[id](options);
        }
        return buttons(run);
      },
      frame(run,mode,audio,{renderer}){
        if(audio.ctx && !analyser) {
          analyser=audio.ctx.createAnalyser();
          audio.limiter.connect(analyser);
        }
        for(const {source} of [...audio.stems,...audio.emitters]) {
          if(loops.has(source))continue;
          loops.add(source);
          source.addEventListener('ended',()=>loops.delete(source),{once:true});
        }
        if(mode==='won' && window.qa?.mode!=='won'){
          const panel=document.getElementById('victory');
          window.openingTally={
            score:Number(document.getElementById('totalScore').textContent.replaceAll(',','')),
            animations:panel.getAnimations({subtree:true}).map(a=>a.animationName),
          };
        }
        window.qa={run,mode,audio,loops,analyser,events,renderer,jingle};
        // Optional fast pass still simulates every input, pickup and hazard.
        if(mode==='run' && window.fastRun===run)run.advance(2,window.__kitewakeTest.input);
      }
    };
  });

  const state=async (id,mode)=>{
    await page.waitForFunction(([id,mode])=>window.qa?.mode===mode && qa.run.stage.id===id,
      [id,mode],{timeout:mode==='won'||mode==='ending'?(id>=11?210000:120000):30000});
    assert.equal(await page.isVisible('#acts'),false);
    if(mode==='map' && id>=9)assert.equal(await page.isVisible('#courseBest'),false);
    assert.equal(await page.getAttribute('body','data-stage'),String(id));
    assert.equal(await page.textContent('#stageName'),names[id]);
    if(mode==='map'){
      assert.equal(await page.getAttribute('#mapPage'+mapPageFor(id),'aria-pressed'),'true');
      assert.ok(await page.isVisible(id===1?'#start':'#start'+id));
    }
    for(let i=1;i<names.length;i++){
      const selector=i===1?'#start':'#start'+i;
      assert.equal(await page.getAttribute(selector,'aria-pressed'),String(id===i));
    }
  };
  const checkAudio=async (id,act=1)=>{
    await page.waitForFunction(id=>{
      const {audio,loops,analyser}=qa;
      if(audio.stage.id!==id || !audio.musicReady || audio.ctx.state!=='running')return false;
      const active=[...audio.stems,...audio.emitters];
      if(loops.size!==active.length || !active.every(({source})=>loops.has(source)))return false;
      const pcm=new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(pcm);
      return pcm.some(v=>Math.abs(v)>.001);
    },id,{timeout:30000});
    const result=await page.evaluate(async()=>{
      const {audio}=qa;
      const tracks=await audio.decoded.get(audio.stage.id);
      return {
        pair:audio.stems.map(({source},i)=>source.loop && source.buffer===tracks[i]),
        beds:audio.emitters.map(e=>e.name),
      };
    });
    assert.deepEqual(result.pair,[true,true]);
    if(id>=9) {
      const beds=[['breeze','crickets','leaves'],['reactor','shuttle'],['breeze','sails'],
        ['breeze','crickets','paper'],['bubbles','undertow'],['gears','steam'],
        ['breeze','wings'],['breeze','crickets','bees']][id-9];
      const {flags}=countsFor(id,act);
      const markers=Array(flags+1).fill(id===13?'pearl':id===10 || id===14?'relay':'pennant');
      assert.deepEqual(result.beds.sort(),[...beds,...beds,...markers].sort());
      return;
    }
    assert.equal(result.beds.includes('surf'),id===1 || id===7);
    assert.equal(result.beds.includes('crickets'),id===2 || id===7);
    assert.equal(result.beds.includes('traffic'),id===3);
    assert.equal(result.beds.includes('fizz'),id===8);
    assert.equal(result.beds.includes('confetti'),id===8);
    assert.equal(result.beds.includes('wind'),id===4);
    assert.equal(result.beds.includes('skate'),id===4);
    assert.equal(result.beds.includes('magma'),id===5);
    assert.equal(result.beds.includes('fumarole'),id===5);
    assert.equal(result.beds.includes('sandstorm'),id===6);
    assert.equal(result.beds.includes('breeze'),id!==4);
    assert.equal(result.beds.filter(b=>b==='pennant').length,[0,5,5,0,8,0,10,12,15][id]);
    assert.equal(result.beds.filter(b=>b==='relay').length,id===3?8:0);
  };
  const expected={times:routes.map(()=>null),scores:{},acts:{},wallet:0};
  const allKites=courses.flatMap((_,i)=>islandKites(i+1));
  assert.equal(new Set(allKites).size,72);
  const checkPicker=async (id,mode='map')=>{
    await page.waitForSelector('dialog#acts[open]',{timeout:3000});
    assert.equal(await page.getAttribute('body','data-mode'),mode);
    const focus=expected.acts[id+'-2']?'act1':'act2';
    assert.equal(await page.evaluate(()=>document.activeElement.id),focus);
    for(const n of [1,2]){
      // Picnic's first act retains its original stage record.
      const best=id===16 && n===1
        ? {time:expected.times[id-1],score:expected.scores[id]}
        : expected.acts[id+'-'+n];
      const button=page.locator('#act'+n);
      assert.equal((await button.getAttribute('data-cleared'))!==null,!!best?.time);
      assert.equal(await button.locator('.bestTime').textContent(),best?.time?timeText(best.time):'—');
      assert.equal(await button.locator('.bestScore').textContent(),best?.score?points(best.score):'—');
    }
  };
  const checkRecords=async()=>{
    const records=await page.evaluate(keys=>{
      const prefs=JSON.parse(localStorage.getItem('kitewake.1')||'{}');
      const times=keys.map(key=>prefs[key]??null);
      return {times,scores:prefs.highScores??{},acts:prefs.acts??{},wallet:prefs.wardrobe?.coins??0};
    },recordKeys);
    assert.deepEqual(records,expected);
  };
  const finish=async (id,replay=false,act=1)=>{
    await state(id,'run');
    if(id>=9)assert.equal(await page.getAttribute('body','data-act'),String(act));
    if(!replay)await checkAccess(page,id);
    await checkAudio(id,act);
    const live=await page.evaluate(()=>({
      value:document.getElementById('scoreValue').textContent,
      rings:qa.run.rings,kites:qa.run.kites
    }));
    assert.equal(live.value,points(100*live.rings+2500*live.kites));
    if(process.argv.includes('--fast'))await page.evaluate(()=>{window.fastRun=qa.run;});
    if(id===16 && act===2){
      await state(id,'ending');
      await page.keyboard.press('Escape');
      await state(id,'summary');
      assert.equal(await page.textContent('#allKites'),'72 / 72');
      assert.equal(await page.textContent('#watchAgain'),'Replay extended ending');
      assert.equal(await page.textContent('#bestTotals tbody tr:first-child td'),'24 / 24');
      assert.equal(await page.isVisible('#timeNote'),false);
      assert.equal(await page.textContent('#endingReward'),'Cheats unlocked');
      await page.click('#showResults');
    }
    await state(id,'won');
    assert.equal(await page.evaluate(()=>qa.jingle),(id-1)*3.8,'Completion jingle for '+names[id]);
    const first=id>=9 && act===1;
    if(!replay && !first && id<courses.length){
      // The next score should be loading while the completed stage still plays.
      assert.deepEqual(await page.evaluate(()=>[qa.audio.stage.id,qa.audio.decoded.has(qa.run.stage.id+1)]),[id,true]);
    }
    const score=await page.evaluate(()=>{
      const {rings,kites,falls,elapsed,score,timeBonus}=qa.run;
      const count=type=>qa.events.filter(e=>e===type).length;
      return {rings,kites,falls,elapsed,total:score,timeBonus,flags:count('flag'),
        boosts:count('boost'),lifts:count('bloom'),cracks:count('crack'),breaks:count('crumble')};
    });
    let [,,rings,flags,boosts,lifts]=courses[id-1];
    if(id>=9){
      ({coins:rings,flags,boost:boosts,bloom:lifts}=countsFor(id,act));
      assert.equal(await page.textContent('#clearTitle'),'Act '+act+' clear!');
    }
    assert.equal(score.rings,rings);
    expected.wallet+=rings;
    assert.equal(await page.textContent('#deposit'),'+'+points(rings));
    assert.equal(score.kites,3);
    // Full traversal must award each of the 72 designs exactly once, even
    // through reloads, page crossings, act switches and slower replays.
    const collection=await page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')).collectedKites);
    const earned=id<=8?id:8+(id-9)*2+act;
    assert.deepEqual(collection,replay?allKites:allKites.slice(0,3*earned));
    assert.equal(score.falls,Number(replay));
    assert.equal(score.flags,flags);
    assert.equal(score.boosts,boosts);
    assert.equal(score.lifts,lifts);
    assert.equal(score.cracks,id===5?26+Number(replay):0);
    assert.equal(score.breaks,score.cracks);
    assert.ok(score.elapsed>0 && score.timeBonus>0);
    const coins=score.rings*100,kites=score.kites*2500;
    assert.equal(score.total,coins+kites+score.timeBonus);
    const opening=await page.evaluate(()=>window.openingTally);
    assert.ok(opening.score>=0 && opening.score<score.total);
    assert.ok(opening.animations.includes('rewardPop'));
    assert.equal(opening.animations.filter(name=>name==='recordStamp').length,replay?0:2);
    await page.waitForSelector('#victory:not([data-counting])');
    assert.equal(await page.textContent('#coinPoints'),'+'+points(coins));
    assert.equal(await page.textContent('#kitePoints'),'+'+points(kites));
    assert.equal(await page.textContent('#timePoints'),'+'+points(score.timeBonus));
    assert.equal(await page.textContent('#totalScore'),points(score.total));
    assert.ok((await page.textContent('#stageResult')).includes(names[id].toUpperCase()));
    assert.equal(await page.isVisible('#next'),first || id<names.length-1);
    if(first || id<names.length-1)
      assert.equal((await page.textContent('#next')).trim(),first?'Play Act 2':'Play Stage '+(id+1));
    assert.equal(await page.isVisible('#home'),true);
    assert.match(await page.textContent('#record'),replay?/Best \d+:/ : /New best!/);
    const key=id>=9 && !(id===16 && act===1)?id+'-'+act:null;
    if(replay){
      const best=key?expected.acts[key]:{time:expected.times[id-1],score:expected.scores[id]};
      assert.ok(score.elapsed>best.time);
      assert.ok(score.total<best.score);
      assert.equal(await page.textContent('#highScore'),'High score  '+points(best.score));
    } else {
      assert.equal(await page.textContent('#highScore'),'New high score!');
      if(key)expected.acts[key]={time:score.elapsed,score:score.total};
      else {
        expected.times[id-1]=score.elapsed;
        expected.scores[id]=score.total;
      }
    }
    await checkRecords();
    console.log(names[id],id>=9?'Act '+act:'',score);
  };

  await page.goto(pathToFileURL('output/Kitewake.html').href+'?debug=1',{timeout:90000});
  await state(1,'intro');
  await page.keyboard.press('Enter');
  await state(1,'title');
  await page.keyboard.press('Enter');
  await state(1,'map');
  await page.evaluate(()=>document.fonts.ready);
  await checkAccess(page,1);
  await unlockAll(page);
  // Switch while decoding, visit every score and check the last selector clamps.
  await page.keyboard.press('Escape');
  await state(1,'settings');
  await page.keyboard.press('Escape');
  for(let i=0;i<9;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');
  for(let id=2;id<names.length;id++) {
    await state(id,'map');
    await checkAudio(id);
    await page.keyboard.press('ArrowRight');
  }
  await state(names.length-1,'map');
  for(let id=names.length-2;id>=2;id--) {
    await page.keyboard.press('ArrowLeft');
    await state(id,'map');
  }
  for(let i=0;i<9;i++)await page.keyboard.press(i%2?'ArrowRight':'ArrowLeft');
  await state(1,'map');
  await checkAudio(1);
  await checkRecords();

  // Clear the override before running the entire route from the first bell.
  await resetAll(page);
  await page.click('#playStage');
  await finish(1);
  await page.setViewportSize({width:1280,height:720});
  await page.screenshot({path:'output/next.png'});
  await page.setViewportSize(small);
  await page.keyboard.press('3');
  assert.equal(await page.getAttribute('body','data-mode'),'won');
  // Watch Pip land on the selected island even if the map has to turn a page.
  const returnToMap=async (id,final=false)=>{
    const opening=await page.evaluate(async ([id,final])=>{
      const {renderer,audio}=qa,render=renderer.render;
      const target=document.getElementById('start'+id);
      const crossing=window.crossing=[];
      renderer.render=function(scene,camera){
        render.call(this,scene,camera);
        const pip=scene.getObjectByName('Pip');
        const storm=scene.getObjectByName('Storm').visible;
        const x=(1+pip.position.clone().project(camera).x)*innerWidth/2;
        const {left,width}=target.getBoundingClientRect();
        const onIsland=width>0 && Math.abs(x-left-width/2)<.1 && Math.abs(x-parseFloat(target.style.left))<.1;
        const arrived=audio.stage.id===id && onIsland && (!final || !storm);
        crossing.push({x,music:audio.stage.id,storm,camera:camera.position.x,arrived});
        if(arrived)renderer.render=render;
      };
      document.getElementById('home').click();
      await new Promise(requestAnimationFrame);
      return [qa.mode,qa.run.stage.id,qa.audio.stage.id];
    },[id,final]);
    await page.waitForFunction(()=>crossing.at(-1)?.arrived);
    await state(id,'map');
    await checkAudio(id);
    await checkAccess(page,id);
    const frames=await page.evaluate(()=>crossing);
    if(id===2){
      assert.deepEqual(opening,['map',1,1]);
      assert.ok(frames.at(-1).storm,'Unlocking Stage 2 should leave the storm over the remaining islands');
      assert.equal(frames.find(f=>f.music===2).x,frames[0].x);
      const [left,right]=[frames[0].x,frames.at(-1).x].sort((a,b)=>a-b);
      assert.ok(frames.some(f=>f.music===2 && f.x>left+1 && f.x<right-1));
    } else if(id===7 || id===13){
      assert.deepEqual(opening,['map',id-1,id-1]);
      const clear=frames.findIndex(f=>!f.storm);
      assert.ok(clear>0,'The original page must visibly clear');
      assert.ok(frames.slice(0,clear+1).every(f=>f.camera===frames[0].camera && Math.abs(f.x-frames[0].x)<.1),
        'The camera and Pip should wait until the storm has lifted');
      assert.ok(frames.at(-1).camera>frames[0].camera && frames.at(-1).storm,'The next page should still have a storm');
    } else if(id===12){
      assert.ok(frames.at(-1).storm,'Lantern Market Act 1 must leave the second page storm in place');
    } else if(id===16){
      assert.equal(frames.at(-1).storm,!final,'Only the last bell of Picnic clears the last storm');
      if(final)assert.ok(frames.every(f=>!f.storm),'The storm must not reappear after the ending');
    }
  };
  await returnToMap(2);
  assert.equal(await page.locator('#choice button[data-fog]').count(),14);
  assert.equal(await page.getAttribute('#start2','data-fog'),null);
  await page.keyboard.press('ArrowRight');
  await state(2,'map');
  await page.click('#playStage');
  await finish(2);
  for(let id=3;id<names.length;id++){
    if(id===7 || id===13){
      // Cross both page boundaries without choosing a range manually.
      await returnToMap(id);
      await page.click('#playStage');
    } else await page.click('#next');
    await finish(id);
    if(id<9)continue;
    if(id===13){
      // The results screen stays in place when a shortcut is cancelled.
      await page.keyboard.press('Shift+Digit3');
      await checkPicker(id,'won');
      await page.keyboard.press('Escape');
      await state(id,'won');
      await page.click('#home');
      await state(id,'map');
      await checkAccess(page,id);
      // Enter opens the menu without also clicking the newly focused act.
      await page.keyboard.press('Enter');
      await checkPicker(id);
      await page.keyboard.press('Escape');
      await state(id,'map');
      await page.keyboard.press('Space');
      await checkPicker(id);
      await page.click('#cancelActs');
      await state(id,'map');
      await page.reload({timeout:90000});
      await page.click('#startGame');
      await showStagePage(page,id);
      await page.hover('#start13');
      await state(id,'map');
      await page.click('#start13');
      await checkPicker(id);
      await page.keyboard.press('ArrowUp');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'act1');
      await page.keyboard.press('ArrowDown');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'act2');
      await page.keyboard.press('Space');
    } else if(id===12 || id===16){
      await returnToMap(id);
      await page.click('#playStage');
      await checkPicker(id);
      await page.click('#act2');
    } else if(id===14)await page.keyboard.press('Enter');
    else await page.click('#next');
    await finish(id,false,2);
  }
  assert.equal(expected.times.filter(Boolean).length+Object.keys(expected.acts).length,24);
  await returnToMap(16,true);
  assert.equal(await page.textContent('#mapRibbon'),'KITE FESTIVAL');
  assert.equal(await page.textContent('#collectionCount'),'72 / 72');
  assert.equal(await page.getAttribute('#start16','data-kites'),'55 56 57 58 59 60');
  await page.click('#playStage');
  await checkPicker(16);
  await page.click('#act2');
  await finish(16,true,2);
  // Replay and restart keep the chosen act without asking again.
  for(const button of ['#again','#restart']){
    await page.click(button);
    await state(16,'run');
    assert.equal(await page.getAttribute('body','data-act'),'2');
    await page.keyboard.press('Escape');
    await state(16,'paused');
  }
  await page.click('#select');
  await state(16,'map');
  await showStagePage(page,1);
  await page.click('#start');
  await finish(1,true);
  await page.click('#home');
  await state(1,'map');
  await checkAudio(1);
  await page.reload({timeout:90000});
  await state(1,'title');
  await page.click('#startGame');
  await state(1,'map');
  await checkRecords();
  await checkAccess(page,16);
  assert.equal(await page.locator('#choice button[data-fog]').count(),0);
  assert.equal(await page.textContent('#mapRibbon'),'KITE FESTIVAL');
  assert.deepEqual(await page.locator('#choice button').evaluateAll(buttons=>
    buttons.flatMap(b=>b.dataset.kites.split(' ').map(Number))),allKites);
  for(let id=1;id<names.length;id++){
    await showStagePage(page,id);
    await page.hover(id===1?'#start':'#start'+id);
    await state(id,'map');
    if(id>=9){
      await page.click('#playStage');
      await checkPicker(id);
      await page.keyboard.press('Escape');
      await state(id,'map');
    } else assert.equal(await page.textContent('#courseBest'),'Best score  '+points(expected.scores[id]));
  }
  for(let id=9;id<=courses.length;id++){
    await page.keyboard.press((id>10?'Shift+':'')+'Digit'+id%10);
    await checkPicker(id);
    await page.keyboard.press('Enter');
    await state(id,'run');
    assert.equal(await page.getAttribute('body','data-act'),'1');
    await checkAudio(id);
    await page.keyboard.press('Escape');
    await page.click('#select');
    await state(id,'map');
  }
  await checkRecords();
  assert.deepEqual(errors,[]);
  console.log('Stage switching, audio, progression and independent records passed');
} finally {await browser.close();}
