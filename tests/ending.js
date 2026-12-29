// Finish the game with three missing kites, collect them in the Bay and
// watch the homecoming again. Use real inputs, saves, models and audio.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {drivers} from './act-drivers.js';
import {localURL,serveLocal} from './local-pages.js';
import {resetAll} from './map-controls.js';
import {difficulties} from '../game/difficulty.js';
import {recordWin} from '../game/progress.js';
import {duration,clock} from '../game/voyage-log.js';
import {creditsAt,festivalAt,curtain,dialogue,hornTimes} from '../game/ending-music.js';

// Locate speech, the pause after “Wait.” and the next syllable in the
// recording, independently of the game's mouth animation and mixer.
function pipBeats({start,clip}){
  const {rate}=JSON.parse(readFileSync('bank/secrets.json'));
  const pcm=readFileSync('bank/secrets.pcm');
  const beats=[],radius=rate*.05;
  for(let i=radius;i+radius<clip.frames;i+=rate*.01){
    let sum=0;
    for(let j=i-radius;j<i+radius;j++)sum+=(pcm.readInt16LE(2*(clip.offset+j))/32768)**2;
    const rms=Math.sqrt(sum/(2*radius));
    if(beats.length===1?rms<.007:rms>.08)beats.push(start+i/rate);
    if(beats.length===3)return beats;
  }
  assert.fail(`Expected a pause and more speech in “${clip.text}”`);
}

const local=process.argv.includes('--local');
const profile={introSeen:true,playSeconds:7235.4,audio:{captions:false,score:.8,voice:1},
  collectedKites:Array.from({length:72},(_,i)=>i+1).filter(id=>id>3 && (id<58||id>60))};
