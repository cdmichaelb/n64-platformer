import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {checkAccess,resetAll,showStagePage,unlockAll} from './map-controls.js';

async function checkTitle(page) {
  await page.waitForFunction(()=>document.body.dataset.mode==='title');
  assert.equal(await page.isVisible('#skipIntro'),false);
  assert.equal(await page.isVisible('#choice'),false);
  assert.equal(await page.isVisible('#mapPages'),false);
  assert.equal(await page.isVisible('#debugToggle'),false);
  for(const id of ['startGame','titleExtras','titleSettings','titleCredits','quitGame']){
    await page.locator('#'+id).click({trial:true,timeout:4000});
  }
}

// Check actual hit targets after layout and rotation, including any overlaid UI.
async function checkMap(page,selected) {
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  assert.equal(await page.getAttribute('body','data-mode'),'map');
  const id=selected==='start'?1:Number(selected.slice(5));
  assert.equal(await page.getAttribute('body','data-stage'),String(id));
  const current=Math.ceil(id/6);
  assert.equal(await page.getAttribute('#mapPage'+current,'aria-pressed'),'true');
  const offPage=await page.locator('#choice button[hidden]').evaluateAll(buttons=>
    buttons.filter(b=>b.getClientRects().length).map(b=>b.id));
  assert.deepEqual(offPage,[],'Off-page islands must have no hit area');
  const markers=await page.locator('#choice button:not([hidden])').evaluateAll(buttons=>buttons.map(b=>{
    const {left,top,width,height}=b.getBoundingClientRect();
    const x=left+width/2,y=top+height/2;
    const label=b.querySelector('.islandLabel').getBoundingClientRect();
    const reachable=b.disabled || (label.left>=0 && label.top>=0 && label.right<=innerWidth && label.bottom<=innerHeight &&
      b.contains(document.elementFromPoint(x,y)) &&
      [.1,.5,.9].every(u=>b.contains(document.elementFromPoint(label.x+u*label.width,label.y+label.height/2))));
    return {id:b.id,x,y,reachable};
  }));
  const first=6*(current-1)+1;
  const expected=Array.from({length:current===3?4:6},(_,i)=>first+i);
  assert.deepEqual(markers.map(m=>m.id),expected.map(n=>n===1?'start':'start'+n));
  assert.equal(await page.locator('#choice [aria-pressed=true]').getAttribute('id'),selected);
  for(const m of markers)assert.ok(m.reachable,'Blocked or clipped world map target: '+m.id);
  for(const axis of ['x','y']) {
    const positions=markers.map(m=>m[axis]);
    assert.ok(Math.max(...positions)-Math.min(...positions)>24,'Map needs distinct '+axis+' positions');
  }
  // The chain bends back on one axis even when a phone rotates.
  assert.ok(['x','y'].some(axis=>{
    const steps=markers.slice(1).map((m,i)=>m[axis]-markers[i][axis]);
    return Math.min(...steps)<-1 && Math.max(...steps)>1;
  }),'Map needs a zigzag route');
  const blocked=await page.locator('#mapPages > button').evaluateAll(buttons=>buttons.filter(b=>{
    const {left,top,width,height,right,bottom}=b.getBoundingClientRect();
    return !width || !height || left<0 || top<0 || right>innerWidth || bottom>innerHeight ||
      (!b.disabled && !b.contains(document.elementFromPoint(left+width/2,top+height/2)));
  }).map(b=>b.id));
  assert.deepEqual(blocked,[],'Blocked or clipped page controls');
  assert.ok(await page.isVisible('#stageName'));
}

async function checkIdleTimer(page) {
  await page.waitForFunction(()=>document.body.dataset.mode==='run');
  // Let the game sample input and repaint the HUD across multiple frames.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await page.evaluate(()=>(window.game?.run??window.run).elapsed),0);
  assert.equal(await page.textContent('#time'),'0:00.00');
}

async function checkActPicker(page,preferred) {
  await page.waitForFunction(()=>document.querySelector('#acts').matches(':modal'));
  assert.equal(await page.getAttribute('body','data-mode'),'map');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'act'+preferred);
  for(const id of ['act1','act2','cancelActs'])assert.ok(await page.isVisible('#'+id));
}

