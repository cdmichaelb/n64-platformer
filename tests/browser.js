import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

// Check actual hit targets after layout and rotation, including any overlaid UI.
async function checkMap(page,selected) {
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  const markers=await page.locator('#choice button').evaluateAll(buttons=>buttons.map(b=>{
    const {left,top,width,height}=b.getBoundingClientRect();
    const x=left+width/2,y=top+height/2;
    const label=b.firstElementChild.getBoundingClientRect();
    const reachable=b.contains(document.elementFromPoint(x,y)) &&
      [.1,.5,.9].every(u=>b.contains(document.elementFromPoint(label.x+u*label.width,label.y+label.height/2)));
    return {id:b.id,x,y,pressed:b.getAttribute('aria-pressed')==='true',reachable};
  }));
  assert.equal(markers.length,15);
  assert.deepEqual(markers.filter(m=>m.pressed).map(m=>m.id),[selected]);
  for(const m of markers)assert.ok(m.reachable,'Blocked world map target: '+m.id);
  for(const axis of ['x','y']) {
    const positions=markers.map(m=>m[axis]);
    assert.ok(Math.max(...positions)-Math.min(...positions)>24,'Map needs distinct '+axis+' positions');
  }
  assert.ok(await page.isVisible('#stageName'));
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
      window.game={run,mode,sound,calls:scene.renderer.info.render.calls};
    }};
  });
  const url=pathToFileURL('output/Kitewake.html').href;
  await page.goto(url);
  await page.waitForFunction(()=>window.game?.mode==='title',null,{timeout:8000});
  await page.evaluate(()=>document.fonts.ready);
  await checkMap(page,'start');
  await shot('title');
  await page.click('#previousStage');
  await checkMap(page,'start15');
  await page.click('#followingStage');
  await checkMap(page,'start');
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>game.sound.musicReady===true,null,{timeout:6000});
  assert.equal(await page.isVisible('#choice'),false);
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
  await page.keyboard.down('Space');
  await page.waitForFunction(()=>game.run.player.y>.54);
  await page.keyboard.up('Space');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>game.mode==='paused');
  await shot('pause');
  await page.locator('#score').fill('52');
  await page.getByText('Restart stage').click();
  await page.waitForFunction(()=>game.mode==='run' && game.run.player.x===0);
  await page.keyboard.press('m');
  assert.equal(await page.evaluate(()=>game.sound.config.muted),true);
  await page.reload();
  await page.waitForFunction(()=>window.game?.mode==='title');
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
  await page.waitForFunction(()=>game.mode==='title');
  await page.click('#playStage');
  await page.waitForFunction(()=>game.mode==='run' && game.run.stage.id===3);
  assert.equal(await page.evaluate(()=>game.sound.config.muted),true);
  assert.deepEqual(external,[]);
  assert.deepEqual(errors,[]);
  // Exercise pointer capture and both held and edge-triggered actions.
  const phone=await browser.newPage({viewport:{width:915,height:412},hasTouch:true,isMobile:true});
  phone.on('pageerror',e=>errors.push(String(e)));
  await phone.addInitScript(()=>{window.__kitewakeTest={frame(run){window.run=run;}};});
  await phone.goto(url);
  await checkMap(phone,'start');
  await phone.tap('#start');
  await phone.tap('[data-control="jump"]');
  await phone.waitForFunction(()=>run.player.y>.22,null,{timeout:3000});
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
  await phone.screenshot({path:'output/map-portrait.png'});
  await phone.tap('#start4');
  await phone.waitForFunction(()=>run.stage.id===4 && document.body.dataset.mode==='run');
  await phone.tap('#pauseBtn');
  await phone.tap('#select');
  await checkMap(phone,'start4');
  await phone.tap('#start5');
  await phone.waitForFunction(()=>run.stage.id===5 && document.body.dataset.mode==='run');
  assert.ok(await phone.isVisible('#liveScore'));
  await phone.tap('#pauseBtn');
  await phone.tap('#select');
  await checkMap(phone,'start5');
  await phone.tap('#start6');
  await phone.waitForFunction(()=>run.stage.id===6 && document.body.dataset.mode==='run');
  await phone.tap('#pauseBtn');
  await phone.tap('#select');
  await checkMap(phone,'start6');
  await phone.tap('#start7');
  await phone.waitForFunction(()=>run.stage.id===7 && document.body.dataset.mode==='run');
  await phone.tap('#pauseBtn');
  await phone.tap('#select');
  await checkMap(phone,'start7');
  await phone.tap('#start8');
  await phone.waitForFunction(()=>run.stage.id===8 && document.body.dataset.mode==='run');
  for(let id=9;id<=15;id++){
    await phone.tap('#pauseBtn');
    await phone.tap('#select');
    await checkMap(phone,'start'+(id-1));
    if(id===15)await phone.tap('#hard');
    await phone.tap('#start'+id);
    await phone.waitForFunction(n=>run.stage.id===n && document.body.dataset.mode==='run',id);
  }
  // Measure the widest tally in a narrow landscape viewport, on the
  // same frame as the four-digit text so the HUD cannot refresh first.
  await phone.setViewportSize({width:512,height:384});
  assert.ok(await phone.isVisible('#hardTag'));
  assert.ok(await phone.evaluate(()=>{
    document.getElementById('count').textContent=run.stage.rings.length;
    const bounds=id=>document.getElementById(id).getBoundingClientRect();
    return bounds('hud').right<bounds('watch').left && bounds('watch').right<bounds('tools').left;
  }),'The coin counter, Hard timer and pause controls need separate space');
  await phone.close();
  const pad=await browser.newPage();
  await pad.addInitScript(()=>{
    window.buttons=[];
    window.axis=0;
    navigator.getGamepads=()=>[{axes:[window.axis],buttons:Array.from({length:16},(_,i)=>({pressed:window.buttons.includes(i)}))}];
    window.__kitewakeTest={frame(run,mode){window.run=run;window.current=mode;}};
  });
  pad.on('pageerror',e=>errors.push(String(e)));
  await pad.goto(url);
  await pad.evaluate(()=>{window.buttons=[0];window.axis=.9;});
  await pad.waitForFunction(()=>window.run.player.x>1);
  await pad.evaluate(()=>{window.buttons=[];});
  await pad.waitForFunction(()=>window.run.player.x>1.7);
  await pad.evaluate(()=>{window.buttons=[0];});
  await pad.waitForFunction(()=>window.run.player.y>.55);
  await pad.evaluate(()=>{window.buttons=[2];});
  await pad.waitForFunction(()=>!window.run.player.available);
  await pad.evaluate(()=>{window.buttons=[9];});
  await pad.waitForFunction(()=>window.current==='paused');
  await pad.click('#select');
  for (let id=2;id<=15;id++) {
    await pad.evaluate(()=>{window.axis=0;window.buttons=[];});
    await pad.waitForFunction(()=>window.current==='title');
    await pad.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
    await pad.evaluate(()=>{window.buttons=[15];});
    await pad.waitForFunction(n=>window.run.stage.id===n,id);
    await pad.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    assert.equal(await pad.evaluate(()=>run.stage.id),id);
  }
  await pad.evaluate(()=>{window.buttons=[0];window.axis=0;});
  await pad.waitForFunction(()=>window.current==='run' && window.run.stage.id===15);
  await pad.close();
  assert.deepEqual(errors,[]);
  console.log('Browser checks passed');
} finally {await browser.close();}