for(let id=1;id<=16;id++){
  for(const act of id<=8?[undefined]:id===16?[1]:[1,2])
    recordWin(profile,{stage:{id,act},difficulty:difficulties.normal,elapsed:174,score:24000});
}
profile.hardBests={best:19,highScores:{1:30800}};
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:960,height:540},hasTouch:true,reducedMotion:'no-preference'});
  if(local)await serveLocal(page);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const bay=readFileSync('tests/route.js','utf8').replace('export function route','function route');
  await page.addInitScript({content:drivers+';'+bay+';window.bayRoute=route;'});
  await page.addInitScript(profile=>{
    if(!localStorage.getItem('kitewake.1'))localStorage.setItem('kitewake.1',JSON.stringify(profile));
    const raf=requestAnimationFrame.bind(window);
    // Hold the picture between observations. Web Audio always runs on its
    // own real clock, including after resuming in the middle of a line.
    let now=0,previous=0;
    window.requestAnimationFrame=cb=>raf(t=>{
      if(window.qa?.mode!=='ending')now+=t-previous;
      previous=t;
      cb(now);
    });
    const tick=()=>new Promise(raf);
    window.advance=async seconds=>{now+=seconds*1000;await tick();await tick();};
    const buttons=Array.from({length:16},()=>({pressed:false}));
    navigator.getGamepads=()=>[{axes:[0,0],buttons}];
    window.press=async index=>{
      for(const pressed of [true,false]){
        buttons[index].pressed=pressed;
        await tick();
        await tick();
      }
    };
    window.__kitewakeTest={frame(run,mode,audio,{renderer}){
      if(!window.qa){
        window.qa={};
        const render=renderer.render;
        renderer.render=function(scene,camera){
          render.call(this,scene,camera);
          qa.scene=scene;
          qa.camera=camera;
        };
      }
      Object.assign(qa,{run,mode,audio,renderer});
      if(audio.ctx && !qa.meter){
        qa.meter=audio.ctx.createAnalyser();
        audio.voice.connect(qa.meter);
      }
    }};
  },profile);
  page.setDefaultTimeout(12000);
  const state=mode=>page.waitForFunction(mode=>window.qa?.mode===mode,mode);
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kitewake.1')));
  const pad=index=>page.evaluate(i=>press(i),index);
  const step=seconds=>page.evaluate(s=>advance(s),seconds);
  const key=k=>page.keyboard.press(k);
  const text=id=>page.textContent('#'+id);
  const part=()=>page.getAttribute('#ending','data-part');
  const visible=name=>page.evaluate(name=>{
    let seen=false;
    qa.scene.traverseVisible(object=>{if(object.name===name)seen=true;});
    return seen;
  },name);
  const voice=active=>page.waitForFunction(active=>{
    const pcm=new Float32Array(qa.meter.fftSize);
    qa.meter.getFloatTimeDomainData(pcm);
    return pcm.some(v=>Math.abs(v)>.005)===active;
  },active);
  const finish=async id=>{
    await state('run');
    assert.ok(await page.evaluate(id=>{
      const {run}=qa;
      run.advance(350,id===1?bayRoute():actRoute(run.stage));
      return run.stage.id===id && run.player.won && run.kites===3;
    },id));
  };
  await page.goto((local?localURL:pathToFileURL('output/Kitewake.html').href)+'?debug=1',{timeout:90000});
  await state('title');
  // Credits are available before the final clear and never award it.
  const beforeCredits=await saved();
  assert.match(await text('continueCourse'),/Stage 16 .* Act 2/);
  await page.click('#titleCredits');
  await state('ending');
  await step(0);
  assert.equal(await part(),'credits');
  assert.equal(await text('creditName'),'cdmichaelb');
  await step(festivalAt-creditsAt+.1);
  await state('title');
  assert.deepEqual(await saved(),beforeCredits);
  await page.click('#titleExtras');
  assert.ok(!await page.isVisible('#replayEnding'));
  assert.ok(!await page.isVisible('#openCheats'));
  await key('Escape');
  await page.click('#startGame');
  await key('Shift+Digit6');
  await page.click('#act2');
  await finish(16);
  await key('r'); // a held restart must not bypass the last bell
  await state('ending');
  await step(0);
  const clear=await saved();
  assert.equal(clear.collectedKites.length,69);
  assert.ok(clear.patches.earned.includes('world'));
  const record=clear.acts['16-2'];
  assert.ok(Math.abs(clear.playSeconds-profile.playSeconds-record.time)<1e-6);
  assert.equal(clear.encoreSeen,undefined);
  assert.equal(await part(),'home');
  assert.ok(await visible('Last storm'));
  assert.equal(await page.evaluate(()=>qa.scene.children.filter(c=>c.isGroup && c.name).length),16);
  let homeTime=0;
  const homeAt=async time=>{
    assert.ok(time>homeTime);
    await step(time-homeTime);
    homeTime=time;
  };
  await homeAt(dialogue[0].start+.5);
  assert.equal(await text('subtitle'),'');
  await key('p');
  await step(50);
  assert.equal(await part(),'home');
  assert.equal(await page.getAttribute('#pauseEnding','aria-label'),'Resume ending');
  await key('p');
  await voice(true);
  await pad(2);
  await voice(false);
  assert.ok(await page.isVisible('#ending[data-paused]'));
  await pad(2);
  await voice(true);
  await key('m');
  await homeAt(6.85); // the storm has cleared and the beacon is lit
  assert.equal(await text('subtitle'),'','Muting respects disabled captions');
  await page.evaluate(()=>{qa.audio.config.captions=true;});
  await step(0);
  assert.equal(await text('speaker'),'Gale');
  assert.equal(await text('subtitle'),dialogue[0].clip.text);
  assert.ok(!await visible('Last storm'));
  assert.ok(await visible('Bellwind Bay') && await visible('Little-Big Picnic'));
  assert.ok(await visible('Bellwind beacon'));
  // The final camera must show the whole chain, even when the player
  // rotates a phone during Gale's line. Check the shores against the captions.
  for(const [width,height] of [[390,844],[480,320],[960,540]]){
    await page.setViewportSize({width,height});
    await step(0);
    const framed=await page.evaluate(()=>{
      const {scene,camera}=qa;
      const bottom=document.getElementById('dispatch').getBoundingClientRect().top;
      return scene.children.filter(o=>o.isGroup && o.name && o.visible).filter(o=>
        [[-5,0],[5,0],[0,3.7],[0,-3.7]].every(([x,z])=>{
          const p=o.position.clone().set(x,0,z).applyMatrix4(o.matrixWorld).project(camera);
          return Math.abs(p.x)<1 && Math.abs(p.z)<1 && p.y<1 && (1-p.y)*innerHeight/2<bottom;
        })).length;
    });
    assert.equal(framed,16,`Islands in view at ${width} × ${height}`);
  }
  await homeAt(dialogue[1].start+.5);
  assert.ok(await visible('Pip'));
  assert.equal(await text('speaker'),'Pip');
  // The picture and audio must resume from the same line after a tab switch.
  await page.evaluate(async()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    await advance(90);
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    await advance(0);
  });
  assert.equal(await text('subtitle'),dialogue[1].clip.text);
  assert.equal(await part(),'home');
  await homeAt(hornTimes[0]+.15);
  assert.equal(await text('subtitle'),'[Ferry horn]');
  const [wait,pause,question]=pipBeats(dialogue[5]);
  await homeAt(wait);
  assert.ok(await visible('Gale'));
  assert.equal(await text('subtitle'),dialogue[5].clip.text);
  assert.ok(await visible('Pip speaking'));
  await homeAt(pause);
  assert.ok(!await visible('Pip speaking'));
  await homeAt(question);
  assert.ok(await visible('Pip speaking'));
  await homeAt(creditsAt+2);
  const names=[];
  for(let i=0;i<8;i++){
    if(i)await step(4);
    assert.equal(await part(),'credits');
    const pair=await page.locator('#creditIslands span').allTextContents();
    const visitor={4:'Manor ghost',6:'Reef jellyfish',7:'Picnic bee'}[i]??'Bellwind gull';
    for(const name of [...pair,'Pip','Gale',visitor])assert.ok(await visible(name),name);
    names.push(...pair);
    assert.ok(await text('creditName'));
  }
  assert.equal(new Set(names).size,16);
  await step(2.1);
  await state('summary');
  assert.equal(await text('allKites'),'69 / 72');
  assert.equal(await text('allPatches'),clear.patches.earned.length+' / 49');
  assert.equal(await text('playTime'),duration(clear.playSeconds));
  assert.match(await text('endingHint'),/3 more kites/);
  assert.equal(await text('showResults'),'Act results');
  assert.equal(await text('finishEnding'),'World map');
  assert.equal(await text('endingReward'),'Cheats unlocked');
  assert.deepEqual(await page.locator('#bestTotals tbody tr:first-child td').allTextContents(),
    ['24 / 24',clock(23*174+record.time),(23*24000+record.score).toLocaleString('en-US')]);
  await pad(12);
  await pad(0);
  assert.ok(await page.isVisible('#courseRecords'));
  assert.equal(await page.locator('#courseRecords tbody tr').count(),24);
  assert.deepEqual(await page.locator('#courseRecords tbody tr:last-child td').allTextContents(),
    [clock(record.time),record.score.toLocaleString('en-US')]);
  await pad(13);
  assert.ok(await page.evaluate(()=>document.getElementById('recordScroll').scrollTop>0));
  await pad(15);
  assert.deepEqual(await page.locator('#courseRecords tbody tr:first-child td').allTextContents(),['0:19.00','30,800']);
  await key('ArrowRight');
  assert.equal(await text('recordTabs [aria-pressed=true]'),'Very Hard');
  await key('Escape');
  // Claim the reward here without retroactively unranking the winning run.
  await page.tap('#endingReward');
  assert.equal(await page.locator('#cheatMenu:visible [role=switch]:enabled').count(),8);
  await page.tap('[data-cheat=fluff]');
  await key('Escape');
  assert.equal(await text('endingReward'),'Cheats on · Manage');
  assert.ok(!await page.evaluate(()=>qa.run.cheats.used));
  await pad(8);
  await pad(0);
  await pad(1);
  assert.equal(await text('endingReward'),'Cheats unlocked');
  await key('c');
  assert.ok(await page.isVisible('#cheatMenu'));
  await key('c');
  assert.deepEqual((await saved()).acts['16-2'],record);
  await page.tap('#showResults');
  await state('won');
  await page.waitForSelector('#victory:not([data-counting])');
  assert.equal(await text('totalScore'),record.score.toLocaleString('en-US'));
  await page.tap('#home');
  await state('map');
  assert.ok(!await visible('Storm'));
  await key('c');
  assert.equal(await page.locator('#cheatMenu:visible [role=switch]:enabled').count(),8);
  await key('Escape');
  await key('Digit1');
  await finish(1);
  await state('ending');
  await step(0);
  assert.equal(await part(),'festival');
  const full=await saved();
  assert.equal(full.collectedKites.length,72);
  assert.ok(full.patches.earned.includes('sky') && full.encoreSeen);
  const lastLine=dialogue.at(-1).start+.5;
  await step(lastLine-festivalAt);
  assert.ok(await visible('Prismatic Butterfly'));
  assert.equal(await page.evaluate(()=>qa.scene.getObjectByName('Kite parade').children
    .filter(c=>c.visible && c.name.startsWith('Sky kite ')).length),72);
  assert.equal(await text('subtitle'),dialogue.at(-1).clip.text);
  await step(curtain-lastLine+.1);
  await state('summary');
  assert.equal(await text('allKites'),'72 / 72');
  assert.equal(await text('showResults'),'Stage results');
  await page.tap('#watchAgain');
  await state('ending');
  await step(0);
  assert.equal(await part(),'home');
  await step(creditsAt+1);
  await page.tap('#skipEnding');
  await step(0);
  assert.equal(await part(),'festival');
  await pad(9);
  await state('summary');
  assert.deepEqual(await saved(),full);
  await page.tap('#finishEnding');
  await state('map');
  await key('Digit1');
  await finish(1);
  await state('won'); // the bonus is automatic only once
  await page.click('#home');
  await page.click('#backToTitle');
  await state('title');
  await page.click('#titleExtras');
  assert.equal(await text('replayEnding span'),'Extended Ending');
  assert.ok(await page.isVisible('#openCheats'));
  await page.click('#closeExtras');
  await page.click('#titleSettings');
  await page.click('#accessibilityTab');
  await page.check('#motion');
  await page.click('#resume');
  await page.setViewportSize({width:390,height:844});
  await page.reload({timeout:90000});
  await state('title');
  const previous=await saved();
  await page.tap('#titleExtras');
  await page.tap('#replayEnding');
  await state('ending');
  await step(0);
  await step(creditsAt+1);
  const pose=()=>page.evaluate(()=>qa.scene.getObjectByName('Pip').matrixWorld.elements);
  const still=await pose();
  await step(2);
  assert.deepEqual(await pose(),still);
  await step(festivalAt-creditsAt+8);
  assert.equal(await part(),'festival');
  assert.ok(await visible('Prismatic Butterfly'));
  await page.keyboard.down('Enter');
  await state('summary');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.ok(await page.isVisible('#summary'),'Holding skip should leave the summary open');
  assert.ok(!await page.isVisible('#showResults'));
  assert.equal(await text('finishEnding'),'Title screen');
  await page.tap('#showRecords');
  await page.tap('#closeRecords');
  await page.tap('#finishEnding');
  await state('title');
  assert.deepEqual(await saved(),previous);
  await page.tap('#startGame');
  await resetAll(page);
  await page.tap('#backToTitle');
  await page.tap('#titleExtras');
  assert.ok(!await page.isVisible('#openCheats') && !await page.isVisible('#replayEnding'));
  const reset=await saved();
  assert.ok(!reset.encoreSeen && !reset.playSeconds);
  assert.deepEqual(errors,[]);
  console.log('Homecoming, cast, audio, controls, summary, late kite bonus, replay and reset passed');
}finally{await browser.close();}