async function checkPicnic(page,act) {
  await checkIdleTimer(page);
  assert.equal(await page.isVisible('#acts'),false);
  assert.deepEqual(await page.evaluate(()=>[run.stage.id,run.stage.act]),[16,act]);
  assert.equal(await page.textContent('#actTag'),'Act '+act);
}

const browser=await chromium.launch({channel:'chrome', headless:true, args:['--enable-unsafe-swiftshader']});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.on('pageerror',e=>{console.error(e);errors.push(String(e));});
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,900));});
  const external=[];
  page.on('request',req=>{if(/^https?:/.test(req.url())) external.push(req.url());});
  const shot=name=>page.screenshot({path:'output/'+name+'.png'});
  await page.addInitScript(()=>{
    window.__kitewakeTest={frame(run,mode,sound,scene){
      window.firstMode??=mode;
      window.game={run,mode,sound,calls:scene.renderer.info.render.calls};
    }};
  });
  const url=pathToFileURL('output/Kitewake.html').href;
  await page.goto(url);
  await page.waitForFunction(()=>window.game?.mode==='intro' && game.calls>0,null,{timeout:8000});
  assert.equal(await page.isVisible('#debugToggle'),false);
  assert.ok(await page.isVisible('#skipIntro'));
  assert.equal(await page.isVisible('#choice'),false);
  if(await page.isVisible('#sound[data-blocked]'))await page.click('#sound');
  await page.evaluate(()=>{
    const meter=game.sound.ctx.createAnalyser(),samples=new Float32Array(meter.fftSize);
    game.sound.limiter.connect(meter);
    window.hearIntro=()=>{
      meter.getFloatTimeDomainData(samples);
      return samples.some(v=>Math.abs(v)>.001);
    };
  });
  await page.waitForFunction(()=>hearIntro() && game.mode==='intro',null,{timeout:4000});
  assert.equal(await page.evaluate(()=>game.sound.stems.length+game.sound.emitters.length),0);
  await page.keyboard.press('m');
  await page.waitForFunction(()=>game.sound.config.muted && !hearIntro());
  await page.keyboard.press('m');
  await page.waitForFunction(()=>!game.sound.config.muted && hearIntro());
  // Holding the skip key through the cut must not activate Start.
  await page.keyboard.down('Space');
  await page.waitForFunction(()=>window.game?.mode==='title',null,{timeout:8000});
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await checkTitle(page);
  assert.equal(await page.isVisible('#continueGame'),false);
  assert.equal(await page.evaluate(()=>game.run.clock),0);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')).introSeen),true);
  await page.evaluate(()=>document.fonts.ready);
  await shot('title');
  // Measure just the score bus after the movie's fade, excluding UI sounds.
  await page.evaluate(()=>{
    const sound=game.sound,meter=sound.ctx.createAnalyser(),samples=new Float32Array(meter.fftSize);
    sound.score.connect(meter);
    const since=sound.ctx.currentTime;
    window.hearTitle=()=>{
      meter.getFloatTimeDomainData(samples);
      return sound.ctx.currentTime>since+.5 && samples.some(v=>Math.abs(v)>.001);
    };
  });
  await page.waitForFunction(()=>game.mode==='title' && hearTitle(),null,{timeout:6000});
  assert.equal(await page.evaluate(()=>game.sound.stems.length+game.sound.emitters.length),0);
  await page.click('#titleSettings');
  await page.waitForFunction(()=>game.mode==='settings');
  const volume=await page.inputValue('#score');
  await page.locator('#score').fill('0');
  await page.click('#resume');
  await checkTitle(page);
  await page.waitForFunction(()=>!hearTitle());
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'titleSettings');
  await page.keyboard.press('Enter');
  await page.locator('#score').fill(volume);
  await page.keyboard.press('Escape');
  await checkTitle(page);
  await page.waitForFunction(()=>hearTitle());
  await page.click('#titleExtras');
  await page.click('#replayIntro');
  await page.waitForFunction(()=>game.mode==='intro' && game.calls>0 && hearIntro());
  assert.equal(await page.isVisible('#startGame'),false);
  await page.keyboard.press('Escape');
  await checkTitle(page);
  await page.keyboard.press('1');
  assert.equal(await page.getAttribute('body','data-mode'),'title');
  await page.click('#startGame');
  await page.waitForFunction(()=>game.mode==='map' && game.sound.musicReady);
  await page.click('#backToTitle');
  await checkTitle(page);
  await page.waitForFunction(()=>game.mode==='title' && !game.sound.stems.length &&
    !game.sound.emitters.length && hearTitle());
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>game.mode==='map');
  await checkMap(page,'start');
  await checkAccess(page,1);
  assert.ok(await page.isVisible('#start:not([data-fog])'));
  assert.equal(await page.locator('#choice button[data-fog]').count(),15);
  await shot('world-map');
  // A locked island must reject mouse previews and clicks, arrow navigation,
  // ordinary number keys and shifted number keys, even for the last island.
  const locked=await page.locator('#start2').evaluate(b=>b.getBoundingClientRect().toJSON());
  await page.mouse.click(locked.x+locked.width/2,locked.y+locked.height/2);
  const lockedPage=await page.locator('#mapPage2').boundingBox();
  await page.mouse.click(lockedPage.x+lockedPage.width/2,lockedPage.y+lockedPage.height/2);
  for(const key of ['PageDown','ArrowRight','ArrowLeft','2','0','Shift+Digit1','Shift+Digit6']){
    await page.keyboard.press(key);
    assert.equal(await page.getAttribute('body','data-mode'),'map');
    assert.equal(await page.getAttribute('body','data-stage'),'1');
  }
  assert.equal(await page.isVisible('#debugToggle'),false);
  assert.deepEqual(await page.locator('#start .islandProgress strong').allTextContents(),['0/1','0/3']);
  await page.goto(url+'?debug=1');
  await page.click('#startGame');
  await unlockAll(page);
  await checkMap(page,'start');
  await page.keyboard.press('PageDown');
  await checkMap(page,'start7');
  await page.keyboard.press('ArrowLeft');
  await checkMap(page,'start6');
  await page.keyboard.press('ArrowRight');
  await checkMap(page,'start7');
  await page.keyboard.press('PageUp');
  await checkMap(page,'start');
  await page.click('#mapPage3');
  await checkMap(page,'start13');
  await page.click('#mapPage1');
  await checkMap(page,'start');
  await page.click('#previousStage');
  await checkMap(page,'start16');
  await page.click('#followingStage');
  await checkMap(page,'start');
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>game.sound.musicReady===true,null,{timeout:6000});
  assert.equal(await page.isVisible('#choice'),false);
  assert.equal(await page.isVisible('#mapPages'),false);
  assert.equal(await page.isVisible('#debugToggle'),false);
  await checkIdleTimer(page);
  await shot('start');
  const verified=await page.evaluate(()=>{
    const s=game.sound;
    const takes=Array.from({length:18},()=>s.pick('step-grass'));
    return {
      rate:s.ctx.sampleRate,
      reuses:s.buffer('jump',1)===s.buffer('jump',1),
      variety:new Set(takes.slice(0,9)).size,
      repeat:takes.some((take,i)=>takes[i+1]===take),
      above:s.path(7,2,-2,5), below:s.path(-7,2,-2,5),
      far:s.path(30,2,-2,5),blocked:s.path(88,2,-2,5)
    };
  });
  assert.equal(verified.rate,44100);
  assert.equal(verified.reuses,true);
  assert.equal(verified.variety,9);
  assert.equal(verified.repeat,false);
  assert.ok(verified.above.pan>0 && verified.below.pan<0);
  assert.ok(verified.far.gain<verified.above.gain && verified.blocked.hz<verified.far.hz);
  console.log(await page.evaluate(()=>({state:game.sound.ctx.state,calls:game.calls,t:game.run.clock})));
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(()=>game.run.player.x>1.4);
  assert.notEqual(await page.textContent('#time'),'0:00.00');
  await page.keyboard.down('Space');
  await page.waitForFunction(()=>game.run.player.y>.54);
  await page.keyboard.up('Space');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>game.mode==='paused');
  await shot('pause');
  assert.equal(await page.isVisible('#score'),false);
  assert.equal(await page.isVisible('#motion'),false);
  await page.click('#pauseSettings');
  assert.equal(await page.isVisible('#restart'),false);
  await page.locator('#score').fill('52');
  await page.click('#resume');
  await page.waitForFunction(()=>game.mode==='paused');
  await page.getByText('Restart stage').click();
  await page.waitForFunction(()=>game.mode==='run' && game.run.player.x===0);
  await page.keyboard.press('m');
  assert.equal(await page.evaluate(()=>game.sound.config.muted),true);
  await checkIdleTimer(page);
  await page.keyboard.press('x');
  await page.waitForFunction(()=>game.run.player.x>.55);
  assert.notEqual(await page.textContent('#time'),'0:00.00');
  await page.reload();
  await page.waitForFunction(()=>window.game);
  assert.equal(await page.evaluate(()=>firstMode),'title','Skipping the movie persists across launches');
  await page.click('#startGame');
  await page.waitForFunction(()=>game.mode==='map');
  await checkAccess(page,16);
  await page.click('#settings');
  assert.equal(await page.inputValue('#score'),'52');
  await page.click('#resume');
  await page.setViewportSize({width:844,height:390});
  await shot('small');
  await page.focus('#start2');
  await page.keyboard.press('ArrowRight');
  await checkMap(page,'start3');
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>game.mode==='run' && game.run.stage.id===3);
  await page.keyboard.press('Escape');
  await page.click('#select');
  await page.waitForFunction(()=>game.mode==='map');
  await page.click('#playStage');
  await page.waitForFunction(()=>game.mode==='run' && game.run.stage.id===3);
  assert.equal(await page.evaluate(()=>game.sound.config.muted),true);
  await page.keyboard.press('Escape');
  await page.click('#pauseSettings');
  await page.click('#accessibilityTab');
  await page.check('#motion');
  await page.reload();
  await page.waitForFunction(()=>window.game);
  assert.equal(await page.evaluate(()=>game.mode),'title','Reduced motion should bypass the movie');
  await checkTitle(page);
  await page.click('#titleExtras');
  await page.click('#replayIntro');
  await page.waitForFunction(()=>game.mode==='intro');
  await page.click('#skipIntro');
  await checkTitle(page);
  assert.match(await page.textContent('#continueCourse'),/Stage 3/);
  await page.click('#continueGame');
  await page.waitForFunction(()=>game.mode==='run' && game.run.stage.id===3);
  await checkIdleTimer(page);
  await page.keyboard.press('Escape');
  await page.click('#select');
  await page.click('#backToTitle');
  await page.click('#startGame');
  await page.waitForFunction(()=>game.mode==='map');
  await showStagePage(page,16);
  await page.focus('#start16');
  await page.click('#debugToggle');
  await page.click('#resetAll');
  await page.click('#cancelReset');
  await checkAccess(page,16);
  assert.ok(await page.isVisible('#resetAll'));
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#resetAll'),false);
  assert.equal(await page.getAttribute('body','data-mode'),'map');
  await checkMap(page,'start16');
  await resetAll(page);
  await checkMap(page,'start');
  await page.reload();
  await page.waitForFunction(()=>window.game);
  assert.equal(await page.evaluate(()=>firstMode),'title');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')).introSeen),true);
  assert.equal(await page.isVisible('#continueGame'),false);
  await page.click('#startGame');
  await page.waitForFunction(()=>game.mode==='map');
  await checkAccess(page,1);
  assert.equal(await page.evaluate(()=>game.sound.config.muted),true);
  assert.equal(await page.inputValue('#score'),'52');
  assert.ok(await page.isChecked('#motion'));
  assert.deepEqual(external,[]);
  assert.deepEqual(errors,[]);
  // Exercise pointer capture and both held and edge-triggered actions.
  const phone=await browser.newPage({viewport:{width:915,height:412},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  phone.on('pageerror',e=>errors.push(String(e)));
  await phone.addInitScript(()=>{
    // A full Manor clear counts for both acts. The original Picnic is Act 1.
    localStorage.setItem('kitewake.1',JSON.stringify({hauntBest:170,picnicBest:198}));
    window.__kitewakeTest={frame(run){window.run=run;}};
  });
  await phone.goto(url+'?debug=1');
  await phone.waitForFunction(()=>window.run);
  assert.equal(await phone.getAttribute('body','data-mode'),'title','Reduced motion skips the first automatic intro');
  await checkTitle(phone);
  await phone.screenshot({path:'output/title-landscape.png'});
  await phone.setViewportSize({width:390,height:844});
  await checkTitle(phone);
  await phone.screenshot({path:'output/title-portrait.png'});
  await phone.tap('#titleSettings');
  await phone.tap('#accessibilityTab');
  await phone.uncheck('#motion');
  await phone.tap('#resume');
  await phone.tap('#titleExtras');
  await phone.tap('#replayIntro');
  await phone.tap('#skipIntro');
  await phone.setViewportSize({width:915,height:412});
  await phone.tap('#startGame');
  await checkMap(phone,'start');
  await checkAccess(phone,1);
  await phone.tap('#start');
  await checkIdleTimer(phone);
  await phone.tap('[data-control="jump"]');
  await phone.waitForFunction(()=>run.player.y>.22,null,{timeout:3000});
  assert.notEqual(await phone.textContent('#time'),'0:00.00');
  await phone.tap('[data-control="dash"]');
  await phone.waitForFunction(()=>run.player.x>.55,null,{timeout:3000});
  await phone.screenshot({path:'output/touch.png'});
  await phone.tap('#pauseBtn');
  await phone.screenshot({path:'output/touch-settings.png'});
  await phone.tap('#resume');
  await phone.setViewportSize({width:390,height:844});
  await phone.screenshot({path:'output/portrait.png'});
  await phone.tap('#pauseBtn');
  await phone.getByRole('button',{name:/^World map$/i}).tap();
  await checkMap(phone,'start');
  await checkAccess(phone,1);
  assert.ok(await phone.evaluate(()=>{
    const bar=document.querySelector('#difficulty').getBoundingClientRect();
    return bar.right<document.querySelector('#tools').getBoundingClientRect().left;
  }),'All difficulties fit beside the map controls in portrait');
  await phone.screenshot({path:'output/map-portrait.png'});
  await phone.tap('#debugToggle');
  await phone.tap('#unlockAll');
  await checkAccess(phone,16);
  await checkMap(phone,'start');
  await phone.tap('#start4');
  await phone.waitForFunction(()=>run.stage.id===4 && document.body.dataset.mode==='run');
  for(let id=5;id<=16;id++){
    await phone.tap('#pauseBtn');
    await phone.tap('#select');
    await checkMap(phone,'start'+(id-1));
    if(id%6===1){
      await phone.tap('#mapPage'+Math.ceil(id/6));
      await checkMap(phone,'start'+id);
      await phone.setViewportSize({width:568,height:320});
      await checkMap(phone,'start'+id);
      await phone.setViewportSize({width:320,height:568});
      await checkMap(phone,'start'+id);
      await phone.setViewportSize({width:390,height:844});
    }
    if(id===15)await phone.tap('#hard');
    if(id===16)await phone.tap('#veryHard');
    await phone.tap('#start'+id);
    if(id===9){
      await checkActPicker(phone,1);
      for(const n of [1,2]){
        assert.ok(await phone.isVisible('#act'+n+'[data-cleared]'));
        assert.equal(await phone.textContent('#act'+n+' .bestTime'),'—');
      }
      await phone.tap('#act1');
    }
    if(id===16){
      await checkActPicker(phone,2);
      // The Normal clear unlocks Act 2, but its time belongs to Normal.
      assert.equal(await phone.textContent('#actContext'),'Stage 16 · Very Hard');
      assert.ok(await phone.isVisible('#act1[data-cleared]'));
      assert.equal(await phone.textContent('#act1 .bestTime'),'—');
      await phone.tap('#cancelActs');
      await checkMap(phone,'start16');
      await phone.tap('#playStage');
      await checkActPicker(phone,2);
      await phone.tap('#act1');
      await checkPicnic(phone,1);
    }
    await phone.waitForFunction(n=>run.stage.id===n && document.body.dataset.mode==='run',id);
    if(id===5)assert.ok(await phone.isVisible('#liveScore'));
    if(id>=9)assert.equal(await phone.evaluate(()=>run.stage.act),1);
  }
  await phone.tap('#pauseBtn');
  await phone.tap('#select');
  await phone.tap('#start16');
  await checkActPicker(phone,2);
  await phone.tap('#act2');
  await checkPicnic(phone,2);
  // Measure the widest tally in a narrow landscape viewport, on the
  // same frame as the four-digit text so the HUD cannot refresh first.
  await phone.setViewportSize({width:512,height:384});
  assert.ok(await phone.isVisible('#hardTag'));
  assert.equal(await phone.textContent('#hardTag'),'Very Hard');
  assert.ok(await phone.evaluate(()=>{
    document.getElementById('count').textContent=1450;
    const bounds=id=>document.getElementById(id).getBoundingClientRect();
    return bounds('hud').right<bounds('watch').left && bounds('watch').right<bounds('tools').left;
  }),'The coin counter, Very Hard timer and pause controls need separate space');
  await phone.close();
  const pad=await browser.newPage();
  await pad.addInitScript(()=>{
    // Having cleared both acts should put Act 1 first for a replay.
    localStorage.setItem('kitewake.1',JSON.stringify({picnicBest:198,acts:{'16-2':{time:172}}}));
    window.buttons=[];
    window.axis=0;
    navigator.getGamepads=()=>[{axes:[window.axis,0],buttons:Array.from({length:16},(_,i)=>({pressed:window.buttons.includes(i)}))}];
    window.__kitewakeTest={frame(run,mode){window.run=run;window.current=mode;}};
  });
  pad.on('pageerror',e=>errors.push(String(e)));
  await pad.goto(pathToFileURL('output/Kitewake-Stage-16.html').href+'?debug=1');
  await pad.waitForFunction(()=>window.current==='intro');
  await pad.evaluate(()=>{window.buttons=[0];window.axis=.9;});
  await pad.waitForFunction(()=>window.current==='title');
  await pad.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.deepEqual(await pad.evaluate(()=>[current,run.stage.id,run.clock]),['title',1,0]);
  await pad.evaluate(()=>{window.buttons=[13];window.axis=0;});
  await pad.waitForFunction(()=>document.activeElement.id==='startGame');
  await pad.evaluate(()=>{window.buttons=[];});
  await pad.evaluate(()=>new Promise(requestAnimationFrame));
  await pad.evaluate(()=>{window.buttons=[13];});
  await pad.waitForFunction(()=>document.activeElement.id==='titleExtras');
  await pad.evaluate(()=>{window.buttons=[0];});
  await pad.waitForFunction(()=>document.activeElement.id==='replayIntro');
  await pad.evaluate(()=>{window.buttons=[];});
  await pad.evaluate(()=>new Promise(requestAnimationFrame));
  await pad.evaluate(()=>{window.buttons=[0];});
  await pad.waitForFunction(()=>window.current==='intro');
  await pad.evaluate(()=>new Promise(requestAnimationFrame));
  assert.equal(await pad.evaluate(()=>current),'intro');
  await pad.evaluate(()=>{window.buttons=[];});
  await pad.evaluate(()=>new Promise(requestAnimationFrame));
  await pad.evaluate(()=>{window.buttons=[0];});
  await pad.waitForFunction(()=>window.current==='title');
  await pad.evaluate(()=>{window.buttons=[];});
  await pad.evaluate(()=>new Promise(requestAnimationFrame));
  await pad.evaluate(()=>{window.buttons=[13];});
  await pad.waitForFunction(()=>document.activeElement.id==='startGame');
  await pad.evaluate(()=>{window.buttons=[0];});
  await pad.waitForFunction(()=>window.current==='map');
  await pad.evaluate(()=>new Promise(requestAnimationFrame));
  assert.equal(await pad.evaluate(()=>current),'map');
  await pad.evaluate(()=>{window.buttons=[];window.axis=0;});
  await pad.evaluate(()=>new Promise(requestAnimationFrame));
  // Holding A to enter the stage is a menu action, even though A also jumps.
  await pad.evaluate(()=>{window.buttons=[0];});
  await checkIdleTimer(pad);
  await pad.evaluate(()=>{window.axis=.9;});
  await pad.waitForFunction(()=>window.run.player.x>1);
  assert.notEqual(await pad.textContent('#time'),'0:00.00');
  await pad.evaluate(()=>{window.buttons=[];});
  await pad.waitForFunction(()=>window.run.player.x>1.7);
  await pad.evaluate(()=>{window.buttons=[0];});
  await pad.waitForFunction(()=>window.run.player.y>.55);
  await pad.evaluate(()=>{window.buttons=[2];});
  await pad.waitForFunction(()=>!window.run.player.available);
  await pad.evaluate(()=>{window.buttons=[9];});
  await pad.waitForFunction(()=>window.current==='paused');
  await pad.evaluate(()=>{window.buttons=[];window.axis=0;});
  await pad.click('#select');
  await pad.waitForFunction(()=>window.current==='map');
  await checkAccess(pad,1);
  await pad.evaluate(()=>{window.buttons=[15];});
  await pad.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await pad.evaluate(()=>run.stage.id),1);
  await pad.evaluate(()=>{window.buttons=[];});
  await unlockAll(pad);
  async function movePad(button,id) {
    await pad.evaluate(()=>{window.axis=0;window.buttons=[];});
    await pad.waitForFunction(()=>window.current==='map');
    await pad.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
    await pad.evaluate(n=>{window.buttons=[n];},button);
    await pad.waitForFunction(n=>window.run.stage.id===n,id);
    await pad.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    assert.equal(await pad.evaluate(()=>run.stage.id),id);
  }
  await movePad(5,7);
  await checkMap(pad,'start7');
  await movePad(4,1);
  await checkMap(pad,'start');
  for(let id=2;id<=16;id++){
    await movePad(15,id);
    if(id%6===1)await checkMap(pad,'start'+id);
    if(id===7){
      await movePad(14,6);
      await checkMap(pad,'start6');
      await movePad(15,7);
    }
  }
  // Opening the dialog with A must not also start the focused act.
  await pad.evaluate(()=>{window.buttons=[0];window.axis=0;});
  await checkActPicker(pad,1);
  await pad.evaluate(()=>{window.buttons=[1];});
  await pad.waitForFunction(()=>!document.querySelector('#acts').open);
  await checkMap(pad,'start16');
  await pad.evaluate(()=>{window.buttons=[0];});
  await checkActPicker(pad,1);
  await pad.evaluate(()=>{window.buttons=[13];});
  await pad.waitForFunction(()=>document.activeElement.id==='act2');
  await pad.evaluate(()=>{window.buttons=[12];});
  await pad.waitForFunction(()=>document.activeElement.id==='act1');
  await pad.evaluate(()=>{window.buttons=[0];});
  await checkPicnic(pad,1);
  await pad.evaluate(()=>{window.buttons=[9];});
  await pad.waitForFunction(()=>window.current==='paused');
  await pad.evaluate(()=>{window.buttons=[1];});
  await pad.waitForFunction(()=>window.current==='map');
  await pad.evaluate(()=>{window.buttons=[0];});
  await checkActPicker(pad,1);
  await pad.evaluate(()=>{window.buttons=[13];});
  await pad.waitForFunction(()=>document.activeElement.id==='act2');
  await pad.evaluate(()=>{window.buttons=[0];});
  await checkPicnic(pad,2);
  await pad.close();
  assert.deepEqual(errors,[]);
  console.log('Browser checks passed');
} finally {await browser.close();}
