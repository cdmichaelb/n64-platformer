// Exercise the shipped HTML, the real menu handlers and the 120 Hz simulation.
// Route scripts supply buttons only. The sound device keeps its normal clock.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const driver=name=>`(()=>{${readFileSync('tests/'+name+'.js','utf8')
  .replace('export function route','function route')};return route;})()`;
const names=['','Bellwind Bay','Sporelight Hollow','Neon Overdrive','Frostbell Pass','Cinderfall Caldera','Sunscar Sands'];
const routes=['route','hollow-route','neon-route','frost-route','cinder-route','desert-route'];
const points=n=>n.toLocaleString('en-US');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try {
  const small={width:832,height:468};
  const page=await browser.newPage({viewport:small});
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error);});
  page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
  await page.addInitScript({content:`
    window.routes=[null,${routes.map(driver).join(',')}];
  `});
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=callback=>raf(t=>callback(t*8));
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
      frame(run,mode,audio){
        if(audio.ctx && !analyser) {
          analyser=audio.ctx.createAnalyser();
          audio.limiter.connect(analyser);
        }
        for(const {source} of [...audio.stems,...audio.emitters]) {
          if(loops.has(source))continue;
          loops.add(source);
          source.addEventListener('ended',()=>loops.delete(source),{once:true});
        }
        window.qa={run,mode,audio,loops,analyser,events};
      }
    };
  });

  const state=async (id,mode)=>{
    await page.waitForFunction(([id,mode])=>window.qa?.mode===mode && qa.run.stage.id===id,
      [id,mode],{timeout:mode==='won'?90000:10000});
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
    },id,{timeout:10000});
    const result=await page.evaluate(async()=>{
      const {audio}=qa;
      const tracks=await audio.decoded.get(audio.stage.id);
      return {
        pair:audio.stems.map(({source},i)=>source.loop && source.buffer===tracks[i]),
        beds:audio.emitters.map(e=>e.name),
      };
    });
    assert.deepEqual(result.pair,[true,true]);
    assert.equal(result.beds.includes('surf'),id===1);
    assert.equal(result.beds.includes('crickets'),id===2);
    assert.equal(result.beds.includes('traffic'),id===3);
    assert.equal(result.beds.includes('wind'),id===4);
    assert.equal(result.beds.includes('skate'),id===4);
    assert.equal(result.beds.includes('magma'),id===5);
    assert.equal(result.beds.includes('fumarole'),id===5);
    assert.equal(result.beds.includes('sandstorm'),id===6);
    assert.equal(result.beds.includes('breeze'),id!==4);
    assert.equal(result.beds.filter(b=>b==='pennant').length,[0,5,5,0,8,0,10][id]);
    assert.equal(result.beds.filter(b=>b==='relay').length,id===3?8:0);
  };
  const expected={times:routes.map(()=>null),scores:{}};
  const checkRecords=async()=>{
    const records=await page.evaluate(()=>{
      const prefs=JSON.parse(localStorage.getItem('kitewake.1')||'{}');
      const times=['best','hollowBest','neonBest','frostBest','cinderBest','desertBest'].map(key=>prefs[key]??null);
      return {times,scores:prefs.highScores??{}};
    });
    assert.deepEqual(records,expected);
  };
  const finish=async (id,replay=false)=>{
    await state(id,'run');
    await checkAudio(id);
    const live=await page.evaluate(()=>({
      value:document.getElementById('scoreValue').textContent,
      rings:qa.run.rings,kites:qa.run.kites
    }));
    assert.equal(live.value,points(100*live.rings+2500*live.kites));
    await state(id,'won');
    const score=await page.evaluate(()=>{
      const {rings,kites,falls,elapsed,score,timeBonus}=qa.run;
      const count=type=>qa.events.filter(e=>e===type).length;
      return {rings,kites,falls,elapsed,total:score,timeBonus,flags:count('flag'),
        boosts:count('boost'),lifts:count('bloom'),cracks:count('crack'),breaks:count('crumble')};
    });
    assert.equal(score.rings,[0,81,162,200,250,320,400][id]);
    assert.equal(score.kites,3);
    assert.equal(score.falls,Number(replay));
    assert.equal(score.flags,id===6?9:id>=3?7:4);
    assert.equal(score.boosts,id===3?4:0);
    assert.equal(score.lifts,[0,0,5,6,8,7,14][id]);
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

  await page.goto(pathToFileURL('output/Kitewake.html').href);
  await state(1,'title');
  await page.evaluate(()=>document.fonts.ready);
  // Switch while decoding, visit every score and check the last selector clamps.
  await page.keyboard.press('Escape');
  await state(1,'settings');
  await page.keyboard.press('Escape');
  for(let i=0;i<9;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');
  await state(2,'title');
  await checkAudio(2);
  await page.keyboard.press('ArrowRight');
  await state(3,'title');
  await checkAudio(3);
  await page.keyboard.press('ArrowRight');
  await state(4,'title');
  await checkAudio(4);
  await page.keyboard.press('ArrowRight');
  await state(5,'title');
  await checkAudio(5);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await state(6,'title');
  await checkAudio(6);
  await page.keyboard.press('ArrowLeft');
  await state(5,'title');
  await page.keyboard.press('ArrowLeft');
  await state(4,'title');
  await page.keyboard.press('ArrowLeft');
  await state(3,'title');
  await page.keyboard.press('ArrowLeft');
  await state(2,'title');
  for(let i=0;i<9;i++)await page.keyboard.press(i%2?'ArrowRight':'ArrowLeft');
  await state(1,'title');
  await checkAudio(1);
  await checkRecords();

  await page.keyboard.press('Space');
  await finish(1);
  await page.setViewportSize({width:1280,height:720});
  await page.screenshot({path:'output/next.png'});
  await page.setViewportSize(small);
  for(let id=2;id<names.length;id++){
    await page.click('#next');
    await finish(id);
  }
  assert.equal(new Set(expected.times).size,routes.length);
  await page.click('#home');
  await state(6,'title');
  assert.equal(await page.textContent('#courseBest'),'Best score  '+points(expected.scores[6]));
  await page.click('#start');
  await finish(1,true);
  await page.reload();
  await state(1,'title');
  await checkRecords();
  for(let id=1;id<names.length;id++){
    await page.hover(id===1?'#start':'#start'+id);
    await state(id,'title');
    assert.equal(await page.textContent('#courseBest'),'Best score  '+points(expected.scores[id]));
  }
  await page.keyboard.press('Digit6');
  await state(6,'run');
  await checkAudio(6);
  await checkRecords();
  assert.deepEqual(errors,[]);
  console.log('Stage switching, audio, progression and independent records passed');
} finally {await browser.close();}
