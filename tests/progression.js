// Exercise the shipped HTML, the real menu handlers and the 120 Hz simulation.
// Route scripts supply buttons only. The sound device keeps its normal clock.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {checkAccess,resetAll,unlockAll} from './map-controls.js';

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
  ['haunt','Moonlit Manor',780,18,0,31],
  ['orbit','Starbound Station',975,23,25,40],
  ['ridge','Windmill Ridge',1100,25,8,59],
  ['lantern','Lantern Market',1175,27,41,39],
  ['reef','Coral Cathedral',1250,29,6,75],
  ['clock','Clockwork Spire',1350,31,14,28],
  ['dragon','Dragon Crown',1450,33,22,62],
  ['picnic','Little-Big Picnic',750,17,11,40],
];
const names=['',...courses.map(([,name])=>name)];
const routes=courses.map(([key])=>key?key+'-route':'route');
const recordKeys=courses.map(([key])=>key?key+'Best':'best');
const points=n=>n.toLocaleString('en-US');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try {
  const small={width:832,height:468};
  const page=await browser.newPage({viewport:small,reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error);});
  page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
  await page.addInitScript({content:`
    window.routes=[null,${routes.map(driver).join(',')}];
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
    let previous,buttons,analyser;
    const attempts=window.routes.map(()=>0);
    const events=[];
    window.__kitewakeTest={
      event(type){events.push(type);},
      input(run){
        if(previous!==run) {
          previous=run;
          events.length=0;
          // Take one intentional fall on the replay to check that a slower
          // finish doesn't replace any course's stored record.
          buttons=window.routes[run.stage.id]({splash:attempts[run.stage.id]++>0});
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
        window.qa={run,mode,audio,loops,analyser,events,renderer};
      }
    };
  });

  const state=async (id,mode)=>{
    await page.waitForFunction(([id,mode])=>window.qa?.mode===mode && qa.run.stage.id===id,
      [id,mode],{timeout:mode==='won'?(id>=11?210000:120000):30000});
    assert.equal(await page.getAttribute('body','data-stage'),String(id));
    assert.equal(await page.textContent('#stageName'),names[id]);
    for(let i=1;i<names.length;i++){
      const selector=i===1?'#start':'#start'+i;
      assert.equal(await page.getAttribute(selector,'aria-pressed'),String(id===i));
    }
  };
  const checkAudio=async id=>{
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
    if(id>=11) {
      const beds=[['breeze','sails'],['breeze','crickets','paper'],['bubbles','undertow'],
        ['gears','steam'],['breeze','wings'],['breeze','crickets','bees']][id-11];
      const markers=Array(courses[id-1][3]+1).fill(id===13?'pearl':id===14?'relay':'pennant');
      assert.deepEqual(result.beds.sort(),[...beds,...beds,...markers].sort());
      return;
    }
    assert.equal(result.beds.includes('surf'),id===1 || id===7);
    assert.equal(result.beds.includes('crickets'),id===2 || id===7 || id===9);
    assert.equal(result.beds.includes('leaves'),id===9);
    assert.equal(result.beds.includes('reactor'),id===10);
    assert.equal(result.beds.includes('shuttle'),id===10);
    assert.equal(result.beds.includes('traffic'),id===3);
    assert.equal(result.beds.includes('fizz'),id===8);
    assert.equal(result.beds.includes('confetti'),id===8);
    assert.equal(result.beds.includes('wind'),id===4);
    assert.equal(result.beds.includes('skate'),id===4);
    assert.equal(result.beds.includes('magma'),id===5);
    assert.equal(result.beds.includes('fumarole'),id===5);
    assert.equal(result.beds.includes('sandstorm'),id===6);
    assert.equal(result.beds.includes('breeze'),id!==4 && id!==10);
    assert.equal(result.beds.filter(b=>b==='pennant').length,[0,5,5,0,8,0,10,12,15,19,0][id]);
    assert.equal(result.beds.filter(b=>b==='relay').length,id===3?8:id===10?24:0);
  };
  const expected={times:routes.map(()=>null),scores:{}};
  const checkRecords=async()=>{
    const records=await page.evaluate(keys=>{
      const prefs=JSON.parse(localStorage.getItem('kitewake.1')||'{}');
      const times=keys.map(key=>prefs[key]??null);
      return {times,scores:prefs.highScores??{}};
    },recordKeys);
    assert.deepEqual(records,expected);
  };
  const finish=async (id,replay=false)=>{
    await state(id,'run');
    if(!replay)await checkAccess(page,id);
    await checkAudio(id);
    const live=await page.evaluate(()=>({
      value:document.getElementById('scoreValue').textContent,
      rings:qa.run.rings,kites:qa.run.kites
    }));
    assert.equal(live.value,points(100*live.rings+2500*live.kites));
    await state(id,'won');
    if(!replay && id<courses.length){
      // The next score should be loading while the completed stage still plays.
      assert.deepEqual(await page.evaluate(()=>[qa.audio.stage.id,qa.audio.decoded.has(qa.run.stage.id+1)]),[id,true]);
    }
    const score=await page.evaluate(()=>{
      const {rings,kites,falls,elapsed,score,timeBonus}=qa.run;
      const count=type=>qa.events.filter(e=>e===type).length;
      return {rings,kites,falls,elapsed,total:score,timeBonus,flags:count('flag'),
        boosts:count('boost'),lifts:count('bloom'),cracks:count('crack'),breaks:count('crumble')};
    });
    const [,,rings,flags,boosts,lifts]=courses[id-1];
    assert.equal(score.rings,rings);
    assert.equal(score.kites,3);
    assert.equal(score.falls,Number(replay));
    assert.equal(score.flags,flags);
    assert.equal(score.boosts,boosts);
    assert.equal(score.lifts,lifts);
    assert.equal(score.cracks,id===5?26+Number(replay):0);
    assert.equal(score.breaks,score.cracks);
    assert.ok(score.elapsed>0 && score.timeBonus>0);
    const coins=score.rings*100,kites=score.kites*2500;
    assert.equal(score.total,coins+kites+score.timeBonus);
    assert.equal(await page.textContent('#coinPoints'),'+'+points(coins));
    assert.equal(await page.textContent('#kitePoints'),'+'+points(kites));
    assert.equal(await page.textContent('#timePoints'),'+'+points(score.timeBonus));
    assert.equal(await page.textContent('#totalScore'),points(score.total));
    assert.ok((await page.textContent('#stageResult')).includes(names[id].toUpperCase()));
    assert.equal(await page.isVisible('#next'),id<names.length-1);
    if(id<names.length-1)assert.equal((await page.textContent('#next')).trim(),'Play Stage '+(id+1));
    assert.equal(await page.isVisible('#home'),true);
    assert.match(await page.textContent('#record'),replay?/Best \d+:/ : /New best!/);
    if(replay){
      assert.ok(score.elapsed>expected.times[id-1]);
      assert.ok(score.total<expected.scores[id]);
      assert.equal(await page.textContent('#highScore'),'High score  '+points(expected.scores[id]));
    } else {
      assert.equal(await page.textContent('#highScore'),'New high score!');
      expected.times[id-1]=score.elapsed;
      expected.scores[id]=score.total;
    }
    await checkRecords();
    console.log(names[id],score);
  };

  await page.goto(pathToFileURL('output/Kitewake.html').href,{timeout:90000});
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
  // Observe the rendered marker independently of the selected button and music.
  const opening=await page.evaluate(async()=>{
    const {renderer,audio}=qa,render=renderer.render;
    const goal=parseFloat(document.getElementById('start2').style.left);
    const crossing=window.crossing=[];
    renderer.render=function(scene,camera){
      render.call(this,scene,camera);
      const pip=scene.getObjectByName('Pip');
      const x=(1+pip.position.clone().project(camera).x)*innerWidth/2;
      const arrived=Math.abs(x-goal)<.1;
      crossing.push({x,music:audio.stage.id,arrived});
      if(arrived)renderer.render=render;
    };
    document.getElementById('home').click();
    await new Promise(requestAnimationFrame);
    return [qa.mode,qa.run.stage.id,qa.audio.stage.id];
  });
  assert.deepEqual(opening,['map',1,1]);
  await state(2,'map');
  await page.waitForFunction(()=>crossing.at(-1)?.arrived);
  const frames=await page.evaluate(()=>crossing);
  assert.equal(frames.find(f=>f.music===2).x,frames[0].x);
  assert.ok(frames.some(f=>f.music===2 && f.x>frames[0].x+1 && f.x<frames.at(-1).x-1));
  await checkAudio(2);
  await checkAccess(page,2);
  assert.equal(await page.locator('#choice button[data-fog]').count(),14);
  assert.equal(await page.getAttribute('#start2','data-fog'),null);
  await page.keyboard.press('ArrowRight');
  await state(2,'map');
  await page.click('#playStage');
  await finish(2);
  for(let id=3;id<names.length;id++){
    await page.click('#next');
    await finish(id);
  }
  assert.equal(new Set(expected.times).size,routes.length);
  await page.click('#home');
  await state(courses.length,'map');
  assert.equal(await page.textContent('#courseBest'),'Best score  '+points(expected.scores[courses.length]));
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
  for(let id=1;id<names.length;id++){
    await page.hover(id===1?'#start':'#start'+id);
    await state(id,'map');
    assert.equal(await page.textContent('#courseBest'),'Best score  '+points(expected.scores[id]));
  }
  for(let id=9;id<=courses.length;id++){
    await page.keyboard.press((id>10?'Shift+':'')+'Digit'+id%10);
    await state(id,'run');
    await checkAudio(id);
    await page.keyboard.press('Escape');
    await page.click('#select');
    await state(id,'map');
  }
  await checkRecords();
  assert.deepEqual(errors,[]);
  console.log('Stage switching, audio, progression and independent records passed');
} finally {await browser.close();}
