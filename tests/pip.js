// Listen at the shipped game's limiter with only the Voice slider up.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {openMap,unlockAll} from './map-controls.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:1152,height:648}});
  page.setDefaultTimeout(8500);
  // The entire offline bank loads before the dialogue test can start.
  // Keep the shorter cue deadlines independent of document load time.
  page.setDefaultNavigationTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    localStorage.setItem('kitewake.1',JSON.stringify({audio:{score:0,effects:0,ambience:0}}));
    const q=window.qa={turns:[],gaps:[],afterResume:0};
    const pcm=new Float32Array(1024);
    window.__kitewakeTest={frame(run,mode,audio){
      Object.assign(q,{run,mode,audio});
      if(!audio.ctx)return;
      if(!q.analyser){
        q.analyser=audio.ctx.createAnalyser();
        q.analyser.fftSize=pcm.length;
        audio.limiter.connect(q.analyser);
      }
      const {active,reply}=audio.dispatch;
      const now=audio.ctx.currentTime;
      q.analyser.getFloatTimeDomainData(pcm);
      const audible=pcm.some(v=>Math.abs(v)>.01);
      if(q.resumeTime && now>q.resumeTime+.12 && audible)q.afterResume++;
      const text=document.getElementById('subtitle').textContent;
      if(!active && reply && !text)q.gaps[q.turns.length-1]=true;
      if(active && active!==q.previous){
        const turn={cue:active.cue,line:active.text,start:now,heard:false,
          label:document.getElementById('speaker').textContent,caption:text};
        q.turns.push(turn);
        active.src.addEventListener('ended',()=>{turn.end=audio.ctx.currentTime;},{once:true});
      }
      q.previous=active;
      if(active && audible)q.turns.at(-1).heard=true;
    }};
  });
  const start=async (id,roll=0)=>{
    // A new document gets an independent opening even after the retry test.
    await page.goto(pathToFileURL('output/Kitewake.html').href+'?debug=1');
    await openMap(page);
    if(id>1)await unlockAll(page);
    // Control only the final turn. The real mixer still selects the lines.
    await page.evaluate(roll=>{
      const d=qa.audio.dispatch;
      const plan=d.planComeback.bind(d);
      d.planComeback=clip=>plan(clip,roll);
    },roll);
    await page.keyboard.press(String(id));
    await page.waitForFunction(()=>qa.turns[0]?.heard);
  };
  const pip=()=>page.waitForFunction(()=>qa.audio.dispatch.active?.cue==='pip' && qa.turns[1]?.heard);
  const silent=async()=>{
    await page.waitForFunction(()=>!qa.audio.dispatch.active && !qa.audio.dispatch.reply &&
      qa.audio.bed.gain.value>.99);
    assert.equal(await page.textContent('#subtitle'),'');
  };

  for(const comeback of [false,true]){
    await start(2,comeback?0:.99);
    await pip();
    assert.ok(await page.isVisible('#speaker') && await page.isVisible('#subtitle'));
    if(comeback){
      await page.waitForFunction(()=>qa.audio.dispatch.active?.cue==='comeback' && qa.turns[2]?.heard);
      assert.ok(await page.isVisible('#speaker') && await page.isVisible('#subtitle'));
      await page.screenshot({path:'output/comeback-caption.png'});
    }else await page.screenshot({path:'output/pip-caption.png'});
    await silent();
    const {turns,gaps}=await page.evaluate(()=>({turns:qa.turns,gaps:qa.gaps}));
    assert.deepEqual(turns.map(t=>t.label),comeback?['Gale','Pip','Gale']:['Gale','Pip']);
    assert.deepEqual(turns.map(t=>t.cue),comeback?['hollow','pip','comeback']:['hollow','pip']);
    for(const [i,turn] of turns.entries()){
      assert.ok(turn.heard && turn.line && turn.end>turn.start);
      assert.equal(turn.caption,turn.line);
      if(!i)continue;
      const pause=turn.start-turns[i-1].end;
      assert.ok(gaps[i-1] && pause>.1 && pause<.9,'Expected a short quiet beat between speakers');
    }
  }

  // Pause during the beat itself. Resuming must not play an orphaned retort.
  for(const count of [1,2]){
    await start(1);
    await page.waitForFunction(count=>qa.gaps[count-1] && !qa.audio.dispatch.active &&
      qa.audio.dispatch.reply && (count===1 || qa.audio.dispatch.reply.cue==='comeback'),count);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>qa.mode==='paused');
    await silent();
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>qa.mode==='run');
    await page.evaluate(()=>{qa.resumeTime=qa.audio.ctx.currentTime;});
    await page.waitForFunction(()=>qa.audio.ctx.currentTime>qa.resumeTime+1.25);
    assert.deepEqual(await page.evaluate(()=>[qa.turns.length,qa.afterResume]),[count,0]);
  }

  for(const key of ['r','m']){
    await start(key==='r'?2:1);
    await pip();
    await page.evaluate(()=>{qa.before=qa.run;});
    await page.keyboard.press(key);
    if(key==='r'){
      await page.waitForFunction(()=>!qa.audio.dispatch.active && !qa.audio.dispatch.reply &&
        qa.run!==qa.before,null,{timeout:400});
    }else{
      await page.waitForFunction(()=>qa.audio.config.muted && qa.audio.master.gain.value<.001);
      assert.equal(await page.textContent('#speaker'),'Pip');
      assert.equal(await page.textContent('#subtitle'),await page.evaluate(()=>qa.turns[1].line));
    }
    await silent();
  }
  assert.deepEqual(errors,[]);
  console.log('Two- and three-turn exchanges, voice output, captions and interruption checks passed');
} finally {await browser.close();}
